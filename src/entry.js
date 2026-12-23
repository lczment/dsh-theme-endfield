import { buildNativeRadiusStyles, buildTerminalStyles, WATCH_ACTIONS } from "./terminal.js";
// Client half entry for @lczment/dsh-theme-endfield

import { makeAppearanceTransition } from "./shell-motion.js";
import { buildTokensForPreset } from "./tokens.js";
import { EndfieldAnimPlayer } from "./anim-player.js";
import { EndfieldAudioEngine } from "./audio-engine.js";
import { STYLE_ID, buildStylesheet } from "./styles.js";
import { makeBrandMark, makeBrandName } from "./brand-slots.js";
import { matchSettingSection, preloadWatchScene, readSectionsFromPanel } from "./radial-settings.js";
import { makeLanding, syncLandingPlate } from "./landing.js";
import { buildSettingsPolish } from "./settings-polish.js";
import { prepareWatchTerrain, releaseWatchTerrain } from "./watch-map.js";
import { buildWatchPolish } from "./watch-polish.js";
import { makeHudOverlay } from "./hud-overlay.js";
import { LOCALES, makeQuickToggle, makeSettingsPanel } from "./settings-panel.js";

const DEFAULT_CFG = {
  enabled: true,
  preset: "follow",
  chamfer: "full",
  nativeRadius: false,
  hudChrome: true,
  gridCanvas: true,
  gridOpacity: 0.55,
  motion: "extreme",
  bootIntro: true,
  fonts: "full",
  sfxEnabled: true,
  sfxVolume: 0.45,
  radialSettings: true,
  heroStage: true,
  clickRipple: true,
  settingsPlate: "industrial",
  operatorName: "",
  cardArt: "standard",
  watchKeys: ["new", "agent", "palette", "market"],
  customWatchBg: "",
  customLandingBg: "",
  landingOverlay: "",
  landingMusic: "",
  sceneMotion: true,
  customLandingTitle: "自定义场景",
  customLandingLabel: "CUSTOM",
  customAvatar: "",
  assistantName: "PRTS",
  customAssistantAvatar: "",
};

const STORAGE_KEY = "dsh_endfield_theme_cfg_v2";

function loadLocalFallback() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const result = raw ? { ...DEFAULT_CFG, ...JSON.parse(raw) } : { ...DEFAULT_CFG };
    result.watchKeys = DEFAULT_CFG.watchKeys.map((fallback,i) =>
      Object.hasOwn(WATCH_ACTIONS,result.watchKeys?.[i]) ? result.watchKeys[i] : fallback);
    return result;
  } catch {
    return { ...DEFAULT_CFG };
  }
}

function saveLocalFallback(cfg) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {}
}

