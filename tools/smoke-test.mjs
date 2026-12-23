import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { apply as applyHost, DEFAULT_CONFIG, resolveSafeAssetPath, resolveSafeMediaPath } from "../index.js";
import {
  EndfieldAnimPlayer,
  compileClipKeyframes,
  quatToDegZ,
  unwrapAngleSequence,
} from "../src/anim-player.js";
import { readWatchSessions, openWatchSession } from "../src/watch-map.js";
import { projectWatchTerrain, projectWatchGlobe, watchOrbitView, WATCH_ORBIT_END } from "../src/terrain-engine.js";
import { preloadWatchScene } from "../src/radial-settings.js";
import { computeUnityRect } from "../src/ugui-renderer.js";

const __dirname = resolve(fileURLToPath(import.meta.url), "..");
const root = resolve(__dirname, "..");

// Exact route matcher copied from @deepseek-ai/dsh-host-webserver/lib/index.js
function matchDshWebRoute(exactMap, prefixMap, pathname) {
  const exact = exactMap.get(pathname);
  if (exact !== undefined) return exact;
  let best;
  for (const [prefix, route] of prefixMap) {
    if (pathname !== prefix && !pathname.startsWith(`${prefix}/`)) continue;
    if (best === undefined || prefix.length > best.path.length) best = route;
  }
  return best;
}

