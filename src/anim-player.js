// Real Unity AnimationClip Cubic Hermite + Quaternion + GPU-Composited WAAPI Player
// Evaluates decoded keyframe tracks from /endfield-theme/assets/anims/endfield-clips.json

export function evalHermiteTrack(keyframes, constantValue, t) {
  if (!keyframes || keyframes.length === 0) {
    return typeof constantValue === "number" ? constantValue : null;
  }
  if (keyframes.length === 1 || t <= keyframes[0].t) {
    return keyframes[0].v;
  }
  const last = keyframes[keyframes.length - 1];
  if (t >= last.t) {
    return last.v;
  }
  // Dense quaternion keys are sampled many times during compilation.
  let lo = 0, hi = keyframes.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >>> 1;
    if (keyframes[mid].t < t) lo = mid;
    else hi = mid;
  }
  const a = keyframes[lo], b = keyframes[hi];
  const dt = b.t - a.t;
  if (dt <= 1e-6) return b.v;
  const u = (t - a.t) / dt;
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * a.v +
    (u3 - 2 * u2 + u) * dt * (a.outSlope ?? 0) +
    (-2 * u3 + 3 * u2) * b.v +
    (u3 - u2) * dt * (b.inSlope ?? 0);
}

export function quatToDegZ(x, y, z, w) {
  const len = Math.hypot(x, y, z, w);
  if (len < 1e-8) return 0;
  const nx = x / len;
  const ny = y / len;
  const nz = z / len;
  const nw = w / len;
  return (Math.atan2(2 * (nw * nz + nx * ny), 1 - 2 * (ny * ny + nz * nz)) * 180) / Math.PI;
}

