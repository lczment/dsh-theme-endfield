// Official Endfield Wwise UI Sound Effects Engine (Web Audio API)

const SFX_FILES = {
  click: "/endfield-theme/assets/sfx/click.mp3",
  hover: "/endfield-theme/assets/sfx/hover.mp3",
  open: "/endfield-theme/assets/sfx/open.mp3",
  close: "/endfield-theme/assets/sfx/close.mp3",
  send: "/endfield-theme/assets/sfx/send.mp3",
  complete: "/endfield-theme/assets/sfx/complete.mp3",
  alert: "/endfield-theme/assets/sfx/alert.mp3",
  boot: "/endfield-theme/assets/sfx/boot.mp3",
};

export class EndfieldAudioEngine {
  constructor() {
    this.ctx = null;
    this.buffers = new Map();
    this.loading = new Map();
    this.enabled = true;
    this.volume = 0.45;
    this.unlocked = false;
    this._latest = new Map();
    this._gains = new Map();
    this._sources = new Set();
    this._resuming = null;
    this._preloading = null;
    this._idle = null;
  }

  configure({ enabled, volume }) {
    this.enabled = !!enabled;
    if (typeof volume === "number" && Number.isFinite(volume)) {
      this.volume = Math.max(0, Math.min(1, volume));
    }
    for (const [scale, gain] of this._gains) gain.gain.value = this.volume * scale;
    if (!this.enabled || this.volume <= 0.01) {
      this._cancelPreload();
      this._latest.clear();
      this._stopSounds();
    }
  }

  ensureContext() {
    if (typeof window === "undefined") return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try { this.ctx = new AudioCtx({ latencyHint: "interactive" }); }
      catch { return null; }
    }
    this.unlocked = this.ctx.state === "running";
    return this.ctx;
  }

  loadBuffer(kind) {
    if (this.buffers.has(kind)) return Promise.resolve(this.buffers.get(kind));
    if (this.loading.has(kind)) return this.loading.get(kind);
    const url = SFX_FILES[kind];
    if (!url || typeof fetch !== "function") return Promise.resolve(null);
    const ctx = this.ensureContext();
    if (!ctx) return Promise.resolve(null);
    // Decoding works on a suspended context. Only a playback request should
    // attempt to resume it, never each of the startup preload requests.
    const p = fetch(url, { cache: "force-cache" })
      .then((res) => (res.ok && ctx === this.ctx ? res.arrayBuffer() : null))
      .then((ab) => (ab && ctx === this.ctx ? ctx.decodeAudioData(ab) : null))
      .then((buf) => {
        if (!buf || ctx !== this.ctx) return null;
        this.buffers.set(kind, buf);
        return buf;
      })
      .catch(() => null)
      .finally(() => {
        if (this.loading.get(kind) === p) this.loading.delete(kind);
      });
    this.loading.set(kind, p);
    return p;
  }

  _cancelPreload() {
    if (this._idle != null && typeof cancelIdleCallback === "function") cancelIdleCallback(this._idle);
    this._idle = null;
    this._preloading = null;
  }

  preloadCore() {
    if (!this.enabled || this.volume <= 0.01 || this._preloading || typeof window === "undefined") return;
    const queue = ["click", "open", "hover", "close", "send", "complete", "alert"]
      .filter((k) => !this.buffers.has(k));
    if (!queue.length) return;
    this._preloading = queue;
    const start = () => {
      this._idle = null;
      if (this._preloading !== queue) return;
      const ctx = this.ensureContext();
      if (!ctx) {
        this._preloading = null;
        return;
      }
      const worker = async () => {
        while (queue.length && this._preloading === queue && ctx === this.ctx) {
          await this.loadBuffer(queue.shift());
        }
      };
      // Keep startup decode concurrency below the number of distinct sounds.
      Promise.all([worker(), worker()]).finally(() => {
        if (this._preloading === queue) this._preloading = null;
      });
    };
    if (typeof requestIdleCallback === "function") this._idle = requestIdleCallback(start, { timeout: 750 });
    else start();
  }

  play(kind) {
    if (!this.enabled || this.volume <= 0.01 || !SFX_FILES[kind]) return;
    const now = performance.now();
    // DSH's global pointer listener and Watch's local handlers can receive the
    // same gesture. Drop duplicates without holding up distinct commands.
    const cooldown = kind === "hover" ? 95 : kind === "click" ? 28 : 55;
    if (now - (this._latest.get(kind) ?? -Infinity) < cooldown) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this._latest.set(kind, now);
    const cached = this.buffers.get(kind);
    if (cached && ctx.state === "running") {
      this._trigger(ctx, cached, kind);
      return;
    }
    if (ctx.state === "suspended") {
      // A resume requested before user activation can remain pending indefinitely.
      // A real gesture may retry it; unrelated hover events must not queue up.
      if (this._resuming && !window.navigator?.userActivation?.isActive) return;
      try {
        const resumed = ctx.resume().catch(() => {}).finally(() => {
          if (this._resuming === resumed) this._resuming = null;
        });
        this._resuming = resumed;
      } catch { return; }
    }
    const ready = cached || this.loadBuffer(kind);
    Promise.all([ready, this._resuming]).then(([buf]) => {
      if (ctx !== this.ctx || !buf || !this.enabled || ctx.state !== "running") return;
      this.unlocked = true;
      // Drop late decodes and stale sounds after the first user gesture.
      const ttl = kind === "boot" ? 1000 : kind === "hover" ? 140 : 320;
      if (this._latest.get(kind) !== now || performance.now() - now > ttl) return;
      this._trigger(ctx, buf, kind);
    });
  }

  _trigger(ctx, buffer, kind) {
    let src;
    try {
      const scale = kind === "hover" ? 0.55 : kind === "click" ? 0.85 : 1;
      let gain = this._gains.get(scale);
      if (!gain) {
        gain = ctx.createGain();
        gain.gain.value = this.volume * scale;
        gain.connect(ctx.destination);
        this._gains.set(scale, gain);
      }
      if (this._sources.size >= 8) this._stopSource(this._sources.values().next().value);
      src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(gain);
      src.onended = () => {
        this._sources.delete(src);
        src.disconnect();
      };
      this._sources.add(src);
      src.start();
    } catch {
      if (src) this._stopSource(src);
    }
  }

  _stopSource(src) {
    this._sources.delete(src);
    src.onended = null;
    try { src.stop(); } catch {}
    try { src.disconnect(); } catch {}
  }

  _stopSounds() {
    for (const src of this._sources) this._stopSource(src);
  }

  dispose() {
    this._cancelPreload();
    this._stopSounds();
    for (const gain of this._gains.values()) gain.disconnect();
    this._gains.clear();
    if (this.ctx) this.ctx.close().catch(() => {});
    this.ctx = null;
    this._resuming = null;
    this.unlocked = false;
    this._latest.clear();
    this.buffers.clear();
    this.loading.clear();
  }
}