async function testHostAndAssets(assetUrls) {
  const tempHome = mkdtempSync(join(tmpdir(), "ef-host-"));
  const prevHome = process.env.DSH_HOME;
  process.env.DSH_HOME = tempHome;

  const exactMap = new Map();
  const prefixMap = new Map();
  const fakeCtx = {
    webServer: {
      register(spec) {
        const table = spec.kind === "exact" ? exactMap : prefixMap;
        table.set(spec.path, spec);
        return () => table.delete(spec.path);
      },
    },
    effect(fn) {
      fn();
    },
  };

  try {
    applyHost(fakeCtx);
    assert.equal(exactMap.size, 3, "expected 3 exact routes (/config, /health, /media)");
    assert.equal(prefixMap.size, 2, "expected 2 prefix routes (/endfield-theme/assets, /endfield-theme/media)");
    assert.ok(prefixMap.has("/endfield-theme/assets"), "prefix route MUST NOT have trailing slash");
    assert.ok(prefixMap.has("/endfield-theme/media"), "media prefix route MUST NOT have trailing slash");

    const callUrl = (method, rawUrl, bodyData, reqHeaders = {}) =>
      new Promise((resolveRes) => {
        const pathname = new URL(rawUrl, "http://127.0.0.1").pathname;
        const route = matchDshWebRoute(exactMap, prefixMap, pathname);
        if (!route) {
          resolveRes({ statusCode: 404, headers: {}, body: null });
          return;
        }
        let statusCode = 0;
        let headers = {};
        const req = {
          method,
          url: rawUrl,
          headers: reqHeaders,
          async *[Symbol.asyncIterator]() {
            if (bodyData !== undefined) {
              yield Buffer.isBuffer(bodyData) ? bodyData : Buffer.from(bodyData, "utf8");
            }
          },
        };
        const res = {
          writeHead(st, hdr) {
            statusCode = st;
            headers = hdr;
          },
          end(data) {
            resolveRes({ statusCode, headers, body: data });
          },
        };
        route.handler(req, res);
      });

    // 1. Health endpoint
    const h1 = await callUrl("GET", "/endfield-theme/health");
    assert.equal(h1.statusCode, 200);
    assert.equal(JSON.parse(h1.body).ok, true);

    // 2. Config GET/POST
    const g1 = await callUrl("GET", "/endfield-theme/config");
    assert.equal(g1.statusCode, 200);
    assert.equal(JSON.parse(g1.body).config.radialSettings, DEFAULT_CONFIG.radialSettings);

    const p1 = await callUrl("POST", "/endfield-theme/config", JSON.stringify({ preset: "light", radialSettings: false }));
    assert.equal(p1.statusCode, 200);
    assert.equal(JSON.parse(p1.body).config.preset, "light");
    assert.equal(JSON.parse(p1.body).config.radialSettings, false);

    // 3. Verify EVERY asset URL referenced in client.js resolves on disk AND returns 200 via exact dsh-host-webserver matcher
    for (const url of assetUrls) {
      const diskPath = resolveSafeAssetPath(new URL(url, "http://127.0.0.1").pathname);
      assert.ok(diskPath, `resolveSafeAssetPath failed for ${url}`);
      const st = statSync(diskPath);
      assert.ok(st.isFile() && st.size > 0, `asset missing or empty: ${diskPath}`);
      const res = await callUrl("GET", url);
      assert.equal(res.statusCode, 200, `HTTP ${res.statusCode} for ${url}`);
    }

    // 3b. Verify watch-panel-pc.json and EVERY sprite referenced inside it return 200 OK
    const sceneRes = await callUrl("GET", "/endfield-theme/assets/prefabs/watch-panel-pc.json");
    assert.equal(sceneRes.statusCode, 200, "watch-panel-pc.json must return 200");
    const sceneJson = JSON.parse(sceneRes.body.toString("utf8"));
    assert.deepEqual(sceneJson.designSize, [1920, 1080]);
    assert.ok(sceneJson.stats.resolvedSpriteRefs > 0, "expected resolvedSpriteRefs > 0");
    assert.equal(
      sceneJson.stats.resolvedSpriteRefs,
      sceneJson.stats.totalSpriteRefs,
      "all WatchPanel_PC sprite refs must be resolved",
    );
    const sceneSprites = new Set();
    const collectSprites = (n) => {
      if (!n) return;
      if (n.image?.sprite) sceneSprites.add(n.image.sprite);
      if (n.children) for (const c of n.children) collectSprites(c);
    };
    collectSprites(sceneJson.root);
    for (const sp of sceneSprites) {
      const spUrl = `/endfield-theme/assets/watch_sprites/${encodeURIComponent(sp)}`;
      const r = await callUrl("GET", spUrl);
      assert.equal(r.statusCode, 200, `WatchPanel_PC sprite ${sp} returned HTTP ${r.statusCode}`);
      assert.ok(r.body && r.body.length > 0, `WatchPanel_PC sprite ${sp} is empty`);
    }

    // 3c. Verify rendered 1920x1080 bounding boxes of all critical WatchPanel_PC nodes
    const bboxMap = new Map();
    const walkBbox = (n, px, py, pw, ph, parentHasRect, isRoot) => {
      if (!n || n.active === false) return;
      const box = isRoot
        ? { left: 0, top: 0, width: 1920, height: 1080, transform: "" }
        : computeUnityRect(n.rect, pw, ph, { isWorldChild: !parentHasRect && !!n.rect });
      const absX = px + box.left;
      const absY = py + box.top;
      bboxMap.set(n.name, { absX, absY, width: box.width, height: box.height, transform: box.transform });
      const nextW = isRoot ? 1920 : (n.rect ? box.width : pw);
      const nextH = isRoot ? 1080 : (n.rect ? box.height : ph);
      const nextHasRect = isRoot || !!n.rect;
      for (const c of n.children || []) walkBbox(c, absX, absY, nextW, nextH, nextHasRect, false);
    };
    walkBbox(sceneJson.root, 0, 0, 1920, 1080, false, true);
    for (const reqName of [
      "MainRing", "OutRing", "CharInfoBtnShadow", "ActivityBtnShadow", "GachaBtnShadow",
      "PurchaseBtnNode", "BannerNode", "Group1", "Group2", "Group3", "Group4",
      "TechtreeBtn", "ReportBtn", "CloseButtonNode", "RegionRoot",
    ]) {
      const b = bboxMap.get(reqName);
      assert.ok(b, `missing bounding box for ${reqName}`);
      assert.ok(b.width > 0 && b.height > 0, `${reqName} has non-positive size ${b.width}x${b.height}`);
      assert.ok(!b.transform.includes("scale(0, 0)"), `${reqName} has zero scale`);
      assert.ok(b.absX + b.width > 0 && b.absX < 1920, `${reqName} horizontally off-screen: ${b.absX}`);
      assert.ok(b.absY + b.height > 0 && b.absY < 1080, `${reqName} vertically off-screen: ${b.absY}`);
    }

    // 4. Verify untruncated Watch/Setting clips & matching node tracks exist in endfield-clips.json
    const clipRes = await callUrl("GET", "/endfield-theme/assets/anims/endfield-clips.json");
    assert.equal(clipRes.statusCode, 200);
    const clips = JSON.parse(clipRes.body.toString("utf8"));
    assert.ok(
      clips.commondecoline_in &&
        clips.watch_in01 &&
        clips.watch_loop &&
        clips.watch_out &&
        clips.gamesetting_in &&
        clips.gamesetting_change,
      "missing required AnimationClips (including watch_in01, watch_loop, watch_out)",
    );
    assert.equal(clips.watch_loop.loopTime, true, "watch_loop must have loopTime === true");
    for (const tr of clips.watch_loop.tracks) {
      assert.ok(bboxMap.has(tr.path.split("/").pop()), `watch_loop path ${tr.path} missing from WatchPanel_PC`);
    }
    const gsInPaths = new Set(clips.gamesetting_in.tracks.map((t) => t.path));
    assert.ok(gsInPaths.has("Main/TopNode") && gsInPaths.has("Main/TabsPC"), "gamesetting_in missing Main/TopNode or Main/TabsPC");
    assert.ok(clips.gamesetting_change.tracks.some((t) => t.path === "Main/ContentNode/SettingListNode"), "gamesetting_change missing SettingListNode");

    // 4b. Verify watch_in01, watch_loop, watch_out compile to valid WAAPI keyframe timelines
    const inCompiled = compileClipKeyframes(clips.watch_in01, { baseline: "end" });
    const hingeIn = inCompiled.get("Content/WatchNode");
    assert.ok(hingeIn && Math.abs(hingeIn[0].rotX - 35) < .05, "Watch should enter at the original 35 degree angle");
    assert.ok(Math.abs(hingeIn.at(-1).rotX) < .05, "Watch should rest flat");
    assert.equal(clips.prts_in.tracks.some((t) => t.path === "Main/PRTSBase/Top"), true);
    const landing = compileClipKeyframes(clips.prtsdocument_in, { baseline: "end" });
    for (const side of ["Left", "Right"]) {
      const panel = landing.get("Main/GameObject/" + side);
      assert.ok(panel && panel[0].opacity === 0 && panel.at(-1).opacity === 1);
      assert.equal(panel.at(-1).dx, 0, "landing panel must settle at native position");
    }
    const blueIn = inCompiled.get("Content/WatchNode/canvas_watch/MiddleDecoNode/BlueRingNode");
    assert.ok(blueIn && blueIn.length >= 10, "BlueRingNode must have compiled watch_in01 keyframes");
    assert.ok(Math.abs(blueIn[0].rotZ - 80) < 1.0, `BlueRingNode watch_in01 must start near 80deg, got ${blueIn[0].rotZ}`);
    assert.ok(Math.abs(blueIn[blueIn.length - 1].rotZ) < 0.1, "BlueRingNode watch_in01 must land at 0deg");

    const midRingIn = inCompiled.get("Content/WatchNode/canvas_watch/MiddleDecoNode/MiddleRing01");
    assert.ok(midRingIn && midRingIn.length >= 10, "MiddleRing01 must have compiled watch_in01 keyframes");
    assert.ok(
      Math.abs(midRingIn[midRingIn.length - 1].rotZ - midRingIn[0].rotZ) < 20,
      `MiddleRing01 must unwrap smoothly (+175 -> +180), got ${midRingIn[0].rotZ} -> ${midRingIn[midRingIn.length - 1].rotZ}`,
    );

    const loopCompiled = compileClipKeyframes(clips.watch_loop, { baseline: "start" });
    const blueLoop = loopCompiled.get("Content/WatchNode/canvas_watch/MiddleDecoNode/BlueRingNode");
    const logoLoop = loopCompiled.get("Content/WatchNode/EndfieldLogo");
    assert.ok(blueLoop && blueLoop.some((f) => Math.abs(f.rotZ) > 10), "watch_loop BlueRingNode must rotate");
    assert.ok(logoLoop && logoLoop.some((f) => Math.abs(f.rotZ) > 45), "watch_loop EndfieldLogo must rotate");

    // 4c. Seam continuity: every watch_loop node must match watch_in01 end angle (<0.05deg),
    // and TechLine revealScaleY must preserve static baseSy (~50.55) instead of snapping to 1.
    for (const [p, lFrames] of loopCompiled.entries()) {
      const iFrames = inCompiled.get(p);
      if (iFrames && iFrames.at(-1).rotZ != null) {
        assert.ok(Math.abs(iFrames.at(-1).rotZ - lFrames[0].rotZ) < 0.05, `${p} watch_in01 end rotZ must match watch_loop start rotZ`);
      }
    }
    const techIn = inCompiled.get("Content/WatchNode/canvas_watch/MiddleDecoNode/TechLineNode/LeftTechline");
    assert.ok(techIn && techIn.at(-1).sy === null && Math.abs((techIn.at(-1).revealScaleY ?? 0) - 1) < 0.01, "TechLine must preserve baseSy via revealScaleY");

    const outCompiled = compileClipKeyframes(clips.watch_out, { baseline: "start" });
    assert.ok(Math.abs(outCompiled.get("Content/WatchNode").at(-1).rotX - 50) < .05);
    await testWatchNativePlayback(clips);
    const decoOut = outCompiled.get("Content/WatchNode/canvas_watch/MiddleDecoNode/DecoOut");
    assert.ok(decoOut && decoOut[0].opacity > 0.9 && decoOut[decoOut.length - 1].opacity < 0.05, "watch_out DecoOut must fade out to 0");

    // 5. Path traversal protection & 404 on missing asset
    assert.equal(resolveSafeAssetPath("/endfield-theme/assets/../../etc/passwd"), null);
    assert.equal(resolveSafeAssetPath("/endfield-theme/assets/%2e%2e/etc/passwd"), null);
    assert.equal(resolveSafeMediaPath("/endfield-theme/media/../../etc/passwd"), null);
    const miss = await callUrl("GET", "/endfield-theme/assets/nonexistent.png");
    assert.equal(miss.statusCode, 404);

    // 6. Custom media upload, serve, config persistence, and delete
    const fakePng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
    const soundtrack = readFileSync(join(root,"assets/sfx/open.mp3"));
    const musicUrl = "/endfield-theme/media?slot=music";
    const music = JSON.parse((await callUrl("POST", musicUrl, soundtrack, {"content-type":"audio/mpeg"})).body);
    assert.match(music.url, /music\.mp3\?v=\d+$/);
    assert.equal(music.config.landingMusic, music.url);
    assert.equal((await callUrl("POST",musicUrl,Buffer.from("ID3broken tag only"))).statusCode,400);
    assert.deepEqual((await callUrl("GET",music.url)).body,soundtrack);
    const foreground = JSON.parse((await callUrl("POST","/endfield-theme/media?slot=overlay",fakePng)).body);
    assert.equal(foreground.config.landingOverlay,foreground.url);
    assert.equal(foreground.config.landingMusic,music.url);
    assert.equal(JSON.parse((await callUrl("DELETE",musicUrl)).body).config.landingMusic,"");
    console.log("Scene overlay, MP3 storage and recovery after invalid audio PASSED");
    const up = await callUrl("POST", "/endfield-theme/media?slot=watchBg", fakePng, { "content-type": "image/png" });
    assert.equal(up.statusCode, 200, "media upload must return 200");
    const upJson = JSON.parse(up.body.toString("utf8"));
    assert.ok(upJson.ok && upJson.url.startsWith("/endfield-theme/media/watchBg.png"), "media url mismatch");
    assert.equal(upJson.config.customWatchBg, upJson.url, "upload must persist customWatchBg in config");

    const served = await callUrl("GET", upJson.url);
    assert.equal(served.statusCode, 200, "uploaded media must serve 200");
    assert.equal(Buffer.compare(served.body, fakePng), 0, "served media bytes must match uploaded bytes");

    const del = await callUrl("DELETE", "/endfield-theme/media?slot=watchBg");
    assert.equal(del.statusCode, 200, "media delete must return 200");
    assert.equal(JSON.parse(del.body.toString("utf8")).config.customWatchBg, "", "delete must clear customWatchBg");
    await callUrl("POST", "/endfield-theme/config", JSON.stringify({ assistantName: "  雾音助手  " }));
    const assistant = JSON.parse((await callUrl("POST", "/endfield-theme/media?slot=assistantAvatar", fakePng, { "content-type": "image/png" })).body);
    assert.equal(assistant.config.assistantName, "雾音助手");
    assert.ok(assistant.url.startsWith("/endfield-theme/media/assistantAvatar.png"));
    assert.equal(assistant.config.customAssistantAvatar, assistant.url);
    assert.equal(assistant.config.customAvatar, "");
    const cleared = JSON.parse((await callUrl("DELETE", "/endfield-theme/media?slot=assistantAvatar")).body);
    assert.equal(cleared.config.customAssistantAvatar, "");
    assert.equal(cleared.config.assistantName, "雾音助手");
    const afterDel = await callUrl("GET", upJson.url);
    assert.equal(afterDel.statusCode, 404, "deleted media must return 404");

    console.log(`Host & Asset Integrity test PASSED (${assetUrls.length} referenced assets verified 200 OK)`);
  } finally {
    if (prevHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prevHome;
    rmSync(tempHome, { recursive: true, force: true });
  }
}

async function testWatchNativePlayback(clips) {
  const player = new EndfieldAnimPlayer();
  player.clips = clips;
  const effects = [];
  let scans = 0;
  const logo = {
    getAttribute: (k) => ({ "data-ef-node": "Content/WatchNode/EndfieldLogo",
      "data-ef-base-sx": "0.55", "data-ef-base-sy": "0.55" })[k] ?? null,
    animate(frames, timing) {
      const a = { frames, timing, cancelled: false, cancel() { this.cancelled = true; } };
      effects.push(a);
      return a;
    },
  };
  const stage = { querySelectorAll(selector) {
    scans++;
    assert.equal(selector, "[data-ef-node]");
    return [logo];
  } };
  const stopFirst = player.playClip(stage, "watch_loop", { loop: true });
  await Promise.resolve();
  assert.equal(scans, 1, "one scene lookup per native loop");
  assert.equal(effects.length, 1);
  assert.equal(effects[0].timing.iterations, Infinity);
  assert.ok(effects[0].frames.every((k) => k.transform.includes("scale(0.5500, 0.5500)")));
  const stopSecond = player.playClip(stage, "watch_loop", { loop: true });
  await Promise.resolve();
  assert.equal(effects[0].cancelled, true, "restarting the same loop retires its old effect");
  assert.equal(effects[1].frames, effects[0].frames, "replay should reuse the prepared compositor keys");
  stopFirst();
  player.setMotionMode("reduced");
  assert.equal(effects[1].cancelled, true);
  stopSecond();
  assert.equal(player.activeRuns.size, 0);
  player.disposeAll();
  console.log("Watch native playback, 3D transitions, cancellation and PRTS landing checks PASSED");
}

function testClient() {
  const clientCode = readFileSync(join(root, "client.js"), "utf8");
  let loaded = null;
  const fakeWindow = {
    __ModuleLoader__: {
      load(entry) {
        loaded = entry;
      },
    },
  };
  const fakeReact = {
    Fragment: Symbol("Fragment"),
    createElement: (...args) => ({ args }),
    useState: (init) => [typeof init === "function" ? init() : init, () => {}],
    useEffect: () => {},
    useRef: (v) => ({ current: v }),
    memo: (c) => c,
    useMemo: (fn) => fn(),
    useCallback: (fn) => fn,
  };
  const fakeReactDOM = {
    createPortal: (node, container) => ({ node, container }),
  };

  const fn = new Function("window", clientCode);
  fn(fakeWindow);
  assert.ok(loaded && typeof loaded.factory === "function", "client.js did not register module");

  const plugin = loaded.factory((id) => {
    if (id === "react") return fakeReact;
    if (id === "react-dom") return fakeReactDOM;
    throw new Error(`unexpected require(${id})`);
  });
  assert.deepEqual(plugin.inject, ["theme", "slots", "locale"]);

  const registeredSlots = [];
  let overriddenTokens = null;
  const fakeCtx = {
    theme: {
      getTheme: () => ({ active: { colorScheme: "dark" } }),
      overrideTokens: (_src, tokens) => {
        overriddenTokens = tokens;
        return () => {};
      },
    },
    slots: {
      inject: (_slot, regFn) => regFn(),
      register: (opts, comp) => {
        registeredSlots.push({ opts, comp });
        return () => {};
      },
    },
    locale: {
      register: () => () => {},
      bind: () => (k) => k,
    },
    effect: (fn2) => {
      const cleanup = fn2();
      return typeof cleanup === "function" ? cleanup : () => {};
    },
    on: () => () => {},
  };

  plugin.apply(fakeCtx);
  assert.ok(overriddenTokens, "tokens should be overridden");
  assert.equal(DEFAULT_CONFIG.nativeRadius, false, "nativeRadius must default to off");
  assert.ok(overriddenTokens["--dsw-radius-panel"], "default theme keeps its radius tokens");
  for (const [k, v] of Object.entries(overriddenTokens)) {
    assert.ok(v && typeof v.light === "string" && typeof v.dark === "string", `token ${k} must be {light, dark}`);
  }
  assert.ok(clientCode.includes("data-ef-native-radius"), "missing native-radius DOM state");
  assert.ok(clientCode.includes("clip-path: none !important"), "native radius must cancel the new-session chamfer");
  assert.ok(clientCode.includes("background-color: transparent !important"), "native radius must restore the image gallery backdrop");

  const slotNames = registeredSlots.map((s) => `${s.opts.name}:${s.opts.priority ?? 0}`);
  assert.ok(slotNames.includes("conversation.hero.brand.mark:-10"), "missing native landing slot");
  assert.ok(slotNames.includes("sidebar.brand.mark:-10"), "missing shadowed sidebar.brand.mark");
  assert.ok(slotNames.includes("sidebar.brand.name:-10"), "missing shadowed sidebar.brand.name");
  assert.ok(slotNames.includes("shell.overlay:0"), "missing shell.overlay");
  assert.ok(slotNames.includes("settings.section:0"), "missing settings.section");
  assert.ok(slotNames.includes("sidebar.footer.action:0"), "missing sidebar.footer.action");

  // Extract all /endfield-theme/assets/... file URLs referenced in client.js
  const matches = clientCode.match(/\/endfield-theme\/assets\/[A-Za-z0-9_./%-]+/g) || [];
  const uniqueUrls = [...new Set(matches)].filter((u) => !u.endsWith("/"));
  assert.ok(uniqueUrls.length >= 18, `expected >= 18 asset URLs in client.js, got ${uniqueUrls.length}`);

  // Z-index & zero-overlap invariants (v4.0)
  const clusterMatch = clientCode.match(/\.ef-hud-titlebar-cluster\s*\{[^}]*\}/);
  assert.ok(clusterMatch, "missing .ef-hud-titlebar-cluster");
  const zMatch = clusterMatch[0].match(/z-index:\s*(\d+)/);
  assert.ok(zMatch && Number(zMatch[1]) < 25, "ef-hud-titlebar-cluster z-index must be < 25");
  assert.ok(clusterMatch[0].includes("right: 152px"), "ef-hud-titlebar-cluster must be right-docked at 152px");
  assert.ok(!clusterMatch[0].includes("left: 0"), "ef-hud-titlebar-cluster must NEVER touch left: 0");

  assert.ok(
    clientCode.includes("clip-path: none !important") &&
      clientCode.includes("backdrop-filter: none !important") &&
      !clientCode.includes("z-index: 120 !important"),
    "popup menus must disable clip-path/backdrop-filter and never stack below Settings overlay (z-index 1000)",
  );
  assert.ok(
    !clientCode.includes(".V4vHZW_runningText::before") &&
      clientCode.includes(".V4vHZW_runningIcon > *") &&
      clientCode.includes(".V4vHZW_runningIcon::before"),
    "running status icon must replace .V4vHZW_runningIcon and never inject ::before into TextShimmer (.V4vHZW_runningText)",
  );
  assert.ok(
    clientCode.includes('.AnXs9G_overlay[data-ef-radial-open="1"]') &&
      clientCode.includes(".ef-wpc-overlay") &&
      clientCode.includes("top: var(--dsh-windows-titlebar-height"),
    "settings overlay and WatchPanel_PC overlay must start below Windows titlebar",
  );
  for (const cls of [".ef-ugui-viewport", ".ef-ugui-canvas", ".ef-ugui-center-map", ".ef-ugui-operator-card", ".ef-ugui-banner-card"]) {
    assert.ok(clientCode.includes(cls), `missing UGUI WatchPanel_PC element ${cls}`);
  }
  assert.ok(clientCode.includes("/endfield-theme/assets/prefabs/watch-panel-pc.json"), "missing watch-panel-pc.json fetch");
  assert.ok(clientCode.includes("ef-open-section"), "missing ef-open-section Watch -> Settings bridge");
  assert.ok(clientCode.includes('openWatchSettings("终末地主题")') && clientCode.includes('openWatchSettings("模型")'), "missing bottom blade shortcuts");
  assert.ok(clientCode.includes("readOperatorProfile") && clientCode.includes("zSpNNG_image"), "missing user avatar sync");
  assert.ok(clientCode.includes("ef-wpc-bg") && clientCode.includes('height: "1100px"'), "missing Watch GPU perf optimizations");
  assert.ok(clientCode.includes("rotZOverride: 0"), "missing Prefab mid-loop rotation normalization");
  assert.ok(clientCode.includes("matchSettingSection") && clientCode.includes("ef-wpc-toast"), "missing section alias matcher or Watch toast feedback");
  assert.ok(clientCode.includes('openWatchSettings("账号与余额")'), "missing operator card click handler");
  assert.ok(clientCode.includes("uploadMedia") && clientCode.includes("/endfield-theme/media"), "missing custom media upload client wiring");
  assert.ok(
    clientCode.includes("openNativeSettings") &&
      clientCode.includes("consumePendingSection") &&
      clientCode.includes("triggerNewSessionCommand"),
    "missing Desktop shortcut & pendingSection helpers",
  );
  // Verify optional Cordis shortcuts injection + repeated settings.open invocation
  let shortcutCalls = 0;
  let injectedShortcuts = false;
  const mockRegistry = {
    commands: new Map([
      [
        "settings.open",
        {
          resolve: () => ({
            status: "handled",
            run: () => {
              shortcutCalls++;
            },
          }),
        },
      ],
    ]),
  };
  const shortcutCtx = {
    ...fakeCtx,
    inject: (deps, cb) => {
      if (Array.isArray(deps) && deps.includes("shortcuts")) {
        injectedShortcuts = true;
        cb({ shortcuts: { registry: mockRegistry } });
      }
      return () => {};
    },
    slots: {
      inject: (_slot, regFn) => regFn(),
      register: () => () => {},
    },
  };
  const p2 = loaded.factory((id) => (id === "react" ? fakeReact : fakeReactDOM));
  p2.apply(shortcutCtx);
  assert.ok(injectedShortcuts, "plugin must call ctx.inject(['shortcuts'], ...)");
  for (let i = 0; i < 3; i++) {
    mockRegistry.commands.get("settings.open").resolve({ modal: null, region: "page" }).run();
  }
  assert.equal(shortcutCalls, 3, "settings.open must fire repeatedly");
  for (const iconFile of ["audio_normal.png", "audio_mute.png", "trash2-50.png", "icon_secmenu_01.png", "icon_secmenu_04.png"]) {
    assert.ok(uniqueUrls.some((url) => url.endsWith("/" + iconFile)), "missing official icon asset " + iconFile);
  }
  assert.ok(
    !clientCode.includes('"恢复原生"') && !clientCode.includes('"音效·开"') && !clientCode.includes('"重播开场"'),
    "redundant Watch right-grid filler items must be removed",
  );
  assert.ok(clientCode.includes("BannerNode/News_Deco"), "BannerNode/News_Deco must be hidden");

  // Performance invariants: zero CPU pixel tinting & zero full-screen 18px blur
  assert.ok(!clientCode.includes("Logo_18_big.png"), "rating badge must not be used as the boot logo");
  for (const file of ["login_logo01.png", "login_endfield_logo.png", "bg_loading_dijiang_1.png",
                      "bg_loading_map01_lv001_1.png", "bg_loading_map02_lv005_1.png"]) {
    assert.ok(uniqueUrls.some((url) => url.endsWith("/" + file)), "missing landing asset " + file);
  }
  assert.ok(!clientCode.includes("ef-hud-canvas") && !clientCode.includes("clearRect("), "avoid fullscreen pointer redraws");
  assert.ok(!clientCode.includes("getImageData"), "must not use CPU getImageData tinting");
  assert.ok(!clientCode.includes("toDataURL"), "must not use CPU toDataURL encoding");
  assert.ok(!clientCode.includes("backdrop-filter: blur(18px)"), "must not use heavy full-screen 18px blur");

  console.log("Client smoke & layout-invariant test PASSED (slots:", slotNames.join(", "), ")");
  return uniqueUrls;
}