export function unwrapAngleSequence(angles) {
  if (!angles || angles.length === 0) return [];
  const out = [angles[0]];
  for (let i = 1; i < angles.length; i++) {
    let d = angles[i] - angles[i - 1];
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    out.push(out[i - 1] + d);
  }
  return out;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function getBaselineValue(tr, baselineMode) {
  const kfs = tr.keyframes;
  if (!kfs || kfs.length === 0) {
    return typeof tr.constantValue === "number" ? tr.constantValue : 0;
  }
  const idx = baselineMode === "start" ? 0 : kfs.length - 1;
  return kfs[idx].v;
}

function buildSampleTimes(tracks, dur) {
  const timesSet = new Set([0, dur]);
  for (const tr of tracks) {
    for (const k of tr.keyframes || []) {
      if (k.t >= 0 && k.t <= dur) timesSet.add(k.t);
    }
  }
  // Preserve source timestamps exactly, even when a generated sample is nearby.
  const times = Array.from(timesSet).sort((a, b) => a - b);
  if (tracks.length === 1 && tracks[0].property === "m_IsActive") return times;
  const step = dur <= 2 ? 0.032 : 0.14;
  const sampled = [0];
  for (let i = 1; i < times.length; i++) {
    const a = times[i - 1], b = times[i];
    const count = Math.ceil((b - a) / step);
    for (let n = 1; n < count; n++) sampled.push(a + (b - a) * n / count);
    sampled.push(b);
  }
  return sampled;
}

export function compileClipKeyframes(clip, opts = {}) {
  if (!clip || !clip.tracks || clip.tracks.length === 0) return new Map();
  const dur = Math.max(0.016, clip.duration || 0.35);
  const baseline = opts.baseline || (clip.loopTime ? "start" : "end");

  const tracksByPath = new Map();
  for (const tr of clip.tracks) {
    const p = tr.path || "<root>";
    if (!tracksByPath.has(p)) tracksByPath.set(p, []);
    tracksByPath.get(p).push(tr);
  }

  const compiled = new Map();
  for (const [path, tracks] of tracksByPath.entries()) {
    const propMap = new Map();
    for (const tr of tracks) {
      propMap.set(tr.property, tr);
    }

    const posXTr = propMap.get("m_AnchoredPosition.x") || propMap.get("m_LocalPosition.x");
    const posYTr = propMap.get("m_AnchoredPosition.y") || propMap.get("m_LocalPosition.y");
    const posZTr = propMap.get("m_LocalPosition.z");
    const baseX = posXTr ? getBaselineValue(posXTr, baseline) : 0;
    const baseY = posYTr ? getBaselineValue(posYTr, baseline) : 0;
    const baseZ = posZTr ? getBaselineValue(posZTr, baseline) : 0;

    const hasQuat =
      propMap.has("m_LocalRotation.z") && propMap.has("m_LocalRotation.w");
    const hasEulerZ = propMap.has("localEulerAnglesRaw.z");

    // WatchNode is a world-space hinge. Its quaternion is around X, while the
    // UGUI rings use Z (some include a static Y flip encoded in their baseline).
    const hinge = hasQuat && path === "Content/WatchNode";
    const imageAlpha = propMap.has("m_Color.a");
    const relativeShift = path === "<root>" && !hasQuat && !hasEulerZ && !posZTr &&
      !propMap.has("m_LocalScale.x") && !propMap.has("m_LocalScale.y") && !!(posXTr || posYTr);
    const times = buildSampleTimes(tracks, dur);
    const rawRotAngles = hasQuat ? [] : null;
    const frames = [];
    let activeIndex = 0;

    for (const t of times) {
      const s = {};
      for (const tr of tracks) {
        // Unity's GameObject active flag changes discretely at the keyed instant.
        if (tr.property === "m_IsActive" && tr.keyframes?.length) {
          while (tr.keyframes[activeIndex + 1]?.t <= t) activeIndex++;
          s[tr.property] = tr.keyframes[activeIndex].v;
          continue;
        }
        const val = evalHermiteTrack(tr.keyframes, tr.constantValue, t);
        if (val !== null && Number.isFinite(val)) {
          s[tr.property] = val;
        }
      }

      const tx = s["m_AnchoredPosition.x"] ?? s["m_LocalPosition.x"];
      const ty = s["m_AnchoredPosition.y"] ?? s["m_LocalPosition.y"];
      const tz = s["m_LocalPosition.z"];
      const dx = typeof tx === "number" ? tx - baseX : null;
      const dy = typeof ty === "number" ? -(ty - baseY) : null;
      let dz = typeof tz === "number" ? clamp(-(tz - baseZ), -380, 260) : null;

      let sx = s["m_LocalScale.x"] ?? s["_scale.x"] ?? null;
      let sy = s["m_LocalScale.y"] ?? s["_scale.y"] ?? null;
      let perspScale = null;
      // Avoid nested perspective() inside overflow-y:auto scrollers for small Z offsets;
      // keep perspScale separate so buildTransformString multiplies by data-ef-base-sx/sy!
      if (!hinge && typeof dz === "number" && Math.abs(dz) <= 80) {
        perspScale = 1400 / Math.max(200, 1400 - dz);
        dz = null;
      }
      const texStY = s["material._MainTex_ST.y"];
      const revealScaleY = typeof texStY === "number" ? 1 / Math.max(0.25, texStY) : null;

      let rotZ = null, rotX = null;
      if (hasQuat) {
        const deg = quatToDegZ(
          s["m_LocalRotation.x"] ?? 0,
          s["m_LocalRotation.y"] ?? 0,
          s["m_LocalRotation.z"] ?? 0,
          s["m_LocalRotation.w"] ?? 1,
        );
        rawRotAngles.push(deg);
        if (hinge) {
          rotX = Math.atan2(s["m_LocalRotation.x"] ?? 0, s["m_LocalRotation.w"] ?? 1) * 360 / Math.PI;
        }
      } else if (hasEulerZ && typeof s["localEulerAnglesRaw.z"] === "number") {
        rotZ = s["localEulerAnglesRaw.z"];
      }

      const active = s["m_IsActive"];
      let opacity =
        s["m_Color.a"] ??
        s["m_fontColor.a"] ??
        s["m_Alpha"] ??
        s["material._Alpha"] ??
        s["_alpha"] ??
        null;
      if (typeof active === "number") {
        if (active < 0.5) opacity = 0;
        else if (opacity === null) opacity = 1;
      }

      frames.push({
        offset: clamp(t / dur, 0, 1),
        dx,
        dy,
        dz,
        sx,
        sy,
        perspScale,
        revealScaleY,
        rotZ,
        rotX,
        imageAlpha,
        relativeShift,
        opacity: typeof opacity === "number" ? clamp(opacity, 0, 1) : null,
        visibility: typeof active === "number" ? (active >= 0.5 ? "visible" : "hidden") : null,
      });
    }

    if (hasQuat && rawRotAngles && rawRotAngles.length > 0) {
      const unwrapped = unwrapAngleSequence(rawRotAngles);
      for (let i = 0; i < frames.length; i++) {
        frames[i].rotZ = unwrapped[i];
      }
    }

    compiled.set(path, frames);
  }

  return compiled;
}

function buildTransformString(frame, baseSx, baseSy, baseRot) {
  const parts = [];
  const hasDx = typeof frame.dx === "number";
  const hasDy = typeof frame.dy === "number";
  const hasDz = typeof frame.dz === "number";

  if (hasDz || frame.rotX != null) {
    parts.push("perspective(1400px)");
  }
  if (hasDx || hasDy || hasDz) {
    const x = (frame.dx ?? 0).toFixed(2);
    const y = (frame.dy ?? 0).toFixed(2);
    const z = (frame.dz ?? 0).toFixed(2);
    parts.push(`translate3d(${x}px, ${y}px, ${z}px)`);
  }

  if (frame.rotX != null) parts.push("rotateX(" + frame.rotX.toFixed(4) + "deg)");

  const pScale = typeof frame.perspScale === "number" ? frame.perspScale : 1;
  const rScaleY = typeof frame.revealScaleY === "number" ? frame.revealScaleY : 1;
  const sx = (typeof frame.sx === "number" ? frame.sx : baseSx) * pScale;
  const sy = (typeof frame.sy === "number" ? frame.sy : baseSy) * pScale * rScaleY;
  if (Math.abs(sx - 1) > 0.0005 || Math.abs(sy - 1) > 0.0005 || typeof frame.sx === "number" || typeof frame.sy === "number" || typeof frame.perspScale === "number" || typeof frame.revealScaleY === "number") {
    parts.push(`scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`);
  }

  const rotZ = typeof frame.rotZ === "number" ? frame.rotZ : baseRot;
  if (Math.abs(rotZ) > 0.005 || typeof frame.rotZ === "number") {
    parts.push(`rotate(${(-rotZ).toFixed(2)}deg)`);
  }

  return parts.join(" ");
}

function readElementBaseTransform(el) {
  if (!el || typeof el.getAttribute !== "function") {
    return { baseSx: 1, baseSy: 1, baseRot: 0 };
  }
  const sxAttr = el.getAttribute("data-ef-base-sx");
  const syAttr = el.getAttribute("data-ef-base-sy");
  const rotAttr = el.getAttribute("data-ef-base-rot");
  const baseSx = sxAttr !== null ? Number(sxAttr) : 1;
  const baseSy = syAttr !== null ? Number(syAttr) : 1;
  const baseRot = rotAttr !== null ? Number(rotAttr) : 0;
  return {
    baseSx: Number.isFinite(baseSx) ? baseSx : 1,
    baseSy: Number.isFinite(baseSy) ? baseSy : 1,
    baseRot: Number.isFinite(baseRot) ? baseRot : 0,
  };
}

function queryTargets(rootEl, path) {
  if (path === "<root>") return [rootEl];
  if (typeof rootEl.querySelectorAll !== "function") return [];
  const esc =
    typeof CSS !== "undefined" && typeof CSS.escape === "function"
      ? CSS.escape(path)
      : path.replace(/[^a-zA-Z0-9_-]/g, "\\$&");
  return Array.from(rootEl.querySelectorAll('[data-ef-node="' + esc + '"]'));
}

function hasClipTransform(f) {
  return f.dx != null || f.dy != null || f.dz != null ||
    f.sx != null || f.sy != null || f.perspScale != null || f.revealScaleY != null || f.rotZ != null || f.rotX != null;
}

// Bind a fresh scene once per play, so React can replace nodes between runs.
// A Watch entry contains 75 paths. One indexed traversal avoids 75 subtree scans.
function makeClipBindings(rootEl, compiled) {
  const index = new Map();
  if (compiled.size > 1 && rootEl.querySelectorAll) {
    for (const el of rootEl.querySelectorAll("[data-ef-node]")) {
      const path = el.getAttribute("data-ef-node");
      if (!compiled.has(path)) continue;
      if (!index.has(path)) index.set(path, []);
      index.get(path).push(el);
    }
  }
  const bindings = [];
  for (const [path, frames] of compiled) {
    const f = frames[0];
    if (!f) continue;
    const targets = path === "<root>" || compiled.size === 1
      ? queryTargets(rootEl, path) : index.get(path);
    if (!targets) continue;
    const transform = hasClipTransform(f);
    for (const el of targets) {
      // Unity Image.color affects the graphic only, not its children or CanvasGroup.
      // The Prefab already has the resting alpha on the media element.
      const child = f.imageAlpha ? el.firstElementChild : null;
      const graphic = child?.matches?.(".ef-ugui-img,.ef-ugui-sliced,.ef-ugui-tiled,.ef-ugui-solid") ? child : null;
      if (graphic) bindings.push({ el: graphic, frames, alpha: true });
      // Key visibility separately to avoid imposing step easing on simultaneous
      // material reveal / transform curves (e.g. LeftTechlineYellow).
      if (f.visibility) bindings.push({ el, frames, visibility: true, alpha: true });
      const alpha = !graphic && !f.visibility && f.opacity != null;
      if (transform || alpha) {
        bindings.push({ el, frames, transform, alpha, base: transform ? readElementBaseTransform(el) : null });
      }
    }
  }
  return bindings;
}

function clipFrameStyle(b, f) {
  const style = {};
  if (b.transform && f.relativeShift && typeof CSS !== "undefined" && CSS.supports?.("translate", "0px")) {
    // Host dialogs often already use transform for centering.
    style.translate = (f.dx ?? 0).toFixed(2) + "px " + (f.dy ?? 0).toFixed(2) + "px";
  } else if (b.transform) {
    const { baseSx, baseSy, baseRot } = b.base;
    style.transform = buildTransformString(f, baseSx, baseSy, baseRot) || "none";
  }
  if (b.alpha) style.opacity = f.opacity;
  if (b.visibility) style.visibility = f.visibility;
  return style;
}

function sampleClipFrame(frames, offset) {
  let lo = 0, hi = frames.length - 1;
  if (offset <= 0) return frames[lo];
  if (offset >= 1) return frames[hi];
  while (hi - lo > 1) {
    const mid = (lo + hi) >>> 1;
    if (frames[mid].offset < offset) lo = mid;
    else hi = mid;
  }
  const a = frames[lo], b = frames[hi];
  if (offset === b.offset) return b;
  const mix = (offset - a.offset) / (b.offset - a.offset);
  const f = { ...a };
  for (const k of ["dx", "dy", "dz", "sx", "sy", "perspScale", "revealScaleY", "rotZ", "rotX", "opacity"]) {
    if (a[k] != null) f[k] = a[k] + (b[k] - a[k]) * mix;
  }
  if (f.visibility) f.opacity = a.opacity;
  return f;
}

// Only the fallback touches inline styles. Save its own properties, including
// non-unit Prefab scales, rather than erasing React's transform on cancellation.
function renderClipBindings(bindings, offset) {
  for (const b of bindings) {
    const values = clipFrameStyle(b, sampleClipFrame(b.frames, offset));
    const style = b.el.style;
    if (!b.original) {
      b.original = {};
      for (const key in values) b.original[key] = style[key];
    }
    for (const key in values) {
      const value = String(values[key]);
      if (style[key] !== value) style[key] = value;
    }
  }
}

function restoreClipBindings(bindings) {
  for (const b of bindings) {
    if (b.original) Object.assign(b.el.style, b.original);
    b.original = null;
  }
}

const clipIdentity = { baseSx: 1, baseSy: 1, baseRot: 0 };

export class EndfieldAnimPlayer {
  constructor(clipsUrl = "/endfield-theme/assets/anims/endfield-clips.json?v=prts-2") {
    this.clipsUrl = clipsUrl;
    this.clips = null;
    this.loadingPromise = null;
    this.activeRuns = new Set();
    this.motionMode = "extreme";
    this._compiledCache = new WeakMap();
    this._keyframes = new WeakMap();
    this._scrubs = new WeakMap();
    this._byRoot = new WeakMap();
    this._idle = null;
    this._generation = 0;
  }

  setMotionMode(mode) {
    const wasReduced = this.motionMode === "reduced";
    this.motionMode = mode || "extreme";
    if (!wasReduced && this.motionMode === "reduced") {
      this._cancelWarmup();
      for (const run of [...this.activeRuns]) run.stop();
    } else if (wasReduced && this.motionMode !== "reduced") {
      this._warmup();
    }
  }

  _reduced() {
    return this.motionMode === "reduced" ||
      (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  ensureLoaded() {
    if (this.clips) return Promise.resolve(this.clips);
    if (this.loadingPromise) return this.loadingPromise;
    if (typeof fetch !== "function") return Promise.resolve({});
    const generation = this._generation;
    this.loadingPromise = fetch(this.clipsUrl, { cache: "force-cache" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (this._generation !== generation || !data || typeof data !== "object") return {};
        this.clips = data;
        this._warmup();
        return data;
      })
      .catch(() => ({}))
      .finally(() => {
        // Permit a retry after transient Host startup failures.
        if (this._generation === generation) this.loadingPromise = null;
      });
    return this.loadingPromise;
  }

  _cancelWarmup() {
    if (this._idle != null && typeof cancelIdleCallback === "function") cancelIdleCallback(this._idle);
    this._idle = null;
  }

  _warmup() {
    if (!this.clips || this._idle != null || this._reduced() || typeof requestIdleCallback !== "function") return;
    const work = ["watch_in01", "watch_loop", "watch_out", "gamesetting_in", "gamesetting_change"];
    const prepare = (deadline) => {
      this._idle = null;
      if (this._reduced()) return;
      if (deadline.didTimeout || deadline.timeRemaining() > 4) {
        const name = work.shift();
        const clip = this.getClip(name);
        if (clip) {
          const baseline = name === "watch_out" || clip.loopTime ? "start" : "end";
          for (const frames of this.getCompiledClip(name, clip, baseline).values()) {
            const f = frames[0];
            const transform = hasClipTransform(f);
            if (f.imageAlpha) this._format({ frames, alpha: true });
            if (f.visibility) this._format({ frames, visibility: true, alpha: true });
            const alpha = !f.imageAlpha && !f.visibility && f.opacity != null;
            if (transform || alpha) this._format({ frames, transform, alpha, base: clipIdentity });
          }
        }
      }
      if (work.length) this._idle = requestIdleCallback(prepare, { timeout: 1400 });
    };
    this._idle = requestIdleCallback(prepare, { timeout: 1400 });
  }

  getClip(name) {
    return this.clips ? this.clips[name] || null : null;
  }

  getCompiledClip(clipName, clip, baseline) {
    if (!clip) return new Map();
    let entries = this._compiledCache.get(clip);
    if (!entries) this._compiledCache.set(clip, entries = new Map());
    if (!entries.has(baseline)) entries.set(baseline, compileClipKeyframes(clip, { baseline }));
    return entries.get(baseline);
  }

  _format(binding) {
    const { frames, transform, alpha, visibility, base } = binding;
    let cached = this._keyframes.get(frames);
    if (!cached) this._keyframes.set(frames, cached = new Map());
    const key = (alpha ? "A" : "") + (visibility ? "V" : "") +
      (transform ? [base.baseSx, base.baseSy, base.baseRot].join("/") : "");
    if (cached.has(key)) return cached.get(key);
    const result = [];
    for (const f of frames) {
      const next = { offset: f.offset, ...clipFrameStyle(binding, f) };
      if (visibility) next.easing = "steps(1, end)";
      const last = result.at(-1), prev = result.at(-2);
      // Coalesce the interior of holds only. The two endpoints, interpolation,
      // clip duration and original non-constant keys are unchanged.
      if (prev && prev.opacity === last.opacity && last.opacity === next.opacity &&
          prev.transform === last.transform && last.transform === next.transform &&
          prev.translate === last.translate && last.translate === next.translate &&
          prev.visibility === last.visibility && last.visibility === next.visibility) {
        result[result.length - 1] = next;
      } else result.push(next);
    }
    cached.set(key, result);
    return result;
  }

  applyTracksAtTime(rootEl, clip, t, opts = {}) {
    if (!rootEl || !clip?.tracks) return;
    const baseline = opts.baseline || (clip.loopTime ? "start" : "end");
    let sessions = this._scrubs.get(rootEl);
    if (!sessions) this._scrubs.set(rootEl, sessions = new Map());
    let session = sessions.get(clip);
    if (session?.baseline !== baseline) {
      if (session) restoreClipBindings(session.bindings);
      const compiled = this.getCompiledClip(null, clip, baseline);
      session = { baseline, bindings: makeClipBindings(rootEl, compiled) };
      sessions.set(clip, session);
    }
    renderClipBindings(session.bindings, clamp(t / Math.max(0.016, clip.duration || 0.35), 0, 1));
  }

  clearTrackStyles(rootEl, clip) {
    const sessions = this._scrubs.get(rootEl);
    const session = sessions?.get(clip);
    if (!session) return;
    restoreClipBindings(session.bindings);
    sessions.delete(clip);
  }

  playClip(rootEl, clipName, opts = {}) {
    if (!rootEl) return () => {};
    let channels = this._byRoot.get(rootEl);
    if (!channels) this._byRoot.set(rootEl, channels = new Map());
    channels.get(clipName)?.stop();
    let cancelled = false, completed = false;
    let rafId = null, timerId = null;
    let paused = false, pauseAt = 0, fallbackStart = 0, fallbackTick = null;
    const animations = [], fallback = [];
    const release = () => {
      if (timerId != null) clearTimeout(timerId);
      if (rafId != null) cancelAnimationFrame(rafId);
      timerId = rafId = fallbackTick = null;
      for (const anim of animations) {
        anim.onfinish = null;
        anim.cancel();
      }
      animations.length = 0;
      restoreClipBindings(fallback);
      fallback.length = 0;
      this.activeRuns.delete(run);
      if (channels.get(clipName) === run) channels.delete(clipName);
    };
    const run = {
      stop: () => {
        if (cancelled) return;
        cancelled = true;
        release();
      },
    };
    const finish = () => {
      if (cancelled || completed) return;
      completed = true;
      if (timerId != null) clearTimeout(timerId);
      timerId = null;
      // Invoke onComplete BEFORE releasing this clip's forwards-filled effects so a
      // chained clip (e.g. watch_in01 -> watch_loop) attaches on the exact same tick!
      if (typeof opts.onComplete === "function") opts.onComplete();
      if (!opts.keepFinalStyle || (!animations.length && !fallback.length)) release();
    };
    // Keep the existing callable cancellation handle. Only infinite loops
    // need parking. Finite clips can finish while their layer is hidden.
    run.stop.pause = () => {
      if (paused || cancelled || completed || !opts.loop) return;
      paused = true;
      pauseAt = performance.now();
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
      for (const a of animations) a.pause?.();
    };
    run.stop.resume = () => {
      if (!paused || cancelled || completed) return;
      paused = false;
      if (fallbackTick) {
        fallbackStart += performance.now() - pauseAt;
        rafId = requestAnimationFrame(fallbackTick);
      }
      for (const a of animations) a.play?.();
    };
    run.stop.reverse = () => {
      if (cancelled || !opts.keepFinalStyle || fallback.length || !animations.length ||
          animations.some(a => typeof a.reverse !== "function")) return false;
      if (timerId !== null) clearTimeout(timerId);
      animations[0].onfinish = run.stop;
      try { for (const a of animations) a.reverse(); }
      catch { run.stop(); return false; }
      timerId = setTimeout(run.stop, Math.max(80, Number(animations[0].currentTime) || 0) + 160);
      return true;
    };
    this.activeRuns.add(run);
    channels.set(clipName, run);
    const start = (clips) => {
      if (cancelled) return;
      const clip = clips?.[clipName];
      if (!clip || rootEl.isConnected === false) return finish();
      const loop = opts.loop ?? !!clip.loopTime;
      const baseline = opts.baseline || (loop ? "start" : "end");
      const reduced = this._reduced();
      if (reduced && !opts.keepFinalStyle) return finish();

      const compiled = this.getCompiledClip(clipName, clip, baseline);
      const bindings = makeClipBindings(rootEl, compiled);
      if (!bindings.length) return finish();
      if (reduced) {
        fallback.push(...bindings);
        renderClipBindings(fallback, 1);
        return finish();
      }

      const speed = opts.speed > 0 ? opts.speed : 1;
      const duration = Math.max(16, 1000 * (clip.duration || 0.35) / speed);
      const timing = { duration, iterations: loop ? Infinity : 1, fill: "both" };
      for (const b of bindings) {
        if (typeof b.el.animate === "function") {
          try {
            animations.push(b.el.animate(this._format(b), timing));
            continue;
          } catch {
            // A single rejected target must not disable the rest of the clip.
          }
        }
        fallback.push(b);
      }

      if (paused) for (const a of animations) a.pause?.();
      if (fallback.length) {
        if (typeof requestAnimationFrame !== "function") {
          renderClipBindings(fallback, 1);
          if (!animations.length) return finish();
        } else {
          fallbackStart = performance.now();
          if (paused) pauseAt = fallbackStart;
          const tick = fallbackTick = (now) => {
            rafId = null;
            if (cancelled || completed || paused) return;
            const phase = Math.max(0, now - fallbackStart) / duration;
            renderClipBindings(fallback, loop ? phase % 1 : Math.min(1, phase));
            if (loop || phase < 1) rafId = requestAnimationFrame(tick);
            else if (!animations.length) finish();
          };
          renderClipBindings(fallback, 0);
          if (!paused) rafId = requestAnimationFrame(tick);
        }
      }

      if (!loop && animations.length) {
        // The native timeline controls transitions; a timer is only a safety
        // net for removed elements whose finish event never fires.
        const done = () => {
          if (cancelled || completed) return;
          if (rafId != null) cancelAnimationFrame(rafId);
          rafId = null;
          if (fallback.length) renderClipBindings(fallback, 1);
          finish();
        };
        animations[0].onfinish = done;
        timerId = setTimeout(done, duration + 64);
      }
    };
    if (this.clips) start(this.clips);
    else this.ensureLoaded().then(start);
    return run.stop;
  }

  disposeAll() {
    this._generation++;
    this.loadingPromise = null;
    this._cancelWarmup();
    for (const run of [...this.activeRuns]) run.stop();
  }
}
