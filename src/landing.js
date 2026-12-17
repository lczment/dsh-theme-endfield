// The host owns the workspace picker, input bar and focus. The artwork is a
// sibling behind the native scroll area, scoped to this conversation pane.
const EF_SCENES = [
  { id: "dijiang", title: "帝江号", label: "DIJIANG", image: "/endfield-theme/assets/img/bg_loading_dijiang_1.png" },
  { id: "valley", title: "四号谷地", label: "VALLEY IV", image: "/endfield-theme/assets/img/bg_loading_map01_lv001_1.png" },
  { id: "wuling", title: "武陵", label: "WULING", image: "/endfield-theme/assets/img/bg_loading_map02_lv005_1.png" },
  { id:"prts", title:"PRTS 终端", label:"ARCHIVE", image:"/endfield-theme/assets/img/bg_prts_main_2.png" },
];

export function syncLandingPlate(body, cfg, scheme) {
  let id;
  try { id = localStorage.getItem("ef-landing-scene"); } catch {}
  const scene = EF_SCENES.find(item => item.id === id);
  const src = scene?.image || cfg.customLandingBg || EF_SCENES[scheme === "light" ? 1 : 0].image;
  body.style.setProperty("--ef-current-scene", "url(" + JSON.stringify(src) + ")");
}