function testAnimPlayerCleanup() {
  // Quaternion & angle unwrapping accuracy
  assert.ok(Math.abs(quatToDegZ(0, 0, 0, 1) - 0) < 1e-4, "identity quat must be 0deg");
  assert.ok(Math.abs(quatToDegZ(0, 0, Math.SQRT1_2, Math.SQRT1_2) - 90) < 1e-3, "+90deg quat check");
  assert.ok(Math.abs(quatToDegZ(0, 0, -Math.SQRT1_2, Math.SQRT1_2) + 90) < 1e-3, "-90deg quat check");
  const unwrapped = unwrapAngleSequence([175, -180, -175]);
  assert.deepEqual(unwrapped, [175, 180, 185], "angle unwrapping must avoid -355deg wraparound flip");

  const player = new EndfieldAnimPlayer();
  const mockNode = {
    style: { transform: "", opacity: "", visibility: "" },
    getAttribute: () => null,
  };
  const mockRoot = {
    querySelectorAll: (sel) => (sel.includes("Main\\/TopNode") || sel.includes("TopNode") ? [mockNode] : []),
  };
  const origCss = globalThis.CSS;
  globalThis.CSS = { escape: (s) => s.replace(/[^a-zA-Z0-9_-]/g, "\\$&") };
  try {
    const clip = {
      duration: 0.1,
      loopTime: false,
      tracks: [
        {
          path: "Main/TopNode",
          property: "m_AnchoredPosition.y",
          keyframes: [
            { t: 0, v: 80, inSlope: 0, outSlope: 0 },
            { t: 0.1, v: 0, inSlope: 0, outSlope: 0 },
          ],
        },
      ],
    };
    player.applyTracksAtTime(mockRoot, clip, 0, { baseline: "end" });
    assert.ok(mockNode.style.transform.includes("-80.00px"), "at t=0 should offset from resting baseline");
    player.applyTracksAtTime(mockRoot, clip, 0.1, { baseline: "end" });
    assert.ok(mockNode.style.transform.includes("0.00px"), "at t=dur should reach 0px resting baseline");
    player.clearTrackStyles(mockRoot, clip);
    assert.equal(mockNode.style.transform, "", "clearTrackStyles must reset inline transform");

    // Preloaded clips must attach WAAPI animations synchronously (zero 1-frame flash)
    let syncCalled = 0;
    const waapiTarget = {
      isConnected: true,
      style: { transform: "", opacity: "", visibility: "" },
      getAttribute: () => null,
      animate: () => {
        syncCalled++;
        return { onfinish: null, cancel: () => {} };
      },
    };
    const waapiRoot = {
      isConnected: true,
      querySelectorAll: (sel) => (sel.includes("TopNode") ? [waapiTarget] : []),
    };
    player.clips = { sync_test: clip };
    const stopSync = player.playClip(waapiRoot, "sync_test", { baseline: "end" });
    assert.equal(syncCalled, 1, "playClip with preloaded clips must call el.animate synchronously");
    stopSync();

    console.log("EndfieldAnimPlayer quaternion, unwrap, baseline, sync WAAPI & cleanup test PASSED");
  } finally {
    globalThis.CSS = origCss;
  }
}

