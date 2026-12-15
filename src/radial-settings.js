import { preloadWatchPlanet } from "./terrain-engine.js";
import { makeWatchMap, readWatchSessions, openWatchSession } from "./watch-map.js";
import { makeUguiRenderer } from "./ugui-renderer.js";
// 1:1 WatchPanel_PC Command Hub Replica & Restrained GameSettingPanel
// Built from WatchPanel_PC.json, GameSettingPanel.json, official Endfield sprites,
// and real untruncated Unity AnimationClips.

export function matchSettingSection(rows, label) {
  if (!rows || !rows.length || !label) return null;
  const exact = rows.find((r) => r.label === label);
  if (exact) return exact;
  const low = label.trim().toLowerCase();
  const ci = rows.find((r) => (r.label || "").trim().toLowerCase() === low);
  if (ci) return ci;
  const aliases = [
    /终末地|endfield/i,
    /市场|market/i,
    /预设|智能体|agent|preset/i,
    /模型|model/i,
    /账号|账户|account/i,
    /通用|general/i,
    /插件|plugin/i,
    /费用|cost/i,
  ];
  for (const rx of aliases) {
    if (rx.test(label)) {
      const hit = rows.find((r) => rx.test(r.label || ""));
      if (hit) return hit;
    }
  }
  return null;
}

export function readSectionsFromPanel(panelEl) {
  if (!panelEl) return [];
  const navList = panelEl.querySelector(".AnXs9G_navList, nav > div:last-child");
  if (!navList) return [];
  const buttons = Array.from(navList.querySelectorAll("button"));
  return buttons.map((btn, idx) => {
    const labelEl = btn.querySelector(".AnXs9G_navLabel") || btn;
    const label = (labelEl.textContent || "").trim() || `SEC ${idx + 1}`;
    const active =
      btn.getAttribute("aria-current") === "true" ||
      btn.classList.contains("AnXs9G_active");
    return { index: idx, label, active, btn };
  });
}

function readSidebarPanels() {
  if (typeof document === "undefined") return [];
  const list = document.querySelector(".wtg9ga_panelList");
  if (!list) return [];
  const btns = Array.from(list.querySelectorAll("button"));
  return btns.map((btn, idx) => {
    const label = (btn.textContent || "").trim() || btn.getAttribute("aria-label") || btn.title || ("面板 " + (idx + 1));
    const active =
      btn.classList.contains("wtg9ga_panelActive") ||
      btn.getAttribute("aria-current") === "true";
    return { index: idx, label, active, btn };
  });
}

function readOperatorProfile() {
  if (typeof document === "undefined") return { name: "管理员", avatarUrl: "" };
  const btn =
    document.querySelector('.wtg9ga_footArea button[aria-haspopup="menu"]') ||
    document.querySelector('button[aria-haspopup="menu"][data-signed-out="false"]');
  if (!btn) return { name: "管理员", avatarUrl: "" };

  let avatarUrl = "";
  const img = btn.querySelector('img.zSpNNG_image, [data-avatar-status="ready"] img, img');
  if (img) {
    const src = (img.currentSrc || img.src || img.getAttribute("src") || "").trim();
    if (src && /^(https?:|data:|blob:|\/)/.test(src)) avatarUrl = src;
  }

  let name = "";
  for (const sp of btn.querySelectorAll("span")) {
    if (sp.hasAttribute("data-avatar-status") || sp.closest("[data-avatar-status]")) continue;
    const t = (sp.textContent || "").trim();
    if (t && t.length <= 24) {
      name = t;
      break;
    }
  }
  if (!name) {
    const raw = (btn.textContent || "").trim();
    if (raw && raw.length <= 24) name = raw;
  }
  return { name: name || "管理员", avatarUrl };
}

function readConversationTitle() {
  if (typeof document === "undefined") return "PRTS 枢纽终端";
  const hdr = document.querySelector(".an3WzG_header");
  if (!hdr) return "PRTS 枢纽终端";
  const hEl = hdr.querySelector(".an3WzG_crumbCurrent, h1, h2, [data-conversation-title]") || hdr.querySelector(".an3WzG_crumbs");
  const txt = hEl ? (hEl.textContent || "").trim() : "";
  return txt && txt.length <= 32 ? txt : "PRTS 枢纽终端";
}

// Source dimensions and visible alpha bounds (threshold 48). No pixel reads during rendering.
const WATCH_ICON_BOUNDS = {
  "audio_normal.png": [44, 44, 3, 6, 41, 38],
  "icon_secmenu_01.png": [44, 44, 5, 7, 38, 40],
  "icon_secmenu_04.png": [44, 44, 8, 6, 34, 39],
  "icon_settings_account.png": [84, 84, 10, 6, 71, 79],
  "icon_settings_computer.png": [84, 84, 6, 12, 76, 74],
  "icon_settings_control.png": [84, 84, 8, 13, 73, 72],
  "icon_settings_key.png": [84, 84, 3, 16, 79, 70],
  "icon_settings_language.png": [84, 84, 3, 13, 79, 72],
  "icon_settings_other.png": [84, 84, 13, 15, 68, 71],
  "icon_settings_video.png": [84, 84, 6, 12, 76, 74],
  "login_btn_setting.png": [44, 44, 5, 6, 37, 39],
  "adventurebook_icon.png": [66, 69, 4, 5, 47, 66],
  "backpack_icon.png": [74, 64, 3, 10, 64, 61],
  "btn_hubdata.png": [73, 70, 6, 11, 57, 65],
  "btn_techtree.png": [75, 70, 5, 11, 61, 65],
  "charfomation_icon.png": [110, 99, 1, 10, 109, 96],
  "domain_icon.png": [76, 70, 3, 6, 70, 67],
  "icon_equipmake.png": [75, 62, 3, 10, 67, 59],
  "mission_icon.png": [67, 73, 3, 10, 51, 70],
  "narrate_icon.png": [69, 72, 3, 11, 55, 69],
  "power_storage_icon.png": [23, 22, 0, 0, 23, 22],
  "purchase_icon.png": [109, 97, 2, 1, 108, 94],
  "shop_star_icon.png": [74, 72, 3, 13, 66, 69],
  "sns_icon.png": [71, 71, 3, 12, 59, 67],
  "storage_icon.png": [80, 63, 2, 1, 79, 60],
  "ui_main_menu_date_btn.png": [62, 50, 0, 2, 62, 48],
  "wiki_icon.png": [74, 65, 3, 8, 64, 62],
};
function watchIconBox(url, size = 62, y = 53) {
  const [w, h, l, t, r, b] = WATCH_ICON_BOUNDS[url.split("/").pop()] || [1, 1, 0, 0, 1, 1];
  const k = size / Math.max(r - l, b - t);
  return {
    width: w * k + "px", height: h * k + "px", transform: "none",
    left: "calc(50% - " + (l + r) * k / 2 + "px)", top: y - (t + b) * k / 2 + "px",
  };
}

function resolveSettingIconUrl(label, idx) {
  const s = (label || "").toLowerCase();
  if (s.includes("终末地") || s.includes("endfield")) {
    return "/endfield-theme/assets/watch_sprites/adventurebook_icon.png";
  }
  if (s.includes("账户") || s.includes("账号") || s.includes("余额") || s.includes("account")) {
    return "/endfield-theme/assets/img/icon_settings_account.png";
  }
  if (s.includes("通用") || s.includes("general")) {
    return "/endfield-theme/assets/img/login_btn_setting.png";
  }
  if (s.includes("free")) {
    return "/endfield-theme/assets/watch_sprites/btn_techtree.png";
  }
  if (s.includes("模型") || s.includes("model")) {
    return "/endfield-theme/assets/watch_sprites/shop_star_icon.png";
  }
  if (s.includes("市场") || s.includes("market")) {
    return "/endfield-theme/assets/watch_sprites/purchase_icon.png";
  }
  if (s.includes("插件") || s.includes("plugin")) {
    return "/endfield-theme/assets/watch_sprites/icon_equipmake.png";
  }
  if (s.includes("预设") || s.includes("智能体") || s.includes("agent") || s.includes("preset")) {
    return "/endfield-theme/assets/watch_sprites/charfomation_icon.png";
  }
  if (s.includes("费用") || s.includes("用量") || s.includes("cost") || s.includes("usage") || s.includes("billing")) {
    return "/endfield-theme/assets/watch_sprites/btn_hubdata.png";
  }
  if (s.includes("token")) {
    return "/endfield-theme/assets/watch_sprites/power_storage_icon.png";
  }
  if (s.includes("窗口") || s.includes("多开") || s.includes("window")) {
    return "/endfield-theme/assets/img/icon_secmenu_01.png";
  }
  if (s.includes("侧边") || s.includes("卡片") || s.includes("sidebar") || s.includes("card")) {
    return "/endfield-theme/assets/img/icon_secmenu_04.png";
  }
  if (s.includes("桌面") || s.includes("desktop") || s.includes("控制") || s.includes("control")) {
    return "/endfield-theme/assets/img/icon_settings_control.png";
  }
  if (s.includes("bili") || s.includes("视频") || s.includes("video")) {
    return "/endfield-theme/assets/img/icon_settings_video.png";
  }
  if (s.includes("声音") || s.includes("音频") || s.includes("audio") || s.includes("语音") || s.includes("sound")) {
    return "/endfield-theme/assets/img/audio_normal.png";
  }
  if (s.includes("快捷键") || s.includes("shortcut") || s.includes("key")) {
    return "/endfield-theme/assets/img/icon_settings_key.png";
  }
  if (s.includes("归档") || s.includes("会话") || s.includes("archive") || s.includes("session")) {
    return "/endfield-theme/assets/watch_sprites/storage_icon.png";
  }
  if (s.includes("语言") || s.includes("language")) {
    return "/endfield-theme/assets/img/icon_settings_language.png";
  }
  const fallbacks = [
    "/endfield-theme/assets/img/icon_settings_other.png",
    "/endfield-theme/assets/img/icon_settings_computer.png",
  ];
  return fallbacks[idx % fallbacks.length];
}

