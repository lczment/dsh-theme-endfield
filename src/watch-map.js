import {
  advanceTerrainMesh, createWatchTerrain, projectWatchTerrain, watchTerrainHeight, preloadWatchPlanet,
  watchOrbitView, projectWatchGlobe, WATCH_ORBIT_END,
} from "./terrain-engine.js";

// The banner and dial use identical numbering. Reserve one position for the
// current session even if it is older than the rest.
const WATCH_SITES = [[0, .08], [-.55, -.36], [.63, .25], [.44, -.48], [-.49, .51], [.02, -.76], [.03, .78]];

export function readWatchSessions(services, sidebar = document) {
  const visible = new Map();
  for (const el of sidebar.querySelectorAll('.wnFoaW_sessionRow[data-row-key^="session:"]:not(.wnFoaW_archived)')) {
    const id = el.getAttribute("data-row-key").slice(8);
    if (!id || visible.has(id)) continue;
    visible.set(id, {
      id, status:el.querySelector(".wnFoaW_pinIndicator") ? "pinned" : undefined,
      title: el.querySelector(".wnFoaW_title")?.textContent.trim() || "未命名会话",
      time: el.querySelector(".wnFoaW_time")?.textContent.trim() || "",
      active: el.matches('.wnFoaW_selected,[aria-selected="true"],[aria-current="true"]'),
    });
  }
  let list = Array.from(visible.values());
  const snapshot = services?.sessions.list.getSnapshot();
  const spaces = services?.workspaces.list.getSnapshot();
  if (snapshot?.phase === "ready" && Array.isArray(snapshot.ids) && snapshot.byId && spaces?.phase === "ready") {
    const archived = new Set(spaces.archivedSessionIds);
    const spaceName = row => {
      const entry = spaces.byId?.[row.workspaceId];
      const label = entry?.label || entry?.name || row.workspaceName;
      if (typeof label === "string" && label.trim()) return label.trim().slice(0, 32);
      return typeof row.cwd === "string" ? row.cwd.split(/[\\/]/).filter(Boolean).at(-1) : "";
    };
    const current = services.uiWorkspace.selection?.getSnapshot?.()?.sessionId || list.find(s => s.active)?.id;
    const latest = [];
    // Bounded insertion avoids sorting the entire account's history.
    let selected;
    for (const id of snapshot.ids) {
      const row = snapshot.byId[id];
      if (!row || row.blank || archived.has(id)) continue;
      if (id === current) selected = row;
      let i = latest.length;
      while (i && latest[i - 1].updatedAt < row.updatedAt) i--;
      if (i < WATCH_SITES.length) {
        latest.splice(i, 0, row);
        if (latest.length > WATCH_SITES.length) latest.pop();
      }
    }
    if (selected && !latest.includes(selected)) latest[latest.length - 1] = selected;
    list = latest.map(row => ({
      id: row.id, active: row.id === current, workspace:spaceName(row),
      status: row.status === "failed" || row.status === "error" ? "failure" :
        row.status === "running" ? "busy" : row.pinned === true ? "pinned" : visible.get(row.id)?.status,
      title: row.title?.trim() || visible.get(row.id)?.title || "未命名会话",
      time: visible.get(row.id)?.time || "",
    }));
  }
  const rows = list.slice(0, WATCH_SITES.length);
  const active = list.find(row => row.active);
  if (active && !rows.includes(active)) rows[rows.length - 1] = active;
  // Keep the same world position when another session becomes active.
  // Persist only short hashes and slot numbers, never titles or full IDs.
  let remembered = {};
  try { remembered = JSON.parse(localStorage.getItem("ef-survey-sites-v1") || "{}") || {}; } catch {}
  const keyOf = id => {
    let hash = 2166136261;
    for (const ch of String(id)) hash = Math.imul(hash ^ ch.codePointAt(0),16777619);
    return (hash >>> 0).toString(36);
  };
  const available = new Set(WATCH_SITES.keys());
  const slots = new Map();
  for (const row of rows) {
    const slot = remembered[keyOf(row.id)];
    if (available.delete(slot)) slots.set(row,slot);
  }
  const record = {};
  for (const row of [...rows].sort((a,b) => Number(!!b.active)-Number(!!a.active))) {
    // A workspace has a preferred sector. Already assigned sites take
    // priority when a new session displaces a previous member of the list.
    const sector = row.workspace ? 1 + parseInt(keyOf(row.workspace),36) % (WATCH_SITES.length-1) : -1;
    const slot = slots.get(row) ?? (available.has(sector) ? sector : available.values().next().value);
    slots.set(row, slot);
    available.delete(slot);
    record[keyOf(row.id)] = slot;
  }
  if (rows.length) try {
    const next = JSON.stringify(record);
    if (localStorage.getItem("ef-survey-sites-v1") !== next) localStorage.setItem("ef-survey-sites-v1",next);
  } catch {}
  return rows.map((row, i) => {
    const [x,z] = WATCH_SITES[slots.get(row)];
    return { ...row, x, z, number: String(i + 1).padStart(2, "0") };
  });
}