function testUguiRectMath() {
  // Center-anchored 200x100 at (+50, +100) inside 1920x1080
  const c = computeUnityRect(
    { anchoredPos: [50, 100], sizeDelta: [200, 100], anchorMin: [0.5, 0.5], anchorMax: [0.5, 0.5], pivot: [0.5, 0.5], scale: [1, 1] },
    1920,
    1080,
  );
  assert.equal(c.left, 910);
  assert.equal(c.top, 390);
  assert.equal(c.width, 200);
  assert.equal(c.height, 100);

  // Full-stretch with 0 offsets
  const s = computeUnityRect(
    { anchoredPos: [0, 0], sizeDelta: [0, 0], anchorMin: [0, 0], anchorMax: [1, 1], pivot: [0.5, 0.5], scale: [1, 1] },
    1920,
    1080,
  );
  assert.equal(s.left, 0);
  assert.equal(s.top, 0);
  assert.equal(s.width, 1920);
  assert.equal(s.height, 1080);
  console.log("UGUI RectTransform math test PASSED");
}

async function testRealCordisActivation() {
  const cordisPath = process.env.DSH_CORDIS_PATH ||
    "D:/DeepSeek Harness/resources/app/dsh/node_modules/@deepseek-ai/cordis/lib/index.js";
  if (!process.env.DSH_CORDIS_PATH && !statSync(cordisPath, {throwIfNoEntry:false})) {
    console.log("Real Cordis activation test SKIPPED (set DSH_CORDIS_PATH to the Cordis entry file)");
    return;
  }
  const cordis = await import(pathToFileURL(resolve(cordisPath)).href);
  const { Context, Service } = cordis;
  const clientCode = readFileSync(join(root, "client.js"), "utf8");
  let loaded = null;
  new Function("window", clientCode)({ __ModuleLoader__: { load(e) { loaded = e; } } });
  const React = {
    Fragment: Symbol("Fragment"), createElement: (...a) => ({ a }),
    useState: (i) => [typeof i === "function" ? i() : i, () => {}], useEffect() {}, useLayoutEffect() {},
    useRef: (v) => ({ current: v }), memo: (c) => c, useMemo: (f) => f(), useCallback: (f) => f,
  };
  const ReactDOM = { createPortal: (n, c) => ({ n, c }) };
  const makeService = (name, impl) => class extends Service {
    constructor(ctx) { super(ctx, name, true); Object.assign(this, impl); }
  };
  const services = [
    makeService("theme", { getTheme: () => ({ active: { colorScheme: "dark" } }), overrideTokens: () => () => {} }),
    makeService("slots", { inject: () => () => {}, register: () => () => {} }),
    makeService("locale", { register: () => () => {}, bind: () => (k) => k }),
  ];
  const shortcuts = makeService("shortcuts", { registry: { commands: new Map() } });
  for (const withShortcuts of [true, false]) {
    const ctx = new Context();
    const errors = [];
    ctx.on("internal/error", (e) => errors.push(e));
    for (const s of services) ctx.plugin(s);
    if (withShortcuts) {
      ctx.plugin(shortcuts);
      ctx.plugin(makeService("uiWorkspace", { openSession() {} }));
      ctx.plugin(makeService("sessions", { list: { getSnapshot: () => ({}) } }));
      ctx.plugin(makeService("workspaces", { list: { getSnapshot: () => ({}) } }));
    }
    const plugin = loaded.factory((id) => (id === "react" ? React : ReactDOM));
    const fiber = ctx.plugin(plugin);
    await new Promise((r) => setTimeout(r, 50));
    assert.equal(errors.length, 0, "Cordis internal errors: " + errors.map(String).join("; "));
    assert.equal(fiber.state, 2, `plugin must activate in real Cordis (withShortcuts=${withShortcuts}, state=${fiber.state})`);
  }
  console.log("Real Cordis activation test PASSED (with and without shortcuts service)");
}