const RIGHT_TILE_ICONS = [
  "/endfield-theme/assets/watch_sprites/mission_icon.png",
  "/endfield-theme/assets/watch_sprites/domain_icon.png",
  "/endfield-theme/assets/watch_sprites/backpack_icon.png",
];

function resolveWatchTileIcon(label, idx) {
  const s = (label || "").toLowerCase();
  if (s.includes("插件") || s.includes("plugin")) return "/endfield-theme/assets/watch_sprites/icon_equipmake.png";
  if (s.includes("自动") || s.includes("任务") || s.includes("sched") || s.includes("auto") || s.includes("cron")) return "/endfield-theme/assets/watch_sprites/ui_main_menu_date_btn.png";
  if (s.includes("上下文") || s.includes("洞察") || s.includes("context") || s.includes("insight")) return "/endfield-theme/assets/watch_sprites/wiki_icon.png";
  if (s.includes("purge") || s.includes("清理") || s.includes("删除") || s.includes("clean")) return "/endfield-theme/assets/img/trash2-50.png";
  if (s.includes("mcp") || s.includes("连接") || s.includes("connect")) return "/endfield-theme/assets/watch_sprites/narrate_icon.png";
  if (s.includes("更多") || s.includes("more")) return "/endfield-theme/assets/img/icon_settings_other.png";
  if (s.includes("归档") || s.includes("存储") || s.includes("archive") || s.includes("storage")) return "/endfield-theme/assets/watch_sprites/storage_icon.png";
  return RIGHT_TILE_ICONS[idx % RIGHT_TILE_ICONS.length];
}

function formatClock() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

const PRESET_LABEL = {
  follow: "自动",
  dark: "暗色",
  light: "亮色",
};

let watchSettingLabels = [
  "账号与余额",
  "通用设置",
  "模型",
  "内置插件",
  "Agent 预设",
  "费用",
  "插件市场",
  "终末地主题",
  "窗口与多开",
  "Token Saver",
];