export function makeLanding(React, ReactDOM, controller) {
  const h = React.createElement;
  const useLayout = React.useLayoutEffect || React.useEffect;
  return function Landing() {
    const [cfg, setCfg] = React.useState(() => controller.getConfig());
    const [pane, setPane] = React.useState(null);
    const [sceneId, select] = React.useState(() => {
      try { return localStorage.getItem("ef-landing-scene"); } catch { return null; }
    });
    const [scheme, setScheme] = React.useState(() => document.body.getAttribute("data-ef-scheme"));
    const anchor = React.useRef(null);
    const scenery = React.useRef(null);
    const imgRef = React.useRef(null);
    const prevImgRef = React.useRef(null);

    const music = React.useRef(null);
    const live = cfg.enabled && cfg.heroStage && !!ReactDOM?.createPortal;
    const scenes = React.useMemo(() => (
      cfg.customLandingBg
        ? [{
            id: "custom",
            title: cfg.customLandingTitle || "自定义场景",
            label: cfg.customLandingLabel || "CUSTOM",
            image: cfg.customLandingBg,
          }, ...EF_SCENES]
        : EF_SCENES
    ), [cfg.customLandingBg, cfg.customLandingTitle, cfg.customLandingLabel]);
    const prevCustomBgRef = React.useRef(cfg.customLandingBg);
    React.useEffect(() => {
      if (cfg.customLandingBg && cfg.customLandingBg !== prevCustomBgRef.current) {
        select("custom");
        try { localStorage.setItem("ef-landing-scene", "custom"); } catch {}
      }
      prevCustomBgRef.current = cfg.customLandingBg;
    }, [cfg.customLandingBg]);
    const foundIdx = sceneId ? scenes.findIndex((s) => s.id === sceneId) : -1;
    const index = foundIdx >= 0 ? foundIdx : (cfg.customLandingBg ? 0 : (scheme === "light" ? 1 : 0));
    const requested = scenes[index];
    const [scene, display] = React.useState(requested);
    // Keep music local to the selected user scene. Resume only after a
    // gesture if media autoplay is blocked. Stop on hide, exit and teardown.
    React.useEffect(() => {
      if (!live || !pane || scene.id !== "custom" || !cfg.landingMusic || !cfg.sfxEnabled || typeof Audio !== "function") return;
      const track = music.current = new Audio(cfg.landingMusic);
      track.loop = true;
      track.volume = controller.getConfig().sfxVolume * .55;
      let closed = false, failed = false, pending = false;
      const detach = () => {
        document.removeEventListener("pointerdown",retry,true);
        document.removeEventListener("keydown",retry,true);
      };
      const retry = () => { detach(); sync(); };
      const sync = () => {
        if (closed || failed) return;
        if (document.hidden || document.body.hasAttribute("data-ef-surface-open")) {
          track.pause();
          detach();
        } else if (track.paused && !pending) {
          pending = true;
          track.play().catch(error => {
            if (closed || error.name === "AbortError") return;
            if (error.name !== "NotAllowedError") { failed = true; return; }
            document.addEventListener("pointerdown",retry,true);
            document.addEventListener("keydown",retry,true);
          }).finally(() => { pending = false; });
        }
      };
      sync();
      const watch = new MutationObserver(sync);
      watch.observe(document.body, {attributes:true,attributeFilter:["data-ef-surface-open"]});
      document.addEventListener("visibilitychange",sync);

      return () => {
        watch.disconnect();
        document.removeEventListener("visibilitychange",sync);
        closed = true;
        detach();
        track.pause();
        track.removeAttribute("src");
        track.load();
        music.current = null;
      };
    }, [live,pane,scene.id,cfg.landingMusic,cfg.sfxEnabled]);
    React.useEffect(() => { if (music.current) music.current.volume = cfg.sfxVolume * .55; }, [cfg.sfxVolume]);
    const [failedImage, fail] = React.useState(null);
    const fallback = EF_SCENES[scheme === "light" ? 1 : 0];
    useLayout(() => {
      if (!live || !scene.image) return;
      const body = document.body;
      const url = "url(" + JSON.stringify(scene.image) + ")";
      body.style.setProperty("--ef-current-scene", url);
      // Retain the last decoded scene while the native chat replaces the hero.
    }, [scene.image,live]);
    const target = requested.image === failedImage ? fallback : requested;
    const nextScene = scenes[(index + 1) % scenes.length];
    const [prevScene, setPrevScene] = React.useState(null);
    // Keep a decoded plate on screen, coalescing rapid requests to the last
    // destination. A scheme change or uploaded image takes this same path.
    useLayout(() => {
      if (!live || !pane) {
        if (prevScene) setPrevScene(null);
        return;
      }
      if (prevScene || target === scene) return;
      if (scene.image === target.image) { display(target); return; }
      let cancelled = false;
      const image = new Image();
      image.decoding = "async";
      image.src = target.image;
      const commit = () => {
        if (cancelled) return;
        if (cfg.motion !== "reduced") setPrevScene(scene);
        display(target);
      };
      const failed = () => { if (!cancelled) fail(target.image); };
      if (image.decode) image.decode().then(commit, failed);
      else { image.onload = commit; image.onerror = failed; }
      return () => { cancelled = true; image.onload = image.onerror = null; };
    }, [live, pane, target, scene, prevScene, cfg.motion]);
    React.useEffect(() => controller.subscribe(setCfg), []);
    useLayout(() => {
      if (!live) { setPane(null); return; }
      setPane(anchor.current?.closest("[data-conversation-content],.an3WzG_body") || null);
      const sync = () => setScheme(document.body.getAttribute("data-ef-scheme"));
      sync();
      const observer = new MutationObserver(sync);
      observer.observe(document.body, { attributes: true, attributeFilter: ["data-ef-scheme"] });
      return () => observer.disconnect();
    }, [live]);
    React.useEffect(() => {
      if (!live || !pane || cfg.motion === "reduced" || !anchor.current) return;
      const stop = controller.anim.playClip(anchor.current, "prtsdocument_in", { baseline: "end" });
      return stop;
    }, [pane, live, cfg.motion]);

    React.useEffect(() => {
      if (!live || !pane || cfg.motion === "reduced" || !scenery.current) return;
      return controller.anim.playClip(scenery.current, "prts_in", { baseline: "end" });
    }, [live, pane, cfg.motion]);
    useLayout(() => {
      if (!live || !pane || !prevScene) return;
      if (cfg.motion === "reduced" || !imgRef.current?.animate) {
        setPrevScene(null);
        return;
      }
      const timing = { duration: 380, easing: "cubic-bezier(.2,.72,.22,1)", fill: "both" };
      const incoming = imgRef.current.animate([
        { opacity: 0, transform: "translate3d(12px,0,0) scale(1.025)" },
        { opacity: 1, transform: "none" },
      ], timing);
      // The old image stays opaque beneath the incoming layer. Fading both
      // at once would expose the backdrop midway through the transition.
      const outgoing = prevImgRef.current?.animate?.([
        { transform: "none" }, { transform: "translate3d(-10px,0,0) scale(1.012)" },
      ], timing);
      const finish = () => {
        imgRef.current?.setAttribute("data-ready", "1");
        setPrevScene(null);
      };
      incoming.onfinish = finish;
      const timer = window.setTimeout(finish, timing.duration + 120);
      return () => {
        clearTimeout(timer);
        incoming.onfinish = null;
        incoming.cancel();
        outgoing?.cancel();
      };
    }, [scene.image, prevScene, live, pane, cfg.motion]);

    useLayout(() => {
      const art = scenery.current;
      if (!live || !pane || !art) return;
      pane.querySelector(".ef-scenery[data-departing]")?.remove();
      return () => {
        if (!pane.isConnected || !art.animate || !controller.getConfig().enabled ||
            controller.getConfig().motion === "reduced" || document.body.hasAttribute("data-ef-surface-open")) return;
        // Only the two decorative images survive the native hero unmount.
        // The workspace picker, editor and focus always belong to DSH.
        const layer = art.cloneNode(true);
        layer.setAttribute("data-departing", "");
        layer.querySelector(".ef-landscape-prev")?.remove();
        for (const el of layer.querySelectorAll("[data-ef-node]")) el.removeAttribute("data-ef-node");
        pane.append(layer);
        const exit = layer.animate([{opacity: 1}, {opacity: 0}], {duration: 190, easing: "ease-out", fill: "both"});
        exit.onfinish = exit.oncancel = () => layer.remove();
      };
    }, [pane, live]);

    const switchScene = () => {
      fail(null);
      select(nextScene.id);
      try { localStorage.setItem("ef-landing-scene", nextScene.id); } catch {}
    };
    const meta = (item, old) => h("span", {
      className: "ef-place-meta", key: item.image, "data-old": old ? "" : undefined, "aria-hidden": old || undefined,
    }, h("span", { className: "ef-place-copy" },
      h("span", { className: "ef-place-en" }, item.label.includes("/") ? item.label : "TALOS-II　/　" + item.label),
      h("strong", null, item.title)),
      h("span", { className: "ef-page-no", "aria-hidden": true }, "0" + (Math.max(0, scenes.indexOf(item)) + 1),
        h("span", null, " / 0" + scenes.length)));

    if (!live) return null;
    return h(React.Fragment, null,
      pane && ReactDOM.createPortal(
        h("div", { className: "ef-scenery", ref: scenery, "data-drift": cfg.sceneMotion && cfg.motion === "extreme" ? "on" : undefined, "data-scene": scene.id, "aria-hidden": true },
          prevScene && h("img", {
            key: prevScene.image,
            ref: prevImgRef,
            className: "ef-landscape ef-landscape-prev ef-landscape-switching",
            "data-scene": prevScene.id,
            alt: "",
            src: prevScene.image,
            decoding: "async",
          }),
          h("img", {
            key: scene.image,
            ref: imgRef,
            className: prevScene ? "ef-landscape ef-landscape-switching" : "ef-landscape",
            "data-scene": scene.id,
            alt: "",
            src: scene.image,
            decoding: "async",
            onError: () => fail(scene.image),
            onLoad: (e) => e.currentTarget.setAttribute("data-ready", "1"),
          }),
          h("div", {className:"ef-foreground", "data-active":scene.id === "custom"},
            cfg.landingOverlay && (scene.id === "custom" || prevScene?.id === "custom") &&
              h("img",{key:cfg.landingOverlay,src:cfg.landingOverlay,alt:"",decoding:"async",
                onLoad:e=>e.currentTarget.setAttribute("data-ready","")})),
          h("div", {className:"ef-archive-legend"},
            h("span", null, "PRTS"), h("span", null, "ARCHIVE  /  04"),
            h("i"), h("small", null, "ENDFIELD INDUSTRIES")),
          h("img", { className: "ef-title-art", "data-ef-node": "Main/PRTSBase/Top", alt: "", src: "/endfield-theme/assets/img/login_logo01.png" })
        ), pane),
      h("span", { className: "ef-hero-emblem", ref: anchor },
        h("button", { type: "button", className: "ef-place", "data-ef-node": "Main/GameObject/Left",
          onClick: switchScene, title: "切换场景 · " + nextScene.title,
          "aria-label": "当前场景 " + scene.title + "，切换到" + nextScene.title },
          h("img", { src: "/endfield-theme/assets/img/login_cross_deco.png", alt: "" }),
          prevScene && meta(prevScene, true), meta(scene, false)),
        h("button", { type: "button", "data-ef-node": "Main/GameObject/Right", className: "ef-enter-watch",
          "data-ef-watch": "", onClick: () => controller.toggleWatchHub(true), title: "打开 Watch 菜单 · Alt + W" },
          h("img", { src: "/endfield-theme/assets/watch_sprites/icon_explore.png", alt: "" }),
          "终端菜单", h("kbd", null, "Alt + W"))));
  };
}