export function openWatchSession(services, id) {
  if (services) {
    const spaces = services.workspaces.list.getSnapshot();
    const sessions = services.sessions.list.getSnapshot();
    if (spaces.archivedSessionIds?.includes(id)) return;
    if (sessions.byId?.[id]) {
      services.uiWorkspace.openSession(id);
      return;
    }
    if (sessions.phase === "ready") return;
  }
  // Rows can be recycled while the closing animation is playing.
  for (const row of document.querySelectorAll(".wnFoaW_sessionRow:not(.wnFoaW_archived)")) {
    if (row.getAttribute("data-row-key") === "session:" + id) {
      row.click();
      return;
    }
  }
}

// A latitude-band renderer keeps orbit navigation available after GL loss.
// Precompute the inverse projection, including shorter parallels near each pole.
function makeChartGlobe(ctx) {
  const atlas = preloadWatchPlanet();
  const bands = [];
  const rows = 168;
  for (let j=0; j<rows; j++) {
    const y = j*2/rows-1;
    const latitude = Math.asin(y);
    bands.push({ y, u:Math.sqrt(1-(y+1/rows)**2), v:.5+latitude/Math.PI,
      height:(Math.asin(Math.min(1,y+2/rows))-latitude)/Math.PI });
  }
  return (view, s) => {
    const half = s/2, radius = half*view.r;
    ctx.setTransform(1,0,0,1,half,half);
    ctx.fillStyle = "#060c14";
    ctx.fillRect(-half,-half,s,s);
    const air = ctx.createRadialGradient(0,0,.97*radius,0,0,radius*1.075);
    air.addColorStop(0,"#a8d8ef"); air.addColorStop(.34,"#36769a"); air.addColorStop(1,"#101c3000");
    ctx.fillStyle = air;
    ctx.fillRect(-half,-half,s,s);
    ctx.save();
    ctx.beginPath(); ctx.arc(0,0,radius,0,Math.PI*2); ctx.clip();
    ctx.fillStyle = "#3a6076"; ctx.fillRect(-half,-half,s,s);
    if (atlas?.naturalWidth) {
      const w = atlas.naturalWidth, h = atlas.naturalHeight;
      const start = ((.25 - view.lon/(Math.PI*2))%1+1)%1;
      const split = Math.min(1, 2*(1-start));
      for (const band of bands) {
        const dx = radius*band.u, y = radius*band.y, dh = 2*radius/rows+1;
        if (y>half || y+dh < -half || !dx) continue;
        ctx.drawImage(atlas, start*w, band.v*h, .5*split*w, band.height*h, -dx,y,2*dx*split,dh);
        if (split < 1) ctx.drawImage(atlas,0,band.v*h,.5*(1-split)*w,band.height*h,
          dx*(2*split-1),y,2*dx*(1-split),dh);
      }
    }
    const shade = ctx.createLinearGradient(-radius*.72,-radius*.62,radius*.75,radius*.56);
    shade.addColorStop(0,"#abcff120"); shade.addColorStop(.4,"#1b4a6c22");
    shade.addColorStop(.78,"#051024e6"); shade.addColorStop(1,"#020713f5");
    ctx.fillStyle = shade; ctx.fillRect(-half,-half,s,s);
    ctx.restore();
    if (view.t > .76) {
      ctx.save();
      ctx.globalAlpha = Math.min(1,(view.t-.76)/.22);
      ctx.rotate(-.423);
      ctx.strokeStyle = "#fff3b485";
      ctx.beginPath();
      ctx.ellipse(0,0,1.23*radius,.395*radius,0,-.65,Math.PI+.65);
      ctx.stroke();
      ctx.fillStyle = "#fff375";
      ctx.beginPath(); ctx.arc(.855*radius,.284*radius,.02*radius,0,Math.PI*2); ctx.fill();
      ctx.restore();
    }
  };
}