export function makeRadialSettingsBridge(React, ReactDOM, controller) {
  const h = React.createElement;
  const useLayout = React.useLayoutEffect || React.useEffect;
  const panelSelector = '[data-shortcut-modal="settings"]';

  // Keep the host's own buttons, click handlers, tab order and modal autofocus.
  // Only the title and shortcuts need portals. Never mirror a second list of tabs.
  function GameSettingSidebar({ panelEl, cfg, returnHome }) {
    const nav = panelEl.querySelector(".AnXs9G_nav");
    const navList = nav?.querySelector(".AnXs9G_navList");
    const header = panelEl.querySelector(".AnXs9G_header");
    const options = panelEl.querySelector(".AnXs9G_options");
    const [section, setSection] = React.useState(null);
    const previous = React.useRef(null);
    const reduced = cfg.motion === "reduced";

    useLayout(() => {
      if (!navList || !header || !options) return;
      const sync = () => {
        const rows = readSectionsFromPanel(panelEl);
        if (rows.length) watchSettingLabels = rows.map(({ label }) => label);
        for (const { btn, label, index } of rows) {
          const icon = resolveSettingIconUrl(label, index);
          if (btn.getAttribute("data-ef-icon") !== icon) {
            btn.setAttribute("data-ef-icon", icon);
            btn.style.setProperty("--ef-gs-icon", 'url("' + icon + '")');
          }
        }
        const active = rows.find((s) => s.active) || rows[0];
        const next = active && { label: active.label, index: active.index, count: rows.length, btn: active.btn };
        setSection((old) => old?.btn === next?.btn && old?.index === next?.index &&
          old?.label === next?.label && old?.count === next?.count ? old : next);
      };
      sync();
      const observer = new MutationObserver(sync);
      observer.observe(navList, {
        childList: true, subtree: true, characterData: true,
        attributes: true, attributeFilter: ["aria-current", "class"],
      });
      return () => {
        observer.disconnect();
        for (const btn of navList.querySelectorAll("[data-ef-icon]")) {
          btn.removeAttribute("data-ef-icon");
          btn.style.removeProperty("--ef-gs-icon");
        }
      };
    }, [panelEl, navList, header, options]);

    // The host scroll viewport serves both of these non-overlapping clip targets.
    // Switch its binding only after the previous animation has been retired.
    useLayout(() => {
      if (!section || !nav || !header || !options) return;
      const entering = previous.current === null;
      const changed = previous.current !== section.btn;
      previous.current = section.btn;
      if (changed) section.btn.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      if (reduced || !changed) return;
      nav.setAttribute("data-ef-node", "Main/TabsPC");
      // Keep the progress track and close button stationary between sections.
      const topTarget = entering ? header : header.querySelector(".ef-gs-title-text");
      topTarget?.setAttribute("data-ef-node", "Main/TopNode");
      options.setAttribute("data-ef-node", entering ? "Main/ContentNode" : "Main/ContentNode/SettingListNode");
      const stop = controller.anim.playClip(panelEl, entering ? "gamesetting_in" : "gamesetting_change", {
        baseline: "end", speed: 1,
      });
      return () => {
        stop();
        nav.removeAttribute("data-ef-node");
        topTarget?.removeAttribute("data-ef-node");
        options.removeAttribute("data-ef-node");
      };
    }, [panelEl, nav, header, options, section?.btn, reduced]);

    if (!section || !nav || !header) return null;
    const zh = /[\u3400-\u9fff]/.test(nav.querySelector(".AnXs9G_navTitle")?.textContent || section.label);
    const position = String(section.index + 1).padStart(2, "0");
    const total = String(section.count).padStart(2, "0");
    const openWatch = returnHome;
    return h(React.Fragment, null,
      ReactDOM.createPortal(h("div", { className: "ef-gs-top-header" },
        h("h2", { className: "ef-gs-title-text" }, section.label),
        h("div", { className: "ef-gs-loadbar", "aria-hidden": "true" },
          h("span", null, position),
          h("div", { className: "ef-gs-loadbar-track" },
            h("div", { className: "ef-gs-loadbar-fill", style: { transform: "scaleX(" + ((section.index + 1) / section.count) + ")" } })),
          h("span", null, total))), header),
      ReactDOM.createPortal(h("div", { className: "ef-gs-sidebar-foot" },
        h("button", { type: "button", onClick: openWatch, title: zh ? "返回 Watch 菜单" : "Back to Watch" }, "WATCH")), nav));
  }

  const SettingsWatch = React.memo(makeWatchHubOverlay(React, controller));

  function SettingsSurface({ panel, cfg, busy, onWatchHomeChange }) {
    const initialSectionRef = React.useRef(undefined);
    if (initialSectionRef.current === undefined) {
      initialSectionRef.current = controller.consumePendingSection();
    }
    const [home, setHome] = React.useState(() => initialSectionRef.current === null);
    const [rows, setRows] = React.useState(() => readSectionsFromPanel(panel));
    // Keep the outgoing surface alive only for the compositor crossfade.
    const [cross, setCross] = React.useState(null);
    const homeRef = React.useRef(home);
    homeRef.current = home;
    const finishCross = React.useCallback(() => setCross(null), []);
    const goHome = React.useCallback(() => {
      if (home) return;
      if (cfg.motion !== "reduced") panel.setAttribute("data-ef-from-settings", "1");
      setCross(cfg.motion === "reduced" ? null : "watch");
      setHome(true);
    }, [home, cfg.motion, panel]);

    const restoreSurface = React.useCallback(() => {
      if (typeof document === "undefined") return;
      if (cfg.motion === "reduced" || typeof requestAnimationFrame !== "function") {
        document.body?.removeAttribute("data-ef-surface-open");
      } else {
        requestAnimationFrame(() => document.body?.removeAttribute("data-ef-surface-open"));
      }
    }, [cfg.motion]);

    const close = React.useCallback(() => {
      restoreSurface();
      panel.querySelector(".AnXs9G_close")?.click();
    }, [panel, restoreSurface]);

    const select = React.useCallback((label) => {
      const list = readSectionsFromPanel(panel);
      const target = (label && matchSettingSection(list, label)) || list.find((r) => r.active) || list[0];
      if (!target) return;
      if (!target.active) target.btn.click();
      panel.removeAttribute("data-ef-from-settings");
      if (homeRef.current) setCross(cfg.motion === "reduced" ? null : "settings");
      setHome(false);
    }, [panel, cfg.motion]);

    React.useEffect(() => () => {
      panel.removeAttribute("data-ef-from-settings");
      restoreSurface();
    }, [panel, restoreSurface]);

    useLayout(() => {
      panel.toggleAttribute("data-ef-mixing", !!cross);
      const layers = panel.querySelectorAll(":scope > .AnXs9G_nav, :scope > .AnXs9G_content");
      for (const el of layers) el.inert = home;
      return () => {
        panel.removeAttribute("data-ef-mixing");
        for (const el of layers) el.inert = false;
      };
    }, [panel, home, cross]);

    useLayout(() => {
      const nav = panel.querySelector(".AnXs9G_navList");
      if (!nav) return;
      const refresh = () => setRows(readSectionsFromPanel(panel));
      const observer = new MutationObserver(refresh);
      observer.observe(nav, { childList: true, subtree: true, characterData: true });
      return () => observer.disconnect();
    }, [panel]);
    useLayout(() => {
      if (initialSectionRef.current === null) return;
      const list = readSectionsFromPanel(panel);
      if (!list.length) return;
      const pending = initialSectionRef.current;
      initialSectionRef.current = null;
      const target = (pending && matchSettingSection(list, pending)) || list.find((r) => r.active) || list[0];
      if (target && !target.active) target.btn.click();
    }, [panel, rows]);

    useLayout(() => {
      panel.toggleAttribute("data-ef-watch-home", home);
      if (!home && typeof document !== "undefined" && document.body) {
        document.body.setAttribute("data-ef-surface-open", "1");
      }
      onWatchHomeChange?.(home);
      const toggle = () => {
        if (home) panel.querySelector(".ef-wpc-overlay")?.dispatchEvent(new Event("ef-request-close"));
        else goHome();
      };
      const openSection = (e) => {
        controller.consumePendingSection();
        initialSectionRef.current = null;
        select(typeof e?.detail === "string" && e.detail ? e.detail : undefined);
      };
      const escape = (e) => {
        if (home || e.key !== "Escape" || e.defaultPrevented || e.isComposing ||
            !panel.contains(document.activeElement) ||
            document.querySelector('[role="menu"],[role="listbox"],[role="dialog"]:not([data-shortcut-modal="settings"])')) return;
        e.preventDefault();
        e.stopPropagation();
        goHome();
      };
      if (!home) panel.querySelector('.AnXs9G_navCell[aria-current="true"]')?.focus({preventScroll:true});
      panel.addEventListener("ef-toggle-watch", toggle);
      panel.addEventListener("ef-open-section", openSection);
      window.addEventListener("keydown", escape, true);
      return () => {
        panel.removeAttribute("data-ef-watch-home");
        onWatchHomeChange?.(false);
        panel.removeEventListener("ef-toggle-watch", toggle);
        panel.removeEventListener("ef-open-section", openSection);
        window.removeEventListener("keydown", escape, true);
      };
    }, [home, panel, goHome, select, onWatchHomeChange]);
    return h(React.Fragment, null,
      (home || cross) && ReactDOM.createPortal(h(SettingsWatch, {
        open: true, onClose: close, busy, sections: rows, onSection: select,
        hostPanel: panel, cross, finishCross,
      }), panel),
      (!home || cross) && h(GameSettingSidebar, { panelEl: panel, cfg, returnHome: goHome }));
  }

  function RadialSettingsBridge({ busy, onWatchHomeChange }) {
    const [cfg, setCfg] = React.useState(() => controller.getConfig());
    const [panelState, setPanelState] = React.useState({ el: null, key: 0 });
    const panelSeqRef = React.useRef(0);
    const active = !!(cfg.enabled && cfg.radialSettings && ReactDOM?.createPortal);
    React.useEffect(() => controller.subscribe((next) => {
      setCfg((old) => old.enabled === next.enabled && old.radialSettings === next.radialSettings &&
        old.preset === next.preset && old.motion === next.motion ? old : next);
    }), []);

    useLayout(() => {
      if (!active || typeof document === "undefined" || !document.body) return;
      let current = null;
      let overlay = null;
      const detach = () => {
        current?.removeAttribute("data-ef-watch-home");
        current?.removeAttribute("data-ef-radial-open");
        overlay?.removeAttribute("data-ef-radial-open");
        current = overlay = null;
      };
      const attach = (el) => {
        if (el === current) return;
        detach();
        current = el;
        overlay = el?.closest(".AnXs9G_overlay") || null;
        current?.setAttribute("data-ef-radial-open", "1");
        current?.setAttribute("data-ef-watch-home", "");
        overlay?.setAttribute("data-ef-radial-open", "1");
        setPanelState(el ? { el, key: ++panelSeqRef.current } : { el: null, key: panelSeqRef.current });
      };
      // DSH portals its settings overlay directly to body. Streaming chat text,
      // the Watch tree and slider edits never reach this observer.
      const observer = new MutationObserver((records) => {
        if (current?.isConnected) return;
        for (const record of records) {
          for (const child of record.addedNodes) {
            if (child.nodeType !== 1 || !child.isConnected || !child.matches(".AnXs9G_overlay")) continue;
            const mounted = child.querySelector(panelSelector);
            if (mounted) return attach(mounted);
          }
        }
        if (current) attach(null);
      });
      observer.observe(document.body, { childList: true });
      const existing = document.querySelector(panelSelector);
      if (existing) attach(existing);
      else setPanelState({ el: null, key: panelSeqRef.current });
      return () => {
        observer.disconnect();
        detach();
      };
    }, [active]);

    if (!active || !panelState.el?.isConnected) return null;
    return h(SettingsSurface, { key: panelState.key, panel: panelState.el, cfg, busy, onWatchHomeChange });
  }

  RadialSettingsBridge.displayName = "EndfieldRadialSettingsBridge";
  return RadialSettingsBridge;
}



let cachedWatchScene = null;
let watchScenePromise = null;


// Warm the large, frequently reused textures one at a time while the desktop
// is idle. Neither startup nor opening the Watch waits for decoding to finish.
const warmedImages = new Map();

function warmWatchTextures() {
  if (typeof window === "undefined" || !window.requestIdleCallback || typeof Image !== "function") return;
  if (typeof navigator !== "undefined" && navigator.connection?.saveData) return;
  const urls = [
    "/endfield-theme/assets/img/bg_hud_settings_panel.png",
    "/endfield-theme/assets/watch_sprites/region_map_mask.png",
    "/endfield-theme/assets/img/bg_loading_dijiang_1.png",
    "/endfield-theme/assets/watch_sprites/ui_main_loop_bg.png",
    "/endfield-theme/assets/watch_sprites/ui_mid_ring.png",
    "/endfield-theme/assets/watch_sprites/ui_out_ring.png",
    "/endfield-theme/assets/watch_sprites/watch_deco_ring.png",
    "/endfield-theme/assets/watch_sprites/business_card_topic_normal_1.png",
    "/endfield-theme/assets/img/common_deco_contour.png",
  ];
  const next = () => {
    while (urls.length && warmedImages.has(urls[0])) urls.shift();
    if (!urls.length || !document.body?.hasAttribute("data-ef-enabled")) return;
    const url = urls.shift();
    const img = new Image();
    img.decoding = "async";
    img.fetchPriority = "low";
    img.src = url;
    warmedImages.set(url, img);
    const scheduleNext = () => {
      if (urls.length) window.requestIdleCallback(next);
    };
    if (typeof img.decode === "function") {
      img.decode().catch(() => {}).finally(scheduleNext);
    } else {
      img.onload = img.onerror = () => {
        img.onload = img.onerror = null;
        scheduleNext();
      };
    }
  };
  window.requestIdleCallback(next);
}

export function preloadWatchScene() {
  if (cachedWatchScene) return Promise.resolve(cachedWatchScene);
  if (watchScenePromise) return watchScenePromise;
  if (typeof fetch !== "function") return Promise.resolve(null);
  watchScenePromise = fetch("/endfield-theme/assets/prefabs/watch-panel-pc.json", { cache: "force-cache" })
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (data && data.root) {
        cachedWatchScene = data;
        warmWatchTextures();
        preloadWatchPlanet();
      }
      return cachedWatchScene;
    })
    .catch(() => null)
    .finally(() => { watchScenePromise = null; });
  return watchScenePromise;
}

const loadWatchScene = preloadWatchScene;