export function createPlugin(React, ReactDOM) {
  return {
    inject: ["theme", "slots", "locale"],
    apply(ctx) {
      let cfg = loadLocalFallback();
      let bootShown = false;
      const listeners = new Set();
      const replayListeners = new Set();
      const watchHubListeners = new Set();
      const appearance = makeAppearanceTransition(ReactDOM);
      const anim = new EndfieldAnimPlayer();
      const audio = new EndfieldAudioEngine();
      let disposeTokens = null;
      let activePreset = null;
      let disposed = false;
      let revision = 0;
      let saveTimer = null;
      let pendingSave = null;
      let saving = false;
      let pendingSection = null;
      let shortcutsSvc = null;
      let watchServices = null;
      if (typeof ctx.inject === "function") {
        ctx.inject(["uiWorkspace", "sessions", "workspaces"], (scope) => {
          const uiWorkspace = scope.get("uiWorkspace");
          const sessions = scope.get("sessions");
          const workspaces = scope.get("workspaces");
          if (!uiWorkspace?.openSession || !sessions?.list || !workspaces?.list) return;
          watchServices = { uiWorkspace, sessions, workspaces };
          scope.effect(() => () => { watchServices = null; });
        });
        ctx.inject(["shortcuts"], (scope) => {
          shortcutsSvc = scope?.shortcuts || null;
          if (typeof scope?.effect === "function") {
            scope.effect(() => () => { shortcutsSvc = null; });
          }
        });
      }
      const runShortcutCommand = (id, modal = null) => {
        try {
          const cmd = shortcutsSvc?.registry?.commands?.get(id);
          const res = cmd?.resolve?.({ modal, region: "page" });
          if (res?.status === "handled" && typeof res.run === "function") {
            res.run();
            return true;
          }
        } catch {}
        return false;
      };
      const media = typeof window !== "undefined" ? window.matchMedia?.("(prefers-reduced-motion: reduce)") : null;
      const effectiveConfig = () => media?.matches ? { ...cfg, motion: "reduced" } : cfg;
      const notify = () => {
        const snapshot = effectiveConfig();
        for (const fn of listeners) fn(snapshot);
      };

      // A slider can produce dozens of values per second. Keep the final value,
      // and never let an older POST finish after the next one.
      const mediaFields = {
        watchBg: "customWatchBg", landingBg: "customLandingBg", overlay: "landingOverlay", music: "landingMusic",
        avatar: "customAvatar", assistantAvatar: "customAssistantAvatar",
      };
      const applyMedia = (slot, data) => {
        const key = mediaFields[slot];
        if (!key || disposed) return;
        const prev = cfg;
        cfg = { ...cfg, [key]: data.config[key] };
        // A pending full-config POST must also include the new media URL.
        if (pendingSave || saving) pendingSave = cfg;
        revision++;
        saveLocalFallback(cfg);
        presentConfig(prev);
      };
      const flushConfig = async () => {
        clearTimeout(saveTimer);
        saveTimer = null;
        if (saving || !pendingSave) return;
        const snapshot = pendingSave;
        pendingSave = null;
        saveLocalFallback(snapshot);
        if (typeof fetch !== "function") return;
        saving = true;
        try {
          await fetch("/endfield-theme/config", {
            method: "POST", headers: { "content-type": "application/json" },
            body: JSON.stringify(snapshot), keepalive: true,
          });
        } catch {} finally {
          saving = false;
          if (pendingSave && saveTimer === null) void flushConfig();
        }
      };

      const resolvedScheme = () => {
        if (cfg.preset === "light" || cfg.preset === "dark") return cfg.preset;
        try {
          return ctx.theme.getTheme().active.colorScheme === "dark" ? "dark" : "light";
        } catch {
          return "dark";
        }
      };

      const domKeys = ["plate", "enabled", "scheme", "chamfer", "native-radius", "hud", "motion", "fonts", "hero", "surface-open", "handoff"];
      function setFlag(body, name, value) {
        const attr = "data-ef-" + name;
        if (body.getAttribute(attr) !== value) body.setAttribute(attr, value);
      }
      function resetDom(body) {
        for (const name of domKeys) body.removeAttribute("data-ef-" + name);
        body.style.removeProperty("--ef-grid-alpha");
        body.style.removeProperty("--ef-assistant-name");
        body.style.removeProperty("--ef-assistant-avatar");
        body.style.removeProperty("--ef-portrait");
        body.style.removeProperty("--ef-current-scene");
      }
      const syncDomAndTheme = (prev) => {
        const motion = effectiveConfig().motion;
        anim.setMotionMode(motion);
        if (!prev || prev.enabled !== cfg.enabled || prev.sfxEnabled !== cfg.sfxEnabled || prev.sfxVolume !== cfg.sfxVolume) {
          audio.configure({ enabled: cfg.sfxEnabled && cfg.enabled, volume: cfg.sfxVolume });
        }
        if (cfg.enabled && !prev?.enabled) {
          if (motion !== "reduced") anim.ensureLoaded();
          preloadWatchScene();
          if (motion !== "reduced") prepareWatchTerrain();
        }
        if (cfg.enabled && cfg.sfxEnabled && (!prev?.enabled || !prev.sfxEnabled)) audio.preloadCore();
        if (!cfg.enabled && prev?.enabled) { anim.disposeAll(); releaseWatchTerrain(); }
        if (typeof document !== "undefined" && document.body) {
          const b = document.body;
          if (cfg.enabled) {
            setFlag(b, "enabled", "1");
            setFlag(b, "scheme", resolvedScheme());
            setFlag(b, "chamfer", cfg.chamfer);
            setFlag(b, "native-radius", cfg.nativeRadius ? "1" : "0");
            setFlag(b, "hud", cfg.hudChrome ? "1" : "0");
            setFlag(b, "motion", motion);
            setFlag(b, "plate", cfg.settingsPlate);
            if (!prev?.enabled || prev.customLandingBg !== cfg.customLandingBg || prev.preset !== cfg.preset)
              syncLandingPlate(b,cfg,resolvedScheme());
            setFlag(b, "fonts", cfg.fonts);
            setFlag(b, "hero", cfg.heroStage ? "1" : "0");
            if (!prev?.enabled || prev.assistantName !== cfg.assistantName) {
              b.style.setProperty("--ef-assistant-name", JSON.stringify(cfg.assistantName || "PRTS"));
            }
            if (!prev?.enabled || prev.customAvatar !== cfg.customAvatar) {
              if (cfg.customAvatar) b.style.setProperty("--ef-portrait","url(" + JSON.stringify(cfg.customAvatar) + ")");
              else b.style.removeProperty("--ef-portrait");
            }
            if (!prev?.enabled || prev.customAssistantAvatar !== cfg.customAssistantAvatar) {
              if (cfg.customAssistantAvatar) b.style.setProperty("--ef-assistant-avatar", "url(" + JSON.stringify(cfg.customAssistantAvatar) + ")");
              else b.style.removeProperty("--ef-assistant-avatar");
            }
            if (!prev?.enabled || prev.gridCanvas !== cfg.gridCanvas || prev.gridOpacity !== cfg.gridOpacity) {
              b.style.setProperty("--ef-grid-alpha", String(cfg.gridCanvas ? cfg.gridOpacity * 0.15 : 0));
            }
          } else resetDom(b);
        }
        const nextPreset = cfg.enabled ? cfg.preset + (cfg.nativeRadius ? "|native" : "|skinned") : null;
        if (nextPreset === activePreset) return;
        activePreset = nextPreset;
        disposeTokens?.();
        disposeTokens = cfg.enabled ? ctx.theme.overrideTokens("dsh-theme-endfield", buildTokensForPreset(cfg.preset, cfg.nativeRadius)) : null;
      };

      const visualKeys = ["enabled", "preset", "chamfer", "nativeRadius", "fonts", "heroStage", "hudChrome",
        "settingsPlate", "cardArt", "customAvatar", "radialSettings", "customAssistantAvatar", "assistantName"];
      let presented = cfg;
      function presentConfig(prev) {
        const commit = () => {
          if (disposed) return;
          const last = presented;
          presented = cfg;
          syncDomAndTheme(last);
          notify();
        };
        const still = effectiveConfig().motion === "reduced";
        if (appearance.queued() || visualKeys.some(k => prev[k] !== cfg[k])) {
          appearance.swap(commit, !still);
        } else {
          if (still) appearance.release();
          commit();
        }
      }

      // A settings panel can mount well after a cold click. Observe that portal
      // only until its own navigation is ready instead of guessing a delay.
      let cancelSection = () => {};
      const selectWhenReady = (label) => {
        let panel;
        let timeout;
        const observer = new MutationObserver(sync);
        cancelSection = () => {
          observer.disconnect();
          clearTimeout(timeout);
          cancelSection = () => {};
        };
        function sync() {
          if (panel && !panel.isConnected) { cancelSection(); return; }
          if (!panel) {
            panel = document.querySelector('[data-shortcut-modal="settings"]');
            if (!panel) return;
            observer.observe(panel, { childList: true, subtree: true });
          }
          const rows = readSectionsFromPanel(panel);
          if (!rows.length) return;
          const row = (label && matchSettingSection(rows, label)) || rows.find((s) => s.active) || rows[0];
          if (!row) return;
          cancelSection();
          panel.dispatchEvent(new CustomEvent("ef-open-section", { detail: label || "" }));
          if (!cfg.radialSettings && !row.active) row.btn.click();
        }
        observer.observe(document.body, { childList: true });
        timeout = setTimeout(() => cancelSection(), 2500);
        sync();
      };

      const controller = {
        anim,
        audio,
        getConfig: effectiveConfig,
        getWatchServices: () => watchServices,
        shouldShowBoot: () => cfg.enabled && cfg.bootIntro && !bootShown && effectiveConfig().motion !== "reduced",
        markBootDone: () => {
          bootShown = true;
        },
        replayBoot: () => {
          bootShown = false;
          for (const fn of replayListeners) fn();
        },
        onReplayBoot: (fn) => {
          replayListeners.add(fn);
          return () => replayListeners.delete(fn);
        },
        toggleWatchHub: (forceOpen) => {
          for (const fn of watchHubListeners) fn(forceOpen);
        },
        closeWatchHub: () => {
          for (const fn of watchHubListeners) fn(false);
        },
        onToggleWatchHub: (fn) => {
          watchHubListeners.add(fn);
          return () => watchHubListeners.delete(fn);
        },
        setPendingSection: (label) => {
          pendingSection = { label: label || "", expiresAt: Date.now() + 3000 };
        },
        consumePendingSection: () => {
          const cur = pendingSection;
          pendingSection = null;
          if (!cur || Date.now() > cur.expiresAt) return null;
          return cur.label;
        },
        openNativeSettings: () => {
          if (typeof document === "undefined") return false;
          const trigger = document.querySelector(
            '.wtg9ga_settingsArea button[aria-haspopup="dialog"], .AnXs9G_trigger',
          );
          if (trigger instanceof HTMLElement && trigger.isConnected && !trigger.disabled) {
            trigger.click();
            return true;
          }
          if (runShortcutCommand("settings.open", null)) return true;
          document.dispatchEvent(
            new KeyboardEvent("keydown", { key: ",", code: "Comma", ctrlKey: true, bubbles: true }),
          );
          return !(typeof window !== "undefined" && window.dshDesktop?.keyboard);
        },
        triggerNewSessionCommand: () => {
          if (typeof document === "undefined") return false;
          const btn = document.querySelector(".wtg9ga_newSession");
          if (btn instanceof HTMLElement && btn.isConnected && !btn.disabled) {
            btn.click();
            return true;
          }
          if (runShortcutCommand("session.new", null)) return true;
          document.dispatchEvent(
            new KeyboardEvent("keydown", { key: "n", code: "KeyN", ctrlKey: true, bubbles: true }),
          );
          return !(typeof window !== "undefined" && window.dshDesktop?.keyboard);
        },
        openSettings: (label) => {
          if (typeof document === "undefined") return;
          cancelSection();
          const existing = document.querySelector('[data-shortcut-modal="settings"]');
          if (existing) {
            controller.setPendingSection(label || "");
            existing.dispatchEvent(new CustomEvent("ef-open-section", { detail: label || "" }));
            if (!cfg.radialSettings && label) {
              const row = matchSettingSection(readSectionsFromPanel(existing), label);
              if (row && !row.active) row.btn.click();
            }
            return;
          }
          controller.setPendingSection(label || "");
          selectWhenReady(label);
          controller.openNativeSettings();
        },
        subscribe: (fn) => {
          listeners.add(fn);
          return () => listeners.delete(fn);
        },
        updateConfig: (patch) => {
          if (disposed || !Object.keys(patch).some((k) => cfg[k] !== patch[k])) return;
          const prev = cfg;
          cfg = { ...cfg, ...patch };
          revision++;
          presentConfig(prev);
          pendingSave = cfg;
          clearTimeout(saveTimer);
          saveTimer = setTimeout(flushConfig, 160);
        },
        resetConfig: async () => {
          for (const [slot, key] of Object.entries(mediaFields)) {
            if (cfg[key]) await controller.clearMedia(slot);
          }
          controller.updateConfig({ ...DEFAULT_CFG });
        },
        uploadMedia: async (slot, file) => {
          if (disposed || !file || typeof fetch !== "function") {
            return { ok: false, error: "unavailable" };
          }
          try {
            const res = await fetch("/endfield-theme/media?slot=" + encodeURIComponent(slot), {
              method: "POST",
              headers: { "content-type": file.type || "application/octet-stream" },
              body: file,
            });
            const data = await res.json().catch(() => null);
            if (!res.ok || !data?.ok || !data?.config) {
              return { ok: false, error: data?.error || `HTTP ${res.status}` };
            }
            applyMedia(slot, data);
            return { ok: true, url: data.url };
          } catch (err) {
            return { ok: false, error: String(err?.message || err) };
          }
        },
        clearMedia: async (slot) => {
          if (disposed || typeof fetch !== "function") return { ok: false };
          try {
            const res = await fetch("/endfield-theme/media?slot=" + encodeURIComponent(slot), {
              method: "DELETE",
            });
            const data = await res.json().catch(() => null);
            if (res.ok && data?.config) {
              applyMedia(slot, data);
              return { ok: true };
            }
          } catch {}
          return { ok: false };
        },
      };

      // Inject global stylesheet
      ctx.effect(() => {
        if (typeof document === "undefined") return undefined;
        let style = document.getElementById(STYLE_ID);
        if (!style) {
          style = document.createElement("style");
          style.id = STYLE_ID;
          style.textContent = [buildStylesheet(), buildSettingsPolish(), buildWatchPolish(), buildTerminalStyles(), buildNativeRadiusStyles()].join("\n");
          document.head.appendChild(style);
        }
        return () => {
          if (style && style.parentNode) style.parentNode.removeChild(style);
        };
      }, "dsh-theme-endfield: stylesheet");

      // Register locales
      ctx.effect(() => {
        const disposers = [];
        for (const [loc, dict] of [
          ["zh", LOCALES.zh],
          ["en", LOCALES.en],
        ]) {
          try {
            disposers.push(ctx.locale.register("dsh-theme-endfield", loc, dict));
          } catch {}
        }
        return () => {
          for (const d of disposers) d();
        };
      }, "dsh-theme-endfield: locales");

      // Sync with theme/change so "follow" mode updates data-ef-scheme automatically
      ctx.effect(() => {
        disposed = false;
        syncDomAndTheme();
        const refreshMotion = () => {
          appearance.release();
          syncDomAndTheme(presented);
          presented = cfg;
          notify();
        };
        media?.addEventListener?.("change", refreshMotion);
        if (typeof window !== "undefined") window.addEventListener?.("pagehide", flushConfig);
        const off = ctx.on("theme/change", () => {
          if (cfg.enabled && cfg.preset === "follow" && typeof document !== "undefined" && document.body) {
            if (!appearance.queued() && document.body.getAttribute("data-ef-scheme") !== resolvedScheme()) {
              appearance.swap(() => {
                if (!disposed && cfg.enabled && cfg.preset === "follow") setFlag(document.body, "scheme", resolvedScheme());
              }, effectiveConfig().motion !== "reduced");
            }
          }
        });
        return () => {
          disposed = true;
          appearance.release();
          cancelSection();
          media?.removeEventListener?.("change", refreshMotion);
          if (typeof window !== "undefined") window.removeEventListener?.("pagehide", flushConfig);
          void flushConfig();
          off();
          disposeTokens?.();
          disposeTokens = null;
          activePreset = null;
          anim.disposeAll();
          releaseWatchTerrain();
          audio.dispose();
          if (typeof document !== "undefined" && document.body) resetDom(document.body);
        };
      }, "dsh-theme-endfield: tokens & lifecycle");

      // The OS titlebar uses CSS clearance directly. No document-wide class observer.
      if (typeof fetch === "function") {
        fetch("/endfield-theme/config", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (disposed || revision || !data?.config) return;
            const next = { ...DEFAULT_CFG, ...data.config };
            if (Object.keys(next).every((k) => next[k] === cfg[k])) return;
            const prev = cfg;
            cfg = next;
            saveLocalFallback(cfg);
            presented = cfg;
            syncDomAndTheme(prev);
            notify();
          })
          .catch(() => {});
      }

      ctx.slots.inject("conversation.hero.brand.mark", () =>
        ctx.slots.register({ name: "conversation.hero.brand.mark", priority: -10 }, makeLanding(React, ReactDOM, controller)),
      );

      const t = ctx.locale.bind("dsh-theme-endfield");

      // Priority-shadow official DeepSeek whale/wordmark (-10 beats 0)
      ctx.slots.inject("sidebar.brand.mark", () =>
        ctx.slots.register(
          {
            name: "sidebar.brand.mark",
            priority: -10,
          },
          makeBrandMark(React, controller),
        ),
      );

      ctx.slots.inject("sidebar.brand.name", () =>
        ctx.slots.register(
          {
            name: "sidebar.brand.name",
            priority: -10,
          },
          makeBrandName(React, controller),
        ),
      );

      ctx.slots.inject("shell.overlay", () =>
        ctx.slots.register(
          {
            name: "shell.overlay",
            id: "endfield-hud",
            order: 5,
          },
          makeHudOverlay(React, ReactDOM, controller, t),
        ),
      );

      ctx.slots.inject("settings.section", () =>
        ctx.slots.register(
          {
            name: "settings.section",
            id: "endfield-theme",
            order: 115,
            label: () => t("navTitle"),
          },
          makeSettingsPanel(React, controller, t),
        ),
      );

      ctx.slots.inject("sidebar.footer.action", () =>
        ctx.slots.register(
          {
            name: "sidebar.footer.action",
            id: "endfield-theme-toggle",
            order: 25,
            label: () => t("quickLabel"),
          },
          makeQuickToggle(React, controller, t),
        ),
      );
    },
  };
}