// GPU-disabled clients use a planar survey chart. Intersect elevation bands
// with the same mesh once, then transform the cached chart as a single layer.
function makeWatchChart(canvas) {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return null;
  const atlas = document.createElement("canvas");
  const size = atlas.width = atlas.height = 1536;
  const pen = atlas.getContext("2d", { alpha: false });
  if (!pen) return null;
  const extent = 6.6, cells = 176, gap = .032;
  const contours = Array.from({ length: 16 }, () => new Path2D());
  const axis = Array.from({ length: cells+1 }, (_, i) => (i/cells-.5)*extent);
  const heights = axis.map(z => axis.map(x => watchTerrainHeight(x,z)));
  // Sorted triangle heights determine both endpoints of every crossing.
  function trace(a,b,c) {
    if (a.h > b.h) [a,b] = [b,a];
    if (b.h > c.h) [b,c] = [c,b];
    if (a.h > b.h) [a,b] = [b,a];
    for (let i = Math.ceil((a.h-.001)/gap); i*gap+.001 < c.h; i++) {
      const level = i*gap+.001;
      const u = (level-a.h)/(c.h-a.h);
      const d = level < b.h ? a : c;
      const v = (level-d.h)/(b.h-d.h);
      contours[i].moveTo(a.x+(c.x-a.x)*u, a.z+(c.z-a.z)*u);
      contours[i].lineTo(d.x+(b.x-d.x)*v, d.z+(b.z-d.z)*v);
    }
  }
  const points = heights.map((row,j) => row.map((h,i) => ({ x: i*size/cells, z: j*size/cells, h })));
  for (let j=0; j<cells; j++) {
    for (let i=0; i<cells; i++) {
      const b = points[j][i+1], c = points[j+1][i];
      trace(points[j][i], b, c);
      trace(points[j+1][i+1], b, c);
    }
  }
  pen.fillStyle = "#192931";
  pen.fillRect(0, 0, size, size);
  pen.lineCap = "round";
  contours.forEach((path,i) => {
    pen.lineWidth = i === 0 ? 2.4 : i%3 === 0 ? 1.8 : 1.15;
    pen.strokeStyle = i === 0 ? "#6bcac2" : i%3 === 0 ? "#91a5ac" : "#566e79";
    pen.stroke(path);
  });
  pen.strokeStyle = "#c1ebf026";
  pen.lineWidth = 1;
  const step = size / extent / 4;
  for (let i=-13; i<=13; i++) {
    const p = size/2 + step*i;
    pen.beginPath(); pen.moveTo(p,0); pen.lineTo(p,size);
    pen.moveTo(0,p); pen.lineTo(size,p); pen.stroke();
  }
  const globe = makeChartGlobe(ctx);
  return {
    draw(v) {
      if (v.cover > 0) globe(v, canvas.width);
      if (v.cover === 1) return;
      ctx.globalAlpha = 1-v.cover;
      const s = canvas.width, side = s * .42 * v.zoom * extent;
      ctx.setTransform(1, 0, 0, 1, s/2, s/2);
      ctx.scale(1, Math.sin(v.tilt));
      ctx.rotate(v.yaw);
      ctx.drawImage(atlas, -side*(.5+v.focusX/extent), -side*(.5+v.focusZ/extent), side, side);
      ctx.globalAlpha = 1;
    },
    project: (x,z,v) => projectWatchTerrain(x,z,{ ...v, rise: 0, bend:0 }),
    dispose() { atlas.width = 0; },
  };
}

let parkedTerrain = null;
let prepareId = null;
let preparingTerrain = null;
function beginTerrain() {
  if (preparingTerrain) return preparingTerrain;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 16;
  canvas.setAttribute("aria-hidden", "true");
  const controller = new AbortController();
  const job = { canvas, controller };
  preparingTerrain = job;
  job.ready = createWatchTerrain(canvas, controller.signal).catch(() => null);
  return job;
}
// Compile once when the browser has idle time. Reuse the same bounded,
// disposable surface as a recently closed Watch. No drawing loop runs here.
export function prepareWatchTerrain() {
  if (typeof window === "undefined" || !window.requestIdleCallback || prepareId !== null ||
      parkedTerrain || navigator.connection?.saveData) return;
  const prepare = () => {
    prepareId = null;
    if (parkedTerrain || document.hidden || !document.body?.hasAttribute("data-ef-enabled") ||
        document.querySelector(".ef-map-field") || document.body.dataset.efMotion === "reduced") return;
    if (!advanceTerrainMesh(4)) {
      prepareId = window.requestIdleCallback(prepare, { timeout:100 });
      return;
    }
    const job = beginTerrain();
    job.ready.then(engine => {
      if (preparingTerrain !== job) return;
      preparingTerrain = null;
      if (!engine) return;
      engine.draw(watchOrbitView(watchHomeView));
      parkedTerrain = { canvas:job.canvas, engine, timer:null };
    });
  };
  prepareId = window.requestIdleCallback(prepare, { timeout:350 });
}
export function releaseWatchTerrain() {
  if (prepareId !== null) window.cancelIdleCallback?.(prepareId);
  prepareId = null;
  if (preparingTerrain) {
    preparingTerrain.controller.abort();
    preparingTerrain.ready.then(engine => engine?.dispose());
    preparingTerrain = null;
  }
  if (!parkedTerrain) return;
  clearTimeout(parkedTerrain.timer);
  parkedTerrain.engine.dispose();
  parkedTerrain = null;
}

const watchHomeView = { yaw: -.12, tilt: .88, distance: 0, longitude: 0, latitude: 0, rise: 1, scan: 1, focusX: 0, focusZ: 0 };
const watchClamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