const RIGHT_CELL_PATHS = [
  "Content/WatchNode/canvas_watch/RightBottomNode/ScrollView/Viewport/ScrollViewContent/RightBotton/Group1/AdventureBookBtnShadow",
  "Content/WatchNode/canvas_watch/RightBottomNode/ScrollView/Viewport/ScrollViewContent/RightBotton/Group1/BattlePassShadow",
  "Content/WatchNode/canvas_watch/RightBottomNode/ScrollView/Viewport/ScrollViewContent/RightBotton/Group2/DomainBtnShadow",
  "Content/WatchNode/canvas_watch/RightBottomNode/ScrollView/Viewport/ScrollViewContent/RightBotton/Group2/FriendBtn1Shadow",
  "Content/WatchNode/canvas_watch/RightBottomNode/ScrollView/Viewport/ScrollViewContent/RightBotton/Group3/EquipBtnShadow",
  "Content/WatchNode/canvas_watch/RightBottomNode/ScrollView/Viewport/ScrollViewContent/RightBotton/Group3/CharfomationBtnNode",
  "Content/WatchNode/canvas_watch/RightBottomNode/ScrollView/Viewport/ScrollViewContent/RightBotton/Group4/WikiBtnShadow",
  "Content/WatchNode/canvas_watch/RightBottomNode/ScrollView/Viewport/ScrollViewContent/RightBotton/Group4/ValuablesBtnShadow",
  "Content/WatchNode/canvas_watch/RightBottomNode/ScrollView/Viewport/ScrollViewContent/RightBotton/Group5/StarShopBtnShadow",
  "Content/WatchNode/canvas_watch/RightBottomNode/ScrollView/Viewport/ScrollViewContent/RightBotton/Group5/NarrateBtnShadow",
  "Content/WatchNode/canvas_watch/RightBottomNode/ScrollView/Viewport/ScrollViewContent/RightBotton/Group6/BackPackBtnShadow",
  "Content/WatchNode/canvas_watch/RightBottomNode/ScrollView/Viewport/ScrollViewContent/RightBotton/Group6/AchievementBtn2Shadow",
  "Content/WatchNode/canvas_watch/RightBottomNode/ScrollView/Viewport/ScrollViewContent/RightBotton/Group7/GemEnhanceBtnShadow",
  "Content/WatchNode/canvas_watch/RightBottomNode/ScrollView/Viewport/ScrollViewContent/RightBotton/Group7/MissionBtnShadow",
  "Content/WatchNode/canvas_watch/RightBottomNode/ScrollView/Viewport/ScrollViewContent/RightBotton/Group8/MapBtnShadow",
  "Content/WatchNode/canvas_watch/RightBottomNode/ScrollView/Viewport/ScrollViewContent/RightBotton/Group8/SNSBtnShadow",
  "Content/WatchNode/canvas_watch/RightBottomNode/ScrollView/Viewport/ScrollViewContent/RightBotton/Group9/QuestionnaireBtnShadow",
  "Content/WatchNode/canvas_watch/RightBottomNode/ScrollView/Viewport/ScrollViewContent/RightBotton/Group9/GameToolShadow",
];


// The final four groups in the Prefab sit beyond its mask. As the user
// scrolls, sample the first five groups' authored center points so every
// visible row follows the Watch rim. No animation loop or layout reads.
function makeWatchArc(scene) {
  let root = scene?.root;
  for (const key of ["Content", "WatchNode", "canvas_watch", "RightBottomNode",
                     "ScrollView", "Viewport", "ScrollViewContent", "RightBotton"]) {
    root = root?.children?.find((child) => child.name === key);
  }
  if (!root?.rect) return null;
  const points = root.children.filter((child) => /^Group[1-9]$/.test(child.name)).map(({ rect }) => ({
    x: rect.anchoredPos[0] - rect.pivot[0] * rect.sizeDelta[0],
    y: -rect.anchoredPos[1],
  }));
  if (points.length !== 9) return null;
  const scale = root.rect.scale[1] || 1;
  const initialX = (i) => points[Math.min(i, 4)].x;
  let rows = null;
  let rafId = null;
  let pendingViewport = null;
  const prevOffsets = new Float32Array(9);
  prevOffsets.fill(NaN);

  const flush = () => {
    rafId = null;
    const viewport = pendingViewport;
    if (!viewport || !viewport.isConnected) return;
    if (!rows || !rows[0]?.isConnected) {
      rows = viewport.querySelectorAll(".ef-ugui-watch-row");
      prevOffsets.fill(NaN);
    }
    const distance = viewport.scrollTop / scale;
    for (let i = 0; i < rows.length; i++) {
      const y = points[i].y - distance;
      let next = 1;
      while (next < 4 && points[next].y < y) next++;
      const a = points[next - 1], b = points[next];
      const t = Math.max(0, Math.min(1, (y - a.y) / (b.y - a.y)));
      const offset = a.x + (b.x - a.x) * t - initialX(i);
      if (Math.abs(offset - prevOffsets[i]) < 0.25) continue;
      prevOffsets[i] = offset;
      rows[i].style.transform = Math.abs(offset) > 0.2 ? "translate3d(" + offset.toFixed(1) + "px, 0, 0)" : "";
    }
  };

  const follow = (e) => {
    pendingViewport = e.currentTarget;
    if (rafId === null) {
      rafId = typeof requestAnimationFrame === "function" ? requestAnimationFrame(flush) : (flush(), null);
    }
  };

  const cancel = () => {
    if (rafId !== null && typeof cancelAnimationFrame === "function") cancelAnimationFrame(rafId);
    rafId = null;
    pendingViewport = null;
  };

  return { initialX, follow, cancel };
}