function checkWatchMap() {
  const sidebar = { querySelectorAll: () => [] };
  const ids = Array.from({ length: 12 }, (_, i) => "id-" + i);
  const byId = Object.fromEntries(ids.map((id,i) => [id, { id, title: "同名", updatedAt: i, blank: i === 11 }]));
  const archivedSessionIds = ["id-10"];
  const opened = [];
  const services = {
    sessions: { list: { getSnapshot: () => ({ phase: "ready", ids, byId }) } },
    workspaces: { list: { getSnapshot: () => ({ phase: "ready", archivedSessionIds }) } },
    uiWorkspace: { selection: { getSnapshot: () => ({ sessionId: "id-0" }) }, openSession: id => opened.push(id) },
  };
  const rows = readWatchSessions(services, sidebar);
  assert.deepEqual(rows.map(r => r.id), [9,8,7,6,5,4,0].map(i => "id-" + i));
  assert.equal(rows[6].active, true);
  const home = { yaw: -.12, tilt: .88, zoom: 1, focusX: 0, focusZ: 0, rise: 1 };
  for (const site of rows) {
    const [x,y] = projectWatchTerrain(site.x, site.z, home);
    assert.ok(Math.hypot(x-.5,y-.5) < .458, "home view must expose all session pins");
  }
  const at = distance => watchOrbitView({ ...home, distance, longitude:0, latitude:0 });
  const orbit = at(WATCH_ORBIT_END);
  assert.ok(orbit.r > .65 && orbit.r < .9 && orbit.signals === 0 && orbit.cover === 1);
  for (const { x, z } of rows) {
    const [px,py] = projectWatchTerrain(x,z,orbit);
    const [gx,gy,depth] = projectWatchGlobe(x,z,orbit);
    assert.ok(depth>0 && Math.hypot(px-gx,py-gy)<1e-6, "locator must register with the terrain");
    assert.ok(projectWatchGlobe(x,z,{ ...orbit, lon:Math.PI })[2]<0);
    assert.deepEqual(projectWatchTerrain(x,z,at(0)), projectWatchTerrain(x,z,home));
  }
  for (let d=1; d<=WATCH_ORBIT_END; d++) {
    const before = at(d-1), after = at(d);
    assert.ok(after.zoom < before.zoom && after.cover >= before.cover && after.signals <= before.signals);
    assert.ok(Math.abs(after.cover-before.cover)<.005 && Math.abs(after.signals-before.signals)<.008);
  }
  openWatchSession(services, rows[1].id);
  archivedSessionIds.push(rows[0].id);
  openWatchSession(services, rows[0].id);
  assert.deepEqual(opened, ["id-8"]);
  assert.deepEqual(readWatchSessions(null, sidebar), []);
  console.log("Watch session navigation, archive exclusion and projection PASSED");
}

// Use the packaged scene after a cacheable failure. A failed prefetch must
// neither poison the next open nor cause duplicate requests on rapid clicks.
async function checkWatchSceneRecovery() {
  const original = globalThis.fetch;
  const requests = [];
  try {
    globalThis.fetch = async (url, options) => {
      assert.equal(url, "/endfield-theme/assets/prefabs/watch-panel-pc.json");
      requests.push(options.cache);
      if (requests.length === 1) return new Response("", {status: 503});
      return new Response(readFileSync(join(root, "assets/prefabs/watch-panel-pc.json")));
    };
    const pending = preloadWatchScene();
    assert.equal(preloadWatchScene(), pending);
    assert.equal(await pending, null);
    const scene = await preloadWatchScene();
    assert.ok(scene?.root);
    assert.equal(await preloadWatchScene(), scene);
    assert.deepEqual(requests, ["default", "reload"]);
    console.log("Watch scene prefetch, resource retry and reuse PASSED");
  } finally {
    globalThis.fetch = original;
  }
}

await checkWatchSceneRecovery();
checkWatchMap();
const assetUrls = testClient();
testUguiRectMath();
testAnimPlayerCleanup();
await testRealCordisActivation();
await testHostAndAssets(assetUrls);