// Map motion updates one canvas and a handful of projected DOM buttons.
// No React updates during camera movement, and no animation loop at rest.
function mountWatchCamera(root, sites, reduced, apiRef) {
  const field = root.querySelector(".ef-map-field");
  // Draw extra terrain beyond the dial, keeping its projection and hit area fixed.
  const extentScale = 1.26;
  field.style.setProperty("--ef-map-extent", (100*extentScale) + "%");
  const pins = Array.from(field.querySelectorAll(".ef-map-pin"));
  const rows = root.closest(".ef-wpc-overlay")?.querySelectorAll(".ef-ugui-session-btn") || [];
  const caption = root.querySelector(".ef-map-caption");
  const markers = root.querySelector(".ef-map-sites");
  let bearing, magnification;
  const compass = root.querySelector(".ef-compass");
  const scaleLabel = root.querySelector(".ef-scale");
  const locator = root.querySelector(".ef-orbit-anchor");
  const horizon = root.querySelector(".ef-map-horizon");
  const hint = root.querySelector(".ef-map-help");
  const defaultHint = hint.textContent;
  const hintFor = (site,mode) => {
    if (mode === "orbit") return "拖动星球　/　滚轮拉近返回地表";
    if (!site) return defaultHint;
    const pos = n => (n < 0 ? "−" : "+") + Math.abs(n).toFixed(2);
    return (site.workspace || "TASK " + site.number) + "　 /　 X " + pos(site.x) + "　 Z " + pos(site.z);
  };
  const current = sites.find(site => site.active) || { x:0, z:0 };
  const readouts = new Map();
  function changeLabel(label, text) {
    const old = readouts.get(label);
    if (old?.target === text || (!old && label.textContent === text)) return;
    const alpha = old ? Number(getComputedStyle(label).opacity) : 1;
    old?.effect.cancel();
    if (reduced || !label.animate || suspended) {
      label.textContent = text;
      readouts.delete(label);
      return;
    }
    const run = { target: text, effect: null };
    readouts.set(label, run);
    const reveal = () => {
      if (dead || readouts.get(label) !== run) return;
      run.effect?.cancel();
      label.textContent = text;
      run.effect = label.animate([{opacity:0, translate:"0 4px"}, {opacity:1, translate:"none"}],
        {duration:130, easing:"ease-out"});
      run.effect.onfinish = () => { if (readouts.get(label) === run) readouts.delete(label); };
    };
    if (alpha < .05) reveal();
    else {
      run.effect = label.animate([{ opacity:alpha }, { opacity:0 }], { duration:66*alpha, fill:"both" });
      run.effect.onfinish = reveal;
    }
  }
  function stopReadouts() {
    for (const [label, run] of readouts) {
      run.effect.cancel();
      label.textContent = run.target;
    }
    readouts.clear();
  }
  let velocity = 0, returnAt = -Infinity, leftSurface = false;
  let slowFrames = 0, held = null;
  // The transparent rotating rings are much larger than the map itself.
  // Only under load, hold the looping decorations while the camera moves.
  function balanceFrame(dt, navigating) {
    if (held && !navigating) {
      for (const a of held) if (a.playState === "paused") a.play();
      held = null;
    }
    if (!navigating) slowFrames = 0;
    else if (!held) {
      slowFrames = Math.max(0, slowFrames + (dt > 32 ? 2 : dt > 18 ? 1 : -1));
      if (slowFrames >= 2) {
        const stage = root.closest(".ef-ugui-canvas");
        held = (stage?.getAnimations?.({subtree:true}) || []).filter(a =>
          a.playState === "running" && a.effect?.getTiming().iterations === Infinity &&
          a.effect.target?.hasAttribute("data-ef-node"));
        for (const a of held) a.pause();
      }
    }
  }
  const initial = caption.textContent;
  const view = { ...watchHomeView, orbitX: current.x, orbitZ: current.z };
  const goal = { ...view };
  let canvas, engine, span, frame = 0, drag, flight, preview = null;
  let intro = 0, introStart = 0, introTimer = 0, last = 0, dead = false, suspended = false;
  let camera = watchOrbitView(view);
  const planet = preloadWatchPlanet();
  const schedule = () => {
    if (!dead && !suspended && !frame && !document.hidden) frame = requestAnimationFrame(update);
  };
  let resizeTimer = 0;
  // Keep the current texture while dragging the window. Reallocate its pixel
  // buffer once at rest, immediately before drawing the replacement frame.
  let nextSize = 0;
  const resize = () => {
    if (dead || suspended) return;
    const viewport = root.closest(".ef-ugui-viewport");
    const scale = viewport ? Math.min(viewport.clientWidth / 1920, viewport.clientHeight / 1080) : 1;
    if (scale <= 0 || !field.clientWidth) return;
    span = field.clientWidth;
    // Contours use fwidth and orbit paths use texel size. Keep the same
    // pixel grid through motion and rest, including under frame pressure.
    const size = watchClamp(Math.round(span * extentScale * scale * (window.devicePixelRatio || 1)), 336, 960);
    nextSize = size;
    schedule();
  };
  function resizeSoon() {
    clearTimeout(resizeTimer);
    if (!dead && !suspended) resizeTimer = setTimeout(resize, 105);
  }
  let pendingTerrain;
  async function install(planar) {
    canvas?.removeEventListener("webglcontextlost", lost);
    engine?.dispose();
    canvas?.remove();
    if (!planar && parkedTerrain) {
      clearTimeout(parkedTerrain.timer);
      ({ canvas, engine } = parkedTerrain);
      parkedTerrain = null;
      if (engine.lost()) return install(true);
    } else if (!planar) {
      // Transfer ownership of the in-flight build; never create two contexts.
      const job = pendingTerrain = beginTerrain();
      preparingTerrain = null;
      canvas = job.canvas;
      const ready = await job.ready;
      pendingTerrain = null;
      if (dead) { ready?.dispose(); return; }
      engine = ready;
      if (engine?.lost()) return install(true);
    } else {
      canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      engine = makeWatchChart(canvas);
    }
    if (!engine && !planar) return install(true);
    if (!planar) canvas.addEventListener("webglcontextlost", lost);
    field.prepend(canvas);
    root.dataset.renderer = !engine ? "static" : planar ? "chart" : "webgl2";
    resize();
  }
  function lost() {
    if (!dead) install(true);
  }
  function update(now) {
    frame = 0;
    if (dead || suspended || document.hidden || !span || !canvas || pendingTerrain) return;
    if (nextSize && canvas.width !== nextSize) canvas.width = canvas.height = nextSize;
    const dt = last ? watchClamp(now-last,1,76) : 16;
    last = now;
    let moving = false;
    if (flight) {
      const t = watchClamp((now - flight.start) / 300, 0, 1);
      const ease = t*t*(3-2*t);
      for (const k of ["focusX","focusZ","distance","tilt","rise","scan"]) {
        view[k] = flight.from[k] + (goal[k]-flight.from[k]) * ease;
      }
      moving = t < 1;
    } else {
      if (intro) {
        if (intro < 0) {
          // Start the DOM and GPU effects together on the first paintable frame.
          root.dataset.deploy = "running";
          introStart = now;
          intro = 1;
        } else intro += Math.min(dt, 65);
        // Cap the total time too, so slow devices never accumulate a backlog.
        const t = watchClamp(Math.max((intro-1)/790, (now-introStart)/1100), 0, 1);
        const lift = watchClamp((t-.06)/.82, 0, 1);
        view.rise = lift*lift*(3-2*lift);
        view.scan = t;
        if (t === 1) intro = 0;
        else moving = true;
      }
      // Exact solution of a critically damped spring. Retarget the running
      // camera on wheel input without restarting a CSS/WAAPI timeline.
      const diffD = view.distance - goal.distance;
      if (reduced || (Math.abs(diffD)<.15 && Math.abs(velocity)<.003)) {
        view.distance = goal.distance;
        velocity = 0;
      } else {
        const omega = .018;
        const decay = Math.exp(-omega*dt);
        const k = velocity + omega*diffD;
        view.distance = goal.distance + (diffD + k*dt)*decay;
        velocity = (velocity - k*omega*dt)*decay;
        moving = true;
      }
      const blend = reduced ? 1 : 1 - Math.exp(-dt / (drag ? 28 : 74));
      for (const k of ["yaw","tilt","longitude","latitude","focusX","focusZ","orbitX","orbitZ"]) {
        const diff = goal[k] - view[k];
        if (Math.abs(diff) < .0008 || reduced) view[k] = goal[k];
        else { view[k] += diff * blend; moving = true; }
      }
    }
    // Project the terrain and pins through the same settling camera.
    // Only the cinematic offset decays, leaving any user input intact.
    const settle = (1-view.scan)**3;
    camera = watchOrbitView(settle ? {
      ...view, yaw:view.yaw-.38*settle, tilt:view.tilt+.47*settle,
      distance:view.distance+95*settle,
    } : view);
    const planar = root.dataset.renderer === "chart";
    if (planar) { camera.lat = 0; camera.yaw *= 1-camera.cover; }
    balanceFrame(dt, moving && !flight);
    engine?.draw({ ...camera, zoom:camera.zoom/extentScale, r:camera.r/extentScale });
    const mode = camera.t >= .98 ? "orbit" : camera.t > .001 ? "transit" : "surface";
    if (compass && bearing !== camera.yaw) {
      bearing = camera.yaw;
      compass.style.transform = "rotate(" + (-bearing) + "rad)";
    }
    if (scaleLabel) {
      const scale = mode === "orbit" ? "ORBIT" : "× " + camera.zoom.toFixed(2);
      if (magnification !== scale) scaleLabel.textContent = magnification = scale;
    }
    if (root.dataset.view !== mode) {
      root.dataset.view = mode;
      changeLabel(hint, hintFor(preview,mode));
    }
    markers.style.opacity = String(camera.signals);
    markers.style.visibility = camera.signals > .02 ? "visible" : "hidden";
    horizon.style.opacity = String(1-camera.cover);
    if (camera.cover > 0) {
      let [u,v,facing] = projectWatchGlobe(view.orbitX,view.orbitZ,camera);
      if (planar && facing>0) {
        // The fallback maps each parallel linearly across its visible chord.
        const halfChord = Math.sqrt(Math.max(0,(camera.r*.5)**2-(v-.5)**2));
        u = .5 + halfChord * Math.atan2((u-.5)*2/camera.r,facing)*2/Math.PI;
      }
      const alpha = (1-camera.signals)*watchClamp((facing-.03)*9,0,1);
      locator.style.opacity = String(alpha);
      locator.style.transform = "translate3d(" + u*span + "px," + v*span + "px,0)";
    } else locator.style.opacity = "0";
    const project = engine?.project || projectWatchTerrain;
    if (camera.signals <= .02) {
      if (!markers.inert) {
        markers.inert = true;
        for (const pin of pins) pin.style.visibility = "hidden";
      }
    } else {
      if (markers.inert) markers.inert = false;
      for (let i = 0; i < sites.length; i++) {
        const site = sites[i];
        const [x,y] = project(site.x, site.z, camera);
        const pin = pins[i];
        // A zoomed-out-of-view site remains reachable from the banner.
        const fade = watchClamp((.458 - Math.hypot(x-.5,y-.5)) / .052, 0, 1);
        pin.style.opacity = String(fade * fade * (3 - 2 * fade));
        pin.style.visibility = fade > 0 ? "visible" : "hidden";
        pin.style.transform = "translate3d(" + (x*span).toFixed(2) + "px," + (y*span).toFixed(2) + "px,0)";
        // Flip toward the centre near the upper rim. Hysteresis prevents
        // repeated flips while a marker crosses the boundary during a drag.
        const edge = Math.hypot(Math.abs(x-.5)+.04, y-.61);
        pin.toggleAttribute("data-below", y < .5 && edge > (pin.hasAttribute("data-below") ? .45 : .49));
      }
    }
    if (moving) schedule();
    else last = 0;
  }
  const highlight = (site, fromBanner = false) => {
    if (flight || drag || preview === site) return;
    preview = site;
    changeLabel(caption, site ? site.title : initial);
    changeLabel(hint, hintFor(site,root.dataset.view));
    goal.orbitX = (site || current).x;
    goal.orbitZ = (site || current).z;
    for (let i = 0; i < sites.length; i++) {
      const match = site === sites[i];
      pins[i].toggleAttribute("data-preview", match);
      const row = rows[i];
      row?.toggleAttribute("data-preview", match);
      if (match && row && !fromBanner) {
        const list = row.parentElement;
        const top = row.offsetTop, bottom = top + row.offsetHeight;
        const next = top < list.scrollTop ? top : bottom > list.scrollTop + list.clientHeight
          ? bottom - list.clientHeight : null;
        if (next !== null) list.scrollTo({top:next, behavior:reduced ? "instant" : "smooth"});
      }
    }
    if (fromBanner || !site) {
      goal.focusX = site ? site.x * .52 : 0;
      goal.focusZ = site ? site.z * .52 : 0;
      schedule();
    }
  };
  function reset() {
    if (flight) return;
    highlight(null);
    returnAt = -Infinity;
    leftSurface = false;
    Object.assign(goal, watchHomeView);
    view.yaw = Math.atan2(Math.sin(view.yaw), Math.cos(view.yaw));
    schedule();
  }
  function wheel(e) {
    if (e.ctrlKey || e.metaKey || flight) return;
    e.preventDefault();
    e.stopPropagation();
    const delta = e.deltaY * (e.deltaMode === 1 ? 15 : e.deltaMode ? 240 : 1);
    if (!delta) return;
    const now = performance.now();
    // A fast inward fling lands on the original survey scale. A new
    // gesture can immediately zoom further into the terrain.
    if (delta<0 && goal.distance === 0 && now-returnAt < 145) {
      returnAt = now;
      return;
    }
    if (delta>0) returnAt = -Infinity;
    const target = watchClamp(goal.distance+delta, -292, WATCH_ORBIT_END);
    if (target > 100) leftSurface = true;
    if (target <= 0 && goal.distance > 0 && leftSurface) {
      leftSurface = false;
      goal.distance = 0;
      returnAt = now;
    } else goal.distance = target;
    if (delta < 0 && camera.t >= .98 && !drag) {
      const turns = Math.round(view.longitude/(Math.PI*2))*Math.PI*2;
      view.longitude -= turns;
      goal.longitude -= turns;
    }
    if (velocity*delta < 0) velocity *= .32;
    schedule();
  }
  function start(e) {
    if (flight || !e.isPrimary || e.button !== 0 || e.target.closest("button")) return;
    highlight(null);
    drag = { x:e.clientX, y:e.clientY, yaw:view.yaw, tilt:view.tilt, id:e.pointerId,
      planet:camera.t > .64, longitude:view.longitude, latitude:view.latitude,
      size: Math.max(1, field.getBoundingClientRect().width) };
    field.setPointerCapture(e.pointerId);
    field.setAttribute("data-drag", "");
  }
  function move(e) {
    if (flight || !drag || e.pointerId !== drag.id) return;
    const dx = (e.clientX-drag.x)/drag.size, dy = (e.clientY-drag.y)/drag.size;
    if (drag.planet) {
      goal.longitude = drag.longitude + dx*3.6;
      goal.latitude = watchClamp(drag.latitude + dy*3.2,-1.5,1.5);
    } else {
      goal.yaw = drag.yaw + dx*4.5;
      goal.tilt = watchClamp(drag.tilt + dy*2.2,.58,1.37);
    }
    schedule();
  }
  function end() {
    drag = null;
    field.removeAttribute("data-drag");
  }
  function visible() {
    if (!document.hidden) schedule();
    else { cancelAnimationFrame(frame); frame = 0; }
  }
  // The native opening clip hides the map for 550 ms. On a cold launch
  // let the shell paint first and finish the mesh in short frame slices.
  let setupFrame = 0;
  function setup() {
    setupFrame = 0;
    if (dead || suspended) return;
    if (!parkedTerrain && !preparingTerrain && !reduced && !advanceTerrainMesh(4)) {
      setupFrame = requestAnimationFrame(setup);
      return;
    }
    install(false);
  }
  if (parkedTerrain || preparingTerrain || reduced) setup();
  else setupFrame = requestAnimationFrame(() => { setupFrame = requestAnimationFrame(setup); });
  if (!planet?.complete) planet?.addEventListener("load", schedule, { once:true });
  function deploy() {
    if (reduced || dead) return;
    clearTimeout(introTimer);
    intro = 0;
    root.removeAttribute("data-flying");
    root.dataset.deploy = "waiting";
    // watch_in01 keeps Map inactive for its first 550ms, then pulses it
    // twice. Do not consume the survey animation under the hidden parent.
    introTimer = setTimeout(() => {
      if (dead || flight) return;
      introTimer = 0;
      view.rise = view.scan = 0;
      intro = -1;
      schedule();
    }, 550);
  }
  field.addEventListener("wheel", wheel, { passive:false });
  field.addEventListener("pointerdown", start);
  field.addEventListener("pointermove", move);
  field.addEventListener("lostpointercapture", end);
  document.addEventListener("visibilitychange", visible);
  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(resizeSoon) : null;
  if (!observer) window.addEventListener("resize", resizeSoon);
  observer?.observe(root.closest(".ef-ugui-viewport") || root);
  apiRef.current = {
    highlight, reset, deploy,
    setReduced(value) {
      if (value === reduced) return;
      reduced = value;
      if (value) {
        stopReadouts();
        clearTimeout(introTimer);
        introTimer = intro = 0;
        view.rise = view.scan = 1;
        root.removeAttribute("data-deploy");
      }
      schedule();
    },
    suspend(value) {
      if (value === suspended) return;
      suspended = value;
      if (value) {
        clearTimeout(resizeTimer);
        cancelAnimationFrame(frame);
        frame = last = 0;
        end();
        stopReadouts();
        if (introTimer) {
          clearTimeout(introTimer);
          introTimer = 0;
          intro = -1;
        }
      } else {
        if (!canvas && !setupFrame) setup();
        if (intro < 0) view.rise = view.scan = 0;
        resize();
        schedule();
      }
    },
    flyTo(site) {
      if (flight || reduced) return;
      clearTimeout(introTimer);
      root.removeAttribute("data-deploy");
      end();
      highlight(site);
      root.setAttribute("data-flying", "");
      flight = { start: performance.now(), from: { ...view } };
      Object.assign(goal, { focusX:site.x, focusZ:site.z, distance:-464, tilt:1.24, rise:1, scan:1 });
      schedule();
    },
  };
  return () => {
    dead = true;
    stopReadouts();
    clearTimeout(resizeTimer);
    clearTimeout(introTimer);
    root.removeAttribute("data-deploy");
    balanceFrame(0,false);
    planet?.removeEventListener("load", schedule);
    hint.textContent = defaultHint;
    apiRef.current = null;
    root.removeAttribute("data-flying");
    caption.textContent = initial;
    for (const node of [...rows, ...pins]) node.removeAttribute("data-preview");
    cancelAnimationFrame(frame);
    observer?.disconnect();
    field.removeEventListener("wheel", wheel);
    field.removeEventListener("pointerdown", start);
    field.removeEventListener("pointermove", move);
    field.removeEventListener("lostpointercapture", end);
    if (!observer) window.removeEventListener("resize", resizeSoon);
    document.removeEventListener("visibilitychange", visible);
    cancelAnimationFrame(setupFrame);
    pendingTerrain?.controller.abort();
    canvas?.removeEventListener("webglcontextlost", lost);
    canvas?.remove();
    // Retain a single idle surface briefly for Watch → settings → Watch.
    // All event handlers and frame callbacks have already been detached.
    if (engine?.lost && !engine.lost() && document.body?.hasAttribute("data-ef-enabled")) {
      releaseWatchTerrain();
      parkedTerrain = { canvas, engine, timer: setTimeout(releaseWatchTerrain, 20000) };
    } else engine?.dispose();
  };
}