export function makeWatchHubOverlay(React, controller) {
  const h = React.createElement;
  const { UguiSceneViewport } = makeUguiRenderer(React);
  const useWatchLayout = React.useLayoutEffect || React.useEffect;

  function LiveClock() {
    const [clock, setClock] = React.useState(() => formatClock());
    React.useEffect(() => {
      const id = window.setInterval(() => setClock(formatClock()), 1000);
      return () => window.clearInterval(id);
    }, []);
    return h("span", { className: "ef-ugui-banner-clock" }, clock);
  }

  const WatchMap = makeWatchMap(React, LiveClock);

  function WatchHubOverlay({ open, onClose, busy = false, sections, onSection, hostPanel, cross, finishCross }) {
    const [cfg, setCfg] = React.useState(() => controller.getConfig());
    const [mounted, setMounted] = React.useState(false);
    const [scene, setScene] = React.useState(() => cachedWatchScene);
    const [panels, setPanels] = React.useState([]);
    const [rightMode, setRightMode] = React.useState("settings");
    const [convoTitle, setConvoTitle] = React.useState("PRTS 枢纽终端");
    const [opName, setOpName] = React.useState("管理员");
    const [opAvatar, setOpAvatar] = React.useState("");
    const [avatarFailed, setAvatarFailed] = React.useState(false);
    const [recentSessions, setRecentSessions] = React.useState([]);
    const mapRef = React.useRef(null);
    const stageRef = React.useRef(null);
    const backdropRef = React.useRef(null);
    const bgImgRef = React.useRef(null);
    const backdropAnimsRef = React.useRef([]);
    const openRafRef = React.useRef(null);
    const openDelayTimerRef = React.useRef(null);
    const closingRef = React.useRef(false);
    const stopAnimRef = React.useRef(null);
    const closeTimerRef = React.useRef(null);
    const mountedRef = React.useRef(false);
    mountedRef.current = mounted;


    const dialogRef = React.useRef(null);
    const closeRef = React.useRef(onClose);
    const focusRef = React.useRef(null);
    const [loadFailed, setLoadFailed] = React.useState(false);
    const [retry, setRetry] = React.useState(0);
    const [page, setPage] = React.useState(0);
    const [toast, setToast] = React.useState("");
    const toastTimerRef = React.useRef(null);
    const prefersStill = cfg.motion === "reduced";
    closeRef.current = onClose;

    const showToast = React.useCallback((msg) => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      setToast(msg);
      toastTimerRef.current = window.setTimeout(() => {
        toastTimerRef.current = null;
        setToast("");
      }, 1600);
    }, []);
    React.useEffect(() => () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    }, []);

    React.useEffect(() => controller.subscribe(setCfg), []);

    const cancelBackdropAnims = React.useCallback(() => {
      for (const a of backdropAnimsRef.current) {
        try { a.cancel(); } catch {}
      }
      backdropAnimsRef.current.length = 0;
    }, []);

    const stopPlayback = React.useCallback(() => {
      if (openRafRef.current !== null && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(openRafRef.current);
        openRafRef.current = null;
      }
      if (openDelayTimerRef.current !== null) {
        window.clearTimeout(openDelayTimerRef.current);
        openDelayTimerRef.current = null;
      }
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
      const stop = stopAnimRef.current;
      stopAnimRef.current = null;
      if (stop) stop();
      cancelBackdropAnims();
    }, [cancelBackdropAnims]);

    const requestClose = React.useCallback((afterFn) => {
      if (closingRef.current || !mountedRef.current) return;
      closingRef.current = true;
      stopPlayback();
      controller.audio.play("close");
      const finishClose = () => {
        if (!closingRef.current) return;
        closingRef.current = false;
        if (closeTimerRef.current !== null) {
          window.clearTimeout(closeTimerRef.current);
          closeTimerRef.current = null;
        }
        // Hide the overlay synchronously BEFORE unmounting or clearing state,
        // and never cancel fill:"forwards" watch_out WAAPI effects while still painted!
        if (dialogRef.current) {
          dialogRef.current.style.opacity = "0";
          dialogRef.current.style.visibility = "hidden";
          dialogRef.current.style.pointerEvents = "none";
        }
        mountedRef.current = false;
        setMounted(false);
        closeRef.current();
        // Trigger the unobstructed 680ms workspace return animation AFTER Watch finishes closing.
        if (typeof document !== "undefined") {
          if (controller.getConfig().motion === "reduced" || typeof requestAnimationFrame !== "function") {
            document.body?.removeAttribute("data-ef-surface-open");
          } else {
            requestAnimationFrame(() => document.body?.removeAttribute("data-ef-surface-open"));
          }
        }
        if (focusRef.current?.isConnected) focusRef.current.focus?.({ preventScroll: true });
        focusRef.current = null;
        if (typeof afterFn === "function") afterFn();
      };
      if (controller.getConfig().motion === "reduced" || !stageRef.current) {
        finishClose();
        return;
      }
      const outMs = 320;
      if (backdropRef.current?.animate) {
        try {
          backdropAnimsRef.current.push(
            backdropRef.current.animate(
              [{ opacity: 1 }, { opacity: 0 }],
              { duration: outMs, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" },
            ),
          );
        } catch {}
      }
      if (bgImgRef.current?.animate) {
        try {
          backdropAnimsRef.current.push(
            bgImgRef.current.animate(
              [{ transform: "scale(1) translateZ(0)" }, { transform: "scale(1.06) translateZ(0)" }],
              { duration: outMs, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" },
            ),
          );
        } catch {}
      }
      closeTimerRef.current = window.setTimeout(finishClose, 420);
      stopAnimRef.current = controller.anim.playClip(stageRef.current, "watch_out", {
        baseline: "start", speed: 1, keepFinalStyle: true, onComplete: finishClose,
      });
    }, [stopPlayback, hostPanel]);

    // Keep the external toggle, the in-scene close buttons and rapid reopens
    // on one state machine. Changing settings must not re-open the overlay.
    useWatchLayout(() => {
      if (!open || !cfg.enabled) {
        if (mountedRef.current) requestClose();
        return;
      }
      stopPlayback();
      closingRef.current = false;
      if (!mountedRef.current && !onSection) focusRef.current = document.activeElement;
      setMounted(true);
      setPanels(readSidebarPanels());
      setRecentSessions(readWatchSessions(controller.getWatchServices()));
      setConvoTitle(readConversationTitle());
      const prof = readOperatorProfile();
      setOpName(prof.name);
      setOpAvatar(prof.avatarUrl);
      setAvatarFailed(false);
      setPage(0);
      controller.audio.play("open");
      const onKey = (e) => {
        if (dialogRef.current?.inert) return;
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          requestClose();
        } else if (e.key === "Tab" && dialogRef.current) {
          const targets = dialogRef.current.querySelectorAll('button:not([disabled]), [role="button"][tabindex="0"]');
          if (!targets.length) { e.preventDefault(); return; }
          const first = targets[0], last = targets[targets.length - 1];
          const current = document.activeElement;
          if (current === dialogRef.current || !dialogRef.current.contains(current) ||
              (e.shiftKey ? current === first : current === last)) {
            e.preventDefault();
            (e.shiftKey ? last : first).focus();
          }
        }
      };
      window.addEventListener("keydown", onKey, true);
      return () => window.removeEventListener("keydown", onKey, true);
    }, [open, cfg.enabled, requestClose, stopPlayback]);

    React.useEffect(() => {
      if (!open || !cfg.enabled || scene) return;
      let cancelled = false;
      setLoadFailed(false);
      loadWatchScene().then((data) => {
        if (cancelled) return;
        if (data) setScene(data);
        else setLoadFailed(true);
      });
      return () => { cancelled = true; };
    }, [open, cfg.enabled, scene, retry]);

    useWatchLayout(() => {
      const dialog = dialogRef.current;
      if (!mounted || !dialog) return;
      dialog.focus({ preventScroll: true });
      const close = () => requestClose();
      dialog.addEventListener("ef-request-close", close);
      return () => dialog.removeEventListener("ef-request-close", close);
    }, [mounted, requestClose]);

    // Stagger conversation slow-fade (200ms lead-in) before crisp 1.0x watch_in01
    // so the previous screen visibly disappears before Watch expands.
    useWatchLayout(() => {
      if (!mounted || !open || !scene || !stageRef.current || closingRef.current) return;
      const dialog = dialogRef.current;
      if (dialog) {
        dialog.style.visibility = "";
        dialog.style.pointerEvents = "";
      }
      if (prefersStill) {
        if (dialog) dialog.style.opacity = "1";
        if (typeof document !== "undefined") document.body?.setAttribute("data-ef-surface-open", "1");
        return;
      }
      if (dialog) dialog.style.opacity = "0";
      if (typeof document !== "undefined") document.body?.setAttribute("data-ef-surface-open", "1");
      const fromSettings = !!hostPanel?.hasAttribute("data-ef-from-settings");
      if (fromSettings) hostPanel.removeAttribute("data-ef-from-settings");
      let active = true;
      const launch = () => {
        openRafRef.current = null;
        if (!active || closingRef.current || !stageRef.current) return;
        if (dialog) dialog.style.opacity = "1";
        cancelBackdropAnims();
        if (!fromSettings && backdropRef.current?.animate) {
          try {
            backdropAnimsRef.current.push(
              backdropRef.current.animate(
                [{ opacity: 0 }, { opacity: 1 }],
                { duration: 420, easing: "cubic-bezier(0.16, 0.88, 0.24, 1)", fill: "both" },
              ),
            );
          } catch {}
        }
        if (!fromSettings && bgImgRef.current?.animate) {
          try {
            backdropAnimsRef.current.push(
              bgImgRef.current.animate(
                [{ opacity: 0.12, transform: "scale(1.06) translateZ(0)" }, { opacity: 1, transform: "scale(1) translateZ(0)" }],
                { duration: 520, easing: "cubic-bezier(0.16, 0.88, 0.24, 1)", fill: "both" },
              ),
            );
          } catch {}
        }
        mapRef.current?.deploy();
        stopAnimRef.current = controller.anim.playClip(stageRef.current, "watch_in01", {
          baseline: "end",
          speed: 1.0,
          onComplete: () => {
            if (!active || closingRef.current || !stageRef.current) return;
            stopAnimRef.current = controller.anim.playClip(stageRef.current, "watch_loop", {
              loop: true, baseline: "start",
            });
          },
        });
      };
      const scheduleLaunch = () => {
        openDelayTimerRef.current = null;
        if (!active || closingRef.current) return;
        openRafRef.current = typeof requestAnimationFrame === "function" ? requestAnimationFrame(launch) : (launch(), null);
      };
      if (fromSettings) {
        scheduleLaunch();
      } else {
        openDelayTimerRef.current = window.setTimeout(scheduleLaunch, 200);
      }
      return () => {
        active = false;
        if (!closingRef.current) stopPlayback();
      };
    }, [mounted, open, scene, prefersStill, hostPanel, stopPlayback, cancelBackdropAnims]);

    useWatchLayout(() => () => {
      closingRef.current = false;
      stopPlayback();
      if (!hostPanel && typeof document !== "undefined") document.body?.removeAttribute("data-ef-surface-open");
    }, [stopPlayback, hostPanel]);

    const interrupted = React.useRef(null);
    useWatchLayout(() => {
      const layer = dialogRef.current;
      if (!cross || !mounted || !layer || (!scene && !loadFailed)) return;
      const incoming = cross === "watch";
      layer.inert = !incoming;
      if (prefersStill || !layer.animate) {
        layer.style.opacity = incoming ? "1" : "0";
        finishCross();
        return;
      }
      // Composite the outgoing frame once. Leave the workspace and the
      // settings entrance clip running independently underneath it.
      const paused = incoming ? [] : (stageRef.current?.getAnimations?.({subtree:true}) || [])
        .filter(a => a.playState === "running" && a.effect?.getTiming().iterations === Infinity);
      for (const anim of paused) anim.pause();
      if (!incoming) mapRef.current?.suspend(true);
      if (incoming) layer.focus({preventScroll:true});
      const from = interrupted.current ?? (incoming ? 0 : 1);
      interrupted.current = null;
      const to = incoming ? 1 : 0;
      const fade = layer.animate([{opacity:from}, {opacity:to}], {
        duration: Math.max(90, Math.abs(to-from)*(incoming ? 260 : 220)),
        easing: "cubic-bezier(.3,0,.22,1)", fill:"both",
      });
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        layer.style.opacity = String(to);
        finishCross();
      };
      fade.onfinish = finish;
      const fallback = setTimeout(finish, 390);
      return () => {
        clearTimeout(fallback);
        if (!done) {
          interrupted.current = Number(getComputedStyle(layer).opacity);
          for (const anim of paused) if (anim.playState === "paused") anim.play();
          if (!incoming) mapRef.current?.suspend(false);
        }
        fade.onfinish = null;
        fade.cancel();
        layer.inert = false;
      };
    }, [cross, finishCross, mounted, scene, loadFailed, prefersStill]);

    const prevViewRef = React.useRef(null);
    useWatchLayout(() => {
      const scroll = stageRef.current?.querySelector(".ef-ugui-scroll");
      const viewKey = rightMode + ":" + page;
      const changed = prevViewRef.current !== null && prevViewRef.current !== viewKey;
      prevViewRef.current = viewKey;
      if (!scroll) return;
      scroll.scrollTop = 0;
      if (!changed || prefersStill || !scroll.animate) return;
      const effect = scroll.animate([{ opacity: .4, translate: "10px 0" }, { opacity: 1, translate: "0 0" }],
        { duration: 165, easing: "cubic-bezier(.2,.75,.25,1)" });
      return () => effect.cancel();
    }, [rightMode, page, prefersStill]);

    const selectRightMode = React.useCallback((nextMode) => {
      setPage(0);
      setRightMode(nextMode);
    }, []);

    const runAfterClose = React.useCallback((fn) => {
      if (typeof fn !== "function") return;
      if (typeof requestAnimationFrame !== "function") {
        window.setTimeout(fn, 16);
        return;
      }
      let tries = 0;
      const waitModalGone = () => {
        const stillThere = typeof document !== "undefined" && !!document.querySelector(".AnXs9G_overlay");
        if (stillThere && tries < 12) {
          tries++;
          requestAnimationFrame(waitModalGone);
          return;
        }
        requestAnimationFrame(() => fn());
      };
      requestAnimationFrame(waitModalGone);
    }, []);

    const navigateSession = React.useCallback((site) => {
      if (closingRef.current) return;
      controller.audio.play("click");
      mapRef.current?.flyTo(site);
      requestClose(() => runAfterClose(() => openWatchSession(controller.getWatchServices(), site.id)));
    }, [requestClose, runAfterClose]);

    const triggerNewSession = React.useCallback(() => {
      requestClose(() => {
        runAfterClose(() => controller.triggerNewSessionCommand());
      });
    }, [requestClose, runAfterClose]);

    const openWatchSettings = React.useCallback(
      (targetLabel) => {
        if (closingRef.current) return;
        if (onSection) {
          onSection(targetLabel);
        } else {
          requestClose(() => runAfterClose(() => controller.openSettings(targetLabel)));
        }
      },
      [requestClose, runAfterClose, onSection],
    );

    const cyclePreset = React.useCallback(() => {
      const order = ["follow", "dark", "light"];
      const next = order[(order.indexOf(cfg.preset) + 1) % order.length];
      controller.updateConfig({ preset: next });
      showToast("界面配色 · " + (PRESET_LABEL[next] || next));
    }, [cfg.preset, showToast]);

    const cycleMotion = React.useCallback(() => {
      const order = ["extreme", "standard", "reduced"];
      const next = order[(order.indexOf(cfg.motion) + 1) % order.length];
      controller.updateConfig({ motion: next });
      showToast("动态效果 · " + (next === "extreme" ? "完整" : next === "standard" ? "标准" : "精简"));
    }, [cfg.motion, showToast]);

    const toggleSfx = React.useCallback(() => {
      const next = !cfg.sfxEnabled;
      controller.updateConfig({ sfxEnabled: next });
      showToast(next ? "界面音效 · 已开启" : "界面音效 · 已关闭");
    }, [cfg.sfxEnabled, showToast]);

    const arc = React.useMemo(() => makeWatchArc(scene), [scene]);
    React.useEffect(() => () => arc?.cancel?.(), [arc]);

    const { bindings, forceActivePaths, hidePaths } = React.useMemo(() => {
      const panelGridItems = panels.map((p, i) => ({
        label: p.label,
        icon: "mission_icon.png",
        spriteUrl: resolveWatchTileIcon(p.label, i),
        onClick: () => requestClose(() => runAfterClose(() => {
          const liveBtn = p.btn?.isConnected
            ? p.btn
            : (readSidebarPanels().find((x) => x.label === p.label || x.index === p.index)?.btn || null);
          if (liveBtn instanceof HTMLElement) liveBtn.click();
        })),
      }));

      const settingGridItems = (sections ? sections.map((row) => row.label) : watchSettingLabels).map((lbl, i) => ({
        label: lbl,
        icon: RIGHT_TILE_ICONS[i % RIGHT_TILE_ICONS.length].split("/").pop(),
        spriteUrl: resolveSettingIconUrl(lbl, i),
        onClick: () => openWatchSettings(lbl),
      }));

      const rowRoot = "Content/WatchNode/canvas_watch/RightBottomNode/ScrollView/Viewport/ScrollViewContent/RightBotton";
      const allItems = rightMode === "panels" ? panelGridItems : settingGridItems;
      const pageSize = RIGHT_CELL_PATHS.length;
      const pageCount = Math.ceil(allItems.length / pageSize);
      const currentPage = Math.min(page, Math.max(0, pageCount - 1));
      const rightItems = allItems.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
      const rowCount = Math.ceil(rightItems.length / 2);
      const tileTitle = rightMode === "panels" ? "功能面板" : "设置分区";

      const b = {
        "Content/WatchNode": { className: "ef-ugui-gpu" },
        "Content/WatchNode/Map": { zIndex: 1 },
        "Content/WatchNode/Watch_Dot": { zIndex: 2 },
        "Content/WatchNode/canvas_watch": { zIndex: 3 },
        "Content/WatchNode/EndfieldLogo": { zIndex: 4, className: "ef-ugui-gpu", rotZOverride: 0 },
        "Content/WatchNode/Map/RegionRoot/TerrainBackGround": { styleOverride: { opacity: 0.6 } },
        "Content/WatchNode/canvas_watch/MiddleDecoNode/OutRingNode": { className: "ef-ugui-gpu", rotZOverride: 0 },
        "Content/WatchNode/canvas_watch/MiddleDecoNode/MainRingNode": { className: "ef-ugui-gpu" },
        "Content/WatchNode/canvas_watch/MiddleDecoNode/YellowRingNode": { className: "ef-ugui-gpu" },
        "Content/WatchNode/canvas_watch/MiddleDecoNode/BlueRingNode": { className: "ef-ugui-gpu", rotZOverride: 0 },
        "Content/WatchNode/canvas_watch/MiddleDecoNode/TriagleNode": { className: "ef-ugui-gpu", rotZOverride: 0 },
        "Content/WatchNode/canvas_watch/MiddleDecoNode/YellowLineNode": { rotZOverride: 0 },
        "Content/WatchNode/canvas_watch/MiddleDecoNode/MeshNode": { className: "ef-ugui-gpu", rotZOverride: 0 },
        "Content/WatchNode/canvas_watch/MiddleDecoNode/DecoOut": { className: "ef-ugui-gpu" },
        "Content/WatchNode/canvas_watch/MiddleDecoNode/MiddleRing01": { mirrorPlane: true, styleOverride: { opacity: 0.9 } },
        "Content/WatchNode/canvas_watch/LeftBottomNode/LeftBottomNode01": { className: "ef-ugui-gpu" },
        "Content/WatchNode/canvas_watch/RightBottomNode/BannerNode": { className: "ef-ugui-gpu" },
        // RawImage bindings use the material tints from the Prefab. The
        // incoming m_Color.a tracks finish on those exact alpha values.
        "Content/WatchNode/canvas_watch/MiddleDecoNode/OutRingNode/OutRing": {
          spriteOverride: "ui_out_ring.png",
        },
        "Content/WatchNode/canvas_watch/MiddleDecoNode/MainRingNode/MainRing": {
          spriteOverride: "ui_main_loop_bg.png",
        },
        "Content/WatchNode/canvas_watch/MiddleDecoNode/YellowRingNode/YellowRing": {
          spriteOverride: "ui_mid_ring.png",
          noMaskTint: true,
          imgFilter: "sepia(1) saturate(6) hue-rotate(-5deg)",
        },
        "Content/WatchNode/canvas_watch/MiddleDecoNode/BlueRingNode/Mid_Blue": {
          spriteOverride: "watch_deco_ring.png",
          noMaskTint: true,
          imgFilter: "sepia(1) saturate(4) hue-rotate(155deg)",
        },
        "Content/WatchNode/canvas_watch/HudBgShdow": { hideSelfImage: true },
        "Content/WatchNode/canvas_watch/FullScreenCloseBtn": {
          // Empty viewport clicks still close Watch. Leave the dial accessible.
          zIndex: 0, className: "ef-ugui-backdrop", styleOverride: { pointerEvents: "none" },
        },
        "Content/WatchNode/canvas_watch/CloseButtonNode": {
          zIndex: 7, label: "关闭 Watch（Esc）", onClick: () => requestClose(),
        },
        "Content/WatchNode/canvas_watch/TopLeftBtnNode": { zIndex: 6 },
        "Content/WatchNode/canvas_watch/TopLeftBtnNode/TopLeftBtn1": {
          label: cfg.sfxEnabled ? "关闭界面音效" : "打开界面音效",
          styleOverride: { opacity: cfg.sfxEnabled ? 1 : 0.65 },
          onClick: toggleSfx,
        },
        "Content/WatchNode/canvas_watch/TopLeftBtnNode/TopLeftBtn1/btn_1Node/btn/Shadow": {
          spriteUrl: cfg.sfxEnabled ? "/endfield-theme/assets/img/audio_normal.png" : "/endfield-theme/assets/img/audio_mute.png",
          preserveAspect: true,
        },
        "Content/WatchNode/canvas_watch/TopLeftBtnNode/TopLeftBtn1/btn_1Node/btn/Icon": {
          spriteUrl: cfg.sfxEnabled ? "/endfield-theme/assets/img/audio_normal.png" : "/endfield-theme/assets/img/audio_mute.png",
          preserveAspect: true,
        },
        "Content/WatchNode/canvas_watch/TopLeftBtnNode/TopLeftBtn3": {
          label: "动态效果 · " + (cfg.motion === "extreme" ? "完整" : cfg.motion === "standard" ? "标准" : "精简"),
          styleOverride: { opacity: cfg.motion === "reduced" ? 0.45 : cfg.motion === "standard" ? 0.78 : 1 },
          onClick: cycleMotion,
        },
        "Content/WatchNode/canvas_watch/TopLeftBtnNode/TopLeftBtn3/btn_3Node/btn/Shadow": {
          spriteOverride: "gem_enhance_icon.png",
          preserveAspect: true,
        },
        "Content/WatchNode/canvas_watch/TopLeftBtnNode/TopLeftBtn3/btn_3Node/btn/Icon": {
          spriteOverride: "gem_enhance_icon.png",
          preserveAspect: true,
        },
        "Content/WatchNode/canvas_watch/TopLeftBtnNode/TopLeftBtn4": {
          label: "系统设置", onClick: () => openWatchSettings(),
        },
        "Content/WatchNode/canvas_watch/LeftBottomNode/QuitBtnNode": { zIndex: 6 },
        "Content/WatchNode/canvas_watch/LeftBottomNode/QuitBtnNode/QuitBtn": {
          label: "停用主题并恢复原生界面", onClick: () => requestClose(() => controller.updateConfig({ enabled: false })),
        },
        "Content/WatchNode/canvas_watch/LeftBottomNode/LeftBottomNode01/CharInfoBtnNode": {
          label: "新会话", onClick: triggerNewSession,
        },
        "Content/WatchNode/canvas_watch/LeftBottomNode/LeftBottomNode01/CharInfoBtnNode/CharInfoBtnShadow/Btn/Icon": {
          spriteOverride: "sns_icon.png",
          preserveAspect: true,
        },
        "Content/WatchNode/canvas_watch/LeftBottomNode/LeftBottomNode01/CharInfoBtnNode/CharInfoBtnShadow/Btn/Text": {
          textOverride: "新会话",
        },
        "Content/WatchNode/canvas_watch/LeftBottomNode/LeftBottomNode01/ActivityBtnNode": {
          label: "Agent 预设", onClick: () => openWatchSettings("Agent 预设"),
        },
        "Content/WatchNode/canvas_watch/LeftBottomNode/LeftBottomNode01/ActivityBtnNode/ActivityBtnShadow/Btn/Icon": {
          spriteOverride: "charfomation_icon.png",
          preserveAspect: true,
        },
        "Content/WatchNode/canvas_watch/LeftBottomNode/LeftBottomNode01/ActivityBtnNode/ActivityBtnShadow/Btn/Text": {
          textOverride: "Agent 预设",
        },
        "Content/WatchNode/canvas_watch/LeftBottomNode/LeftBottomNode01/GachaBtnNode": {
          label: "切换配色", onClick: cyclePreset,
        },
        "Content/WatchNode/canvas_watch/LeftBottomNode/LeftBottomNode01/GachaBtnNode/GachaBtnShadow/Btn/Icon01": {
          spriteUrl: "/endfield-theme/assets/img/icon_settings_video.png",
          colorOverride: [0.192, 0.192, 0.192, 1],
          preserveAspect: true,
        },
        "Content/WatchNode/canvas_watch/LeftBottomNode/LeftBottomNode01/GachaBtnNode/GachaBtnShadow/Btn/Text": {
          textOverride: "配色·" + (PRESET_LABEL[cfg.preset] || "自动"),
        },
        "Content/WatchNode/canvas_watch/LeftBottomNode/LeftBottomNode01/PurchaseNode/PurchaseBtnNode": {
          label: "插件市场",
          onClick: () => openWatchSettings("插件市场"),
        },
        "Content/WatchNode/canvas_watch/LeftBottomNode/LeftBottomNode01/PurchaseNode/PurchaseBtnNode/Btn/Icon": {
          preserveAspect: true,
        },
        "Content/WatchNode/canvas_watch/LeftBottomNode/LeftBottomNode01/PurchaseNode/PurchaseBtnNode/Btn/Text": {
          textOverride: "插件市场",
        },
        "Content/WatchNode/canvas_watch/HudBgShdow/TechtreeNode/TechtreeBtn": {
          label: "终末地主题设置", onClick: () => openWatchSettings("终末地主题"),
        },
        "Content/WatchNode/canvas_watch/HudBgShdow/TechtreeNode/TechtreeBtn/Icon/BtnNameShadow/BtnName": {
          textOverride: "主题", textColorOverride: [0.09, 0.1, 0.12, 1],
        },
        "Content/WatchNode/canvas_watch/HudBgShdow/ReportNode/ReportBtn": {
          label: "模型设置", onClick: () => openWatchSettings("模型"),
        },
        "Content/WatchNode/canvas_watch/HudBgShdow/ReportNode/ReportBtn/Icon/BtnNameShadow/BtnName": {
          textOverride: "模型", textColorOverride: [0.09, 0.1, 0.12, 1],
        },
        "Content/WatchNode/canvas_watch/RightBottomNode/BannerNode": { zIndex: 6, className: "ef-ugui-gpu" },
        "Content/WatchNode/canvas_watch/RightBottomNode/ScrollView": { zIndex: 4 },
        "Content/WatchNode/canvas_watch/RightBottomNode/ScrollView/Viewport": {
          scrollable: true, onScroll: arc?.follow,
        },
        "Content/WatchNode/canvas_watch/RightBottomNode/ScrollView/Viewport/ScrollViewContent": {
          styleOverride: { left: "0px", top: "0px", width: "100%", height: "auto" },
        },
        [rowRoot]: {
          // The Unity script repositions groups as the list scrolls. Translate
          // the first pivot into the viewport and let the rows define overflow.
          styleOverride: { left: "55px", top: "82px", height: "0px", transformOrigin: "0 0" },
        },
        "Content/WatchNode/canvas_watch/LeftBottomNode/PlayInfoPosNode": {
          zIndex: 4,
          customOverlay: h("div", {
            className: "ef-ugui-operator-card",
            role: "button",
            tabIndex: 0,
            title: "打开账号与余额设置",
            "aria-label": "打开账号与余额设置",
            onMouseEnter: () => controller.audio.play("hover"),
            onClick: (e) => {
              e.stopPropagation();
              controller.audio.play("click");
              openWatchSettings("账号与余额");
            },
            onKeyDown: (e) => {
              if (e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              e.stopPropagation();
              if (!e.repeat) e.currentTarget.click();
            },
          },
            h("img", {
              src: "/endfield-theme/assets/watch_sprites/business_card_topic_normal_1.png",
              alt: "", className: "ef-ugui-op-bg",
            }),
            h("div", { className: "ef-ugui-op-avatar" },
              h("img", {
                src: (!avatarFailed && (cfg.customAvatar || opAvatar)) || "/endfield-theme/assets/img/avatar_operator.png",
                alt: "",
                className: "ef-ugui-op-portrait",
                referrerPolicy: "no-referrer",
                onError: () => setAvatarFailed(true),
              }),
            ),
            h("div", { className: "ef-ugui-op-meta" },
              h("div", { className: "ef-ugui-op-uid" }, "ENDFIELD INDUSTRIES"),
              h("div", { className: "ef-ugui-op-row" },
                h("span", { className: "ef-ugui-op-name" }, opName),
              ),
              h("div", { className: "ef-ugui-op-status" }, busy ? "任务执行中" : "终端在线"),
            ),
          ),
        },
        "Content/WatchNode/canvas_watch/RightBottomNode/BannerNode/BannerList": {
          customOverlay: h("div", { className: "ef-ugui-banner-card" },
            cfg.customWatchBanner && h("img", {
              src: cfg.customWatchBanner,
              alt: "", className: "ef-ugui-banner-art",
            }),
            h("div", { className: "ef-ugui-sessions-box" },
              h("div", { className: "ef-ugui-session-hdr" },
                h("span", null, "近期会话"),
                h("span", null, recentSessions.length ? String(recentSessions.length) : "0"),
              ),
              h("div", { className: "ef-map-list" }, ...(recentSessions.length > 0
                ? recentSessions.map((sess) =>
                    h("button", {
                      key: sess.id, type: "button",
                      className: sess.active ? "ef-ugui-session-btn active" : "ef-ugui-session-btn",
                      onPointerEnter: () => mapRef.current?.highlight(sess, true),
                      onPointerLeave: () => mapRef.current?.highlight(null, true),
                      onFocus: () => mapRef.current?.highlight(sess, true),
                      onBlur: () => mapRef.current?.highlight(null, true),
                      onClick: e => { e.stopPropagation(); navigateSession(sess); },
                    },
                      h("span", { className: "ef-map-number", "aria-hidden": true }, sess.number),
                      h("span", { className: "ef-ugui-session-title" }, sess.title),
                      sess.time && h("span", { className: "ef-ugui-session-time" }, sess.time),
                    ),
                  )
                : [
                    h("div", {
                      key: "rs-empty",
                      className: "ef-ugui-session-empty",
                    }, "暂无近期会话"),
                  ])),
            ),
            h("div", { className: "ef-ugui-banner-tabs", role: "group", "aria-label": tileTitle },
              ...["panels", "settings"].map((mode) => h("button", {
                key: mode, type: "button", "aria-pressed": rightMode === mode,
                className: rightMode === mode ? "ef-ugui-btab active" : "ef-ugui-btab",
                onClick: (e) => {
                  e.stopPropagation();
                  controller.audio.play("click");
                  selectRightMode(mode);
                },
              }, mode === "panels" ? "功能面板" : "设置分区")),
              pageCount > 1 && h("button", {
                type: "button", className: "ef-ugui-btab ef-ugui-next",
                "aria-label": "下一页",
                onClick: (e) => {
                  e.stopPropagation();
                  controller.audio.play("click");
                  setPage((currentPage + 1) % pageCount);
                },
              }, (currentPage + 1) + " / " + pageCount),
            ),
          ),
        },
        "Content/WatchNode/Map/RegionRoot": {
          customOverlay: h(WatchMap, {
            sessions: recentSessions, api: mapRef, navigate: navigateSession, reduced: prefersStill,
            busy, title: convoTitle, create: triggerNewSession,
          }),
        },
      };

      for (const line of ["Line01", "Line02", "Line04"]) {
        b["Content/WatchNode/canvas_watch/MiddleDecoNode/BlueRingNode/Mid_Blue/" + line] = {
          animateAlpha: true,
          styleOverride: { height: "1100px", top: "-550px" },
        };
      }
      for (const [group, btn] of [["TechtreeNode", "TechtreeBtn"], ["ReportNode", "ReportBtn"]]) {
        const base = "Content/WatchNode/canvas_watch/HudBgShdow/" + group + "/" + btn + "/Icon/";
        const iconSprite = btn === "TechtreeBtn" ? "adventurebook_icon.png" : "btn_techtree.png";
        b[base + "Light"] = { className: "ef-ugui-factory-light" };
        const box = watchIconBox(iconSprite, 42, 42);
        box.left = box.left.replace("50%", btn === "TechtreeBtn" ? "47%" : "53%");
        b[base + "IconShadow"] = { spriteOverride: iconSprite, preserveAspect: true, styleOverride: box };
        b[base + "IconShadow/" + (btn === "TechtreeBtn" ? "Icon " : "Icon")] = {
          spriteOverride: iconSprite,
          styleOverride: { left: 0, top: 0, width: "100%", height: "100%" },
          preserveAspect: true,
          colorOverride: [0.10, 0.10, 0.10, 1],
        };
      }

      // Keep the four asymmetric card backgrounds, align each foreground pair as a unit.
      for (const [path, binding] of Object.entries(b)) {
        if (!path.includes("/LeftBottomNode01/") || !/\/Btn\/Icon(01)?$/.test(path)) continue;
        const compact = path.includes("/PurchaseNode/");
        binding.styleOverride = watchIconBox(binding.spriteUrl || binding.spriteOverride || "purchase_icon.png", compact ? 56 : 66, compact ? 51 : 72);
        const label = b[path.replace(/Icon(01)?$/, "Text")];
        label.styleOverride = { width: "210px", height: "40px", left: "calc(50% - 105px)", top: compact ? "85px" : "115px", transform: "none" };
        label.fontSizeOverride = 25;
        label.className = "ef-ugui-card-label";
      }
      const fActive = [];
      const hPaths = [
        "Content/WatchNode/ExploreRoot",
        "Content/WatchNode/MoneyCellRoot",
        "Content/WatchNode/ControllerHintPlaceholder",
        "Content/WatchNode/canvas_watch/Top_RightNode",
        "Content/WatchNode/canvas_watch/HudBgShdow/FacMiniPower",
        "Content/WatchNode/canvas_watch/HudBgShdow/HudBgGlow",
        "Content/WatchNode/canvas_watch/RightBottomNode/BannerNode/News_Deco",
        "Content/WatchNode/canvas_watch/RightBottomNode/BannerNode/scan_vfx",
        "Content/WatchNode/canvas_watch/RightBottomNode/BannerNode/PageTabList",
        "Content/WatchNode/canvas_watch/MiddleDecoNode/YellowRingNode/Dot_Bottom",
        "Content/WatchNode/canvas_watch/MiddleDecoNode/YellowLineNode",
      ];
      for (let g = 1; g <= 9; g++) {
        const groupPath = rowRoot + "/Group" + g;
        if (g > rowCount) {
          hPaths.push(groupPath);
          continue;
        }
        b[groupPath] = {
          layoutOverride: "row", className: "ef-ugui-watch-row",
          styleOverride: g > 5 && arc ? { left: arc.initialX(g - 1) + "px" } : undefined,
        };
      }
      for (let i = 0; i < RIGHT_CELL_PATHS.length; i++) {
        const cellPath = RIGHT_CELL_PATHS[i];
        const item = rightItems[i];
        if (!item) {
          hPaths.push(cellPath);
          continue;
        }
        // Includes the inactive shop slot and the normally locked backpack.
        fActive.push(cellPath, cellPath + "/Btn/Icon", cellPath + "/Btn/Text");
        b[cellPath] = { label: item.label, onClick: item.onClick, className: "ef-ugui-tile" };
        b[cellPath + "/Btn/Icon"] = {
          spriteOverride: item.icon,
          spriteUrl: item.spriteUrl,
          preserveAspect: true,
          noMaskTint: true,
          className: "ef-ugui-tile-icon",
          styleOverride: watchIconBox(item.spriteUrl || item.icon),
        };
        b[cellPath + "/Btn/Text"] = {
          textOverride: item.label,
          textColorOverride: [0.1, 0.11, 0.13, 1],
          fontSizeOverride: item.label.length > 9 ? 16 : 20,
          className: "ef-ugui-tile-label",
          styleOverride: { width: "127px", left: "calc(50% - 63.5px)", top: "88px", height: "40px", transform: "none" },
        };
      }

      return { bindings: b, forceActivePaths: fActive, hidePaths: hPaths };
    }, [scene, sections, panels, recentSessions, navigateSession, convoTitle, rightMode, page, cfg.preset, cfg.sfxEnabled, cfg.motion,
        cfg.customAvatar, cfg.customWatchBanner, opName, opAvatar, avatarFailed, busy, arc,
        requestClose, runAfterClose, triggerNewSession, openWatchSettings, cyclePreset, cycleMotion, toggleSfx, showToast, selectRightMode]);

    if (!mounted || !cfg.enabled) return null;
    return h("div", {
      className: "ef-wpc-overlay",
      ref: dialogRef, tabIndex: -1, role: onSection ? "group" : "dialog", "aria-modal": onSection ? undefined : "true", "aria-label": "Watch 终端",
      onClick: (e) => {
        if (e.target === e.currentTarget || e.target.classList.contains("ef-ugui-viewport")) requestClose();
      },
    },
      h("div", { className: "ef-wpc-backdrop-layer", ref: backdropRef, "aria-hidden": true },
        h("img", {
          ref: bgImgRef,
          className: "ef-wpc-bg",
          src: cfg.customWatchBg || "/endfield-theme/assets/img/bg_loading_dijiang_1.png",
          alt: "",
          decoding: "async",
        }),
        h("div", { className: "ef-wpc-vignette" }),
      ),
      toast && h("div", { className: "ef-wpc-toast", role: "status" }, toast),
      scene
      ? h(UguiSceneViewport, { scene, bindings, forceActivePaths, hidePaths, audio: controller.audio, stageRef })
      : h("div", { className: "ef-ugui-loading", role: "status" },
          loadFailed ? "终端资源加载失败" : "正在连接终端…",
          loadFailed && h("button", { type: "button", onClick: () => setRetry((v) => v + 1) }, "重试"),
          h("button", { type: "button", onClick: () => requestClose() }, "关闭"),
        ),
    );
  }

  WatchHubOverlay.displayName = "EndfieldWatchHubOverlay";
  return WatchHubOverlay;
}