export function makeWatchMap(React, LiveClock) {
  const h = React.createElement;
  const useLayout = React.useLayoutEffect || React.useEffect;
  const Survey = React.memo(function Survey() {
    return h("div",{className:"ef-survey","aria-hidden":true},
      h("svg",{viewBox:"0 0 518 518",fill:"none"},
        h("g",{className:"ef-ground-grid",stroke:"#e4f2f5",strokeOpacity:.23,strokeWidth:1},
          ...[-2,-1,0,1,2].map(k => {
            const d=k*72, r=Math.sqrt(225*225-d*d);
            return h("path",{ key:k,strokeDasharray:"2 8",d:"M"+(259+d)+" "+(259-r)+"v"+(2*r)+" M"+(259-r)+" "+(259+d)+"h"+(2*r)});
          })),
        h("g",{className:"ef-compass",style:{transformOrigin:"259px 259px"}},
          ...Array.from({length:48},(_,i) => h("path",{key:i,transform:"rotate("+(i*7.5)+" 259 259)",stroke:i===0?"#ffec1f":"#ffffff86",d:i%4?"M259 27v4":"M259 27v10"})),
          h("path",{fill:"#ffec1f",d:"M259 34l-7 15 7-4 7 4Z"})),
        h("g",{className:"ef-orbit-lines",transform:"rotate(-24 259 259)"},
          h("ellipse",{cx:259,cy:259,rx:257,ry:221,stroke:"#fff9",strokeDasharray:"4 6"}),
          h("path",{d:"M516 251l8 8-8 8-8-8Z",fill:"#ffec1f"}))),
      h("span",{className:"ef-scale"}));
  });
  return React.memo(function WatchMap({ sessions, api, navigate, reduced, busy, title, create }) {
    const root = React.useRef(null);
    const selected = sessions.find(s => s.active);
    const waiting = !!selected && !!document.querySelector("[data-approval-key]");
    useLayout(() => mountWatchCamera(root.current, sessions, reduced, api), [sessions, api]);
    useLayout(() => api.current?.setReduced(reduced), [api, reduced]);
    return h("section", { ref: root, className: "ef-ugui-center-map", "aria-label": "塔卫二会话地图" },
      h("div", {
        className: "ef-map-field", role: "group", "aria-label": "拖动旋转，滚轮拉远至轨道，拉近返回地表，双击复位",
        onDoubleClick: e => { if (!e.target.closest("button")) api.current?.reset(); },
      },
        h("div", { className: "ef-map-horizon", "aria-hidden": true }),
        h(Survey),
        h("span", { className:"ef-orbit-anchor", "aria-hidden":true }),
        h("div", { className:"ef-map-sites" }, ...sessions.map(site => h("button", {
          key: site.id, type: "button", className: "ef-map-pin",
          "data-status": site.active && waiting ? "waiting" :
            site.active && busy ? "busy" : site.status,
          "aria-label": "进入会话 · " + site.title, "aria-current": site.active ? "true" : undefined,
          onPointerEnter: () => api.current?.highlight(site),
          onPointerLeave: () => api.current?.highlight(null),
          onFocus: () => api.current?.highlight(site),
          onBlur: () => api.current?.highlight(null),
          onClick: e => { e.stopPropagation(); navigate(site); },
        },
          h("span", { className: "ef-map-mast" }, h("span", null, site.number)),
          h("span", { className: "ef-map-base" }))),
        !sessions.length && h("button", {
          type: "button", className: "ef-map-empty",
          onClick: e => { e.stopPropagation(); create(); },
        }, "＋ 新会话"))),
      h("div", { className: "ef-map-heading" },
        h("span", null, busy ? "任务执行中" : "塔卫二"), h(LiveClock)),
      h("div", { className: "ef-map-readout" },
        h("div", { className: "ef-map-caption" }, selected?.title || (sessions.length ? title : "暂无近期会话")),
        h("div", { className: "ef-map-help" }, "拖动旋转　/　滚轮拉远至轨道　/　双击复位")),
    );
  });
}

