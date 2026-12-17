import { WATCH_ACTIONS, watchCardArt } from "./terminal.js";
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

export const accountTrigger = 'button[aria-haspopup="menu"][data-signed-out]';
const profileListeners = new Set();
export function useOperatorProfile(React) {
  const [profile, setProfile] = React.useState(readOperatorProfile);
  React.useEffect(() => {
    profileListeners.add(setProfile);
    setProfile(readOperatorProfile());
    return () => profileListeners.delete(setProfile);
  }, []);
  return profile;
}

export function trackOperatorProfile() {
  let button, last;
  function sync() {
    const profile = readOperatorProfile();
    if (profile.avatarUrl === last?.avatarUrl && profile.name === last?.name) return;
    last = profile;
    if (profile.avatarUrl) document.body.style.setProperty("--ef-account-portrait","url("+JSON.stringify(profile.avatarUrl)+")");
    else document.body.style.removeProperty("--ef-account-portrait");
    for (const notify of profileListeners) notify(profile);
  }
  const observer = new MutationObserver(sync);
  function bind() {
    observer.disconnect();
    button?.removeEventListener("load",sync,true);
    button = document.querySelector(accountTrigger);
    if (button) {
      observer.observe(button,{childList:true,subtree:true,characterData:true,attributes:true,
        attributeFilter:["src","srcset","data-avatar-status","data-signed-out"]});
      button.addEventListener("load",sync,true);
    }
    sync();
  }
  bind();
  return {bind, retire() { if (button && !button.isConnected) bind(); },
    dispose() {
      observer.disconnect();
      button?.removeEventListener("load",sync,true);
      document.body.style.removeProperty("--ef-account-portrait");
    }};
}

function readOperatorProfile() {
  const btn = typeof document !== "undefined" && document.querySelector(accountTrigger);
  if (!btn || btn.dataset.signedOut === "true") return { name: "管理员", avatarUrl: "" };

  let avatarUrl = "";
  const img = btn.querySelector('img.zSpNNG_image, [data-avatar-status="ready"] img, img');
  if (img) {
    const src = (img.src || img.currentSrc || img.getAttribute("src") || "").trim();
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

// The workspace has a single visual owner. A retiring dialog cannot release a
// newer dialog, even when Desktop replaces the portal in the same frame.
let watchWorkspaceOwner = null;
function occupyWatchWorkspace(owner) {
  if (!owner || !document.body) return;
  watchWorkspaceOwner = owner;
  document.body.removeAttribute("data-ef-handoff");
  document.body.setAttribute("data-ef-surface-open", "1");
}
function releaseWatchWorkspace(owner) {
  if (!owner || watchWorkspaceOwner !== owner) return;
  watchWorkspaceOwner = null;
  document.body?.removeAttribute("data-ef-handoff");
  document.body?.removeAttribute("data-ef-surface-open");
}

// Keep the last composited opacity when changing destination mid-transition.
// Sampling WAAPI progress avoids a style/layout flush on each key press.
const watchFades = new WeakMap();
function mixWatchLayer(el, to, duration, done, initial = 1) {
  if (!el) return;
  watchFades.get(el)?.();
  const from = el.style.opacity === "" ? initial : Number(el.style.opacity);
  if (!duration || !el.animate || Math.abs(to - from) < .002) {
    el.style.opacity = String(to);
    done?.();
    return;
  }
  const ms = Math.max(85, Math.round(duration * Math.abs(to - from)));
  const animation = el.animate([{ opacity: from }, { opacity: to }], {
    duration: ms, easing: "cubic-bezier(.28,0,.2,1)", fill: "both",
  });
  let timer;
  const retire = (finish) => {
    if (watchFades.get(el) !== interrupt) return;
    watchFades.delete(el);
    clearTimeout(timer);
    const p = finish ? 1 : (animation.effect?.getComputedTiming().progress ?? 0);
    el.style.opacity = String(from + (to - from) * p);
    animation.onfinish = null;
    animation.cancel();
    if (finish) done?.();
  };
  const interrupt = () => retire(false);
  watchFades.set(el, interrupt);
  animation.onfinish = () => retire(true);
  timer = setTimeout(() => retire(true), ms + 160);
  return interrupt;
}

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
    const [section, setSection] = React.useState(() => {
      const rows = readSectionsFromPanel(panelEl);
      const row = rows.find(r => r.active) || rows[0];
      return row ? { label: row.label, index: row.index, count: rows.length, btn: row.btn } : null;
    });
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
        navList.removeAttribute("data-ef-cursor");
        for (const key of ["--ef-tab-xy", "--ef-tab-w", "--ef-tab-h"]) navList.style.removeProperty(key);
        for (const btn of navList.querySelectorAll("[data-ef-icon]")) {
          btn.removeAttribute("data-ef-icon");
          btn.style.removeProperty("--ef-gs-icon");
        }
      };
    }, [panelEl, navList, header, options]);

    // The cursor lives in the native scrollport. Offset coordinates stay valid as
    // the list scrolls, so neither scrolling nor the transition needs a JS loop.
    useLayout(() => {
      if (!navList || !section?.btn) return;
      const active = section.btn;
      let selected = active;
      const position = () => {
        if (!selected.isConnected || !selected.offsetWidth) return;
        const { offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h } = selected;
        navList.style.setProperty("--ef-tab-xy", "translate3d(" + x + "px," + y + "px,0)");
        navList.style.setProperty("--ef-tab-w", w + "px");
        navList.style.setProperty("--ef-tab-h", h + "px");
        navList.setAttribute("data-ef-cursor", "");
      };
      const mark = btn => {
        if (selected !== btn) selected.removeAttribute("data-ef-mark");
        selected = btn;
        btn.setAttribute("data-ef-mark", "");
        position();
      };
      // ResizeObserver reports the first layout before paint. Reading the
      // newly unhidden grid from a layout effect forces a second full layout.
      active.setAttribute("data-ef-mark", "");
      let firstLayout = true;
      const layout = () => {
        // Read geometry before moving the cursor. Calling scrollIntoView on
        // every mount after writing CSS can force another layout in this frame.
        if (firstLayout && selected === active && active.isConnected) {
          firstLayout = false;
          const item = active.getBoundingClientRect();
          const list = navList.getBoundingClientRect();
          if (item.top < list.top || item.bottom > list.bottom || item.left < list.left || item.right > list.right) {
            active.scrollIntoView?.({ behavior: reduced ? "instant" : "smooth", block: "nearest", inline: "nearest" });
          }
        }
        position();
      };
      const resize = typeof ResizeObserver === "function" ? new ResizeObserver(layout) : null;
      if (!resize) layout();
      resize?.observe(navList);
      resize?.observe(active);

      // Leave native controls, input state and tab order intact. Only direct user
      // navigation waits for the outgoing frame; Watch routes are already fading.
      let pending = null;
      let exits = [];
      let handoff = null;
      const clear = () => {
        if (handoff !== null) clearTimeout(handoff);
        handoff = pending = null;
        for (const fx of exits) { fx.onfinish = null; fx.cancel(); }
        exits = [];
      };
      const restore = () => { clear(); mark(active); };
      const finish = () => {
        const target = pending;
        if (!target || target === active || !navList.contains(target) || !panelEl.isConnected ||
            panelEl.hasAttribute("data-ef-watch-home") || options.inert) return restore();
        // Keep the outgoing pose until the host has committed its selected row.
        // Cancelling on click would expose the old section for one painted frame.
        // A disabled or vetoed navigation must not leave the form invisible.
        handoff = setTimeout(restore, 260);
        target.click();
      };
      const choose = event => {
        if (handoff !== null) return;
        const btn = event.target.closest?.("button.AnXs9G_navCell");
        if (!event.isTrusted || event.defaultPrevented || !btn || btn.disabled || !options.animate ||
            options.inert || panelEl.hasAttribute("data-ef-mixing") || (!pending && btn === active)) return;
        event.preventDefault();
        event.stopPropagation();
        mark(btn);
        pending = btn;
        if (exits.length) {
          // A quick reversal should continue from the current frame.
          for (const fx of exits) fx.playbackRate = btn === active ? -1 : 1;
          return;
        }
        const title = header.querySelector(".ef-gs-title-text");
        const number = header.querySelector(".ef-gs-loadbar > span");
        exits = [options, title, number].filter(Boolean).map(el => el.animate(
          [{}, { opacity: 0, translate: "0 -5px" }],
          { duration: 86, easing: "cubic-bezier(.45,0,.85,.6)", fill: "forwards" }));
        exits[0].onfinish = finish;
      };
      if (!reduced) navList.addEventListener("click", choose, true);
      return () => {
        navList.removeEventListener("click", choose, true);
        resize?.disconnect();
        clear();
        selected.removeAttribute("data-ef-mark");
      };
    }, [panelEl, navList, header, options, section?.btn, reduced]);

    useLayout(() => {
      if (!section || !nav || !header || !options) return;
      const entering = previous.current === null;
      const changed = previous.current !== section.btn;
      previous.current = section.btn;
      if (reduced || !changed) return;
      if (!entering && options.animate) {
        const incoming = [options, header.querySelector(".ef-gs-title-text"),
          header.querySelector(".ef-gs-loadbar > span")].filter(Boolean).map(el =>
          el.animate([{ opacity: 0, translate: "0 7px" }, { opacity: 1, translate: "0 0" }],
            { duration: 192, easing: "cubic-bezier(.18,.74,.26,1)" }));
        return () => incoming.forEach(fx => fx.cancel());
      }
      nav.setAttribute("data-ef-node", "Main/TabsPC");
      header.setAttribute("data-ef-node", "Main/TopNode");
      options.setAttribute("data-ef-node", "Main/ContentNode");
      const stop = controller.anim.playClip(panelEl, "gamesetting_in", { baseline: "end", speed: 1 });
      return () => {
        stop();
        nav.removeAttribute("data-ef-node");
        header.removeAttribute("data-ef-node");
        options.removeAttribute("data-ef-node");
      };
    }, [panelEl, nav, header, options, section?.btn, reduced]);

    if (!section || !nav || !header) return null;
    const zh = /[\u3400-\u9fff]/.test(panelEl.querySelector(".AnXs9G_navTitle")?.textContent || section.label);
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
          h("span", { key: total, className: "ef-gs-total" }, total))), header),
      ReactDOM.createPortal(h("div", { className: "ef-gs-sidebar-foot" },
        h("button", { type: "button", onClick: openWatch, title: zh ? "返回 Watch 菜单" : "Back to Watch" }, "WATCH")), nav));
  }

  const SettingsWatch = React.memo(makeWatchHubOverlay(React, controller));

  function SettingsSurface({ panel, cfg, busy, onWatchHomeChange, alreadyOpen }) {
    const initialSectionRef = React.useRef(undefined);
    if (initialSectionRef.current === undefined) {
      initialSectionRef.current = controller.consumePendingSection();
    }
    const [home, setHome] = React.useState(() => !alreadyOpen && initialSectionRef.current === null);
    const [rows, setRows] = React.useState(() => readSectionsFromPanel(panel));
    // Park the live map instead of mounting a second scene on the way back.
    const [visited, setVisited] = React.useState(home);
    React.useEffect(() => { if (home) warmSettingsArt(rows); }, [home, rows]);
    const [cross, setCross] = React.useState(null);
    const homeRef = React.useRef(home);
    const leaving = React.useRef(false);
    const bypass = React.useRef(false);
    const overlay = panel.closest(".AnXs9G_overlay") || panel;
    const finishCross = React.useCallback(() => setCross(null), []);
    const resume = React.useCallback(() => {
      if (!leaving.current) return;
      leaving.current = false;
      overlay.removeAttribute("data-ef-leaving");
      occupyWatchWorkspace(panel);
      mixWatchLayer(overlay, 1, cfg.motion === "reduced" ? 0 : 250, () => overlay.style.removeProperty("opacity"));
    }, [cfg.motion, overlay, panel]);
    const goHome = React.useCallback(() => {
      resume();
      if (homeRef.current) return;
      homeRef.current = true;
      setVisited(true);
      setCross(cfg.motion === "reduced" ? null : "watch");
      setHome(true);
    }, [cfg.motion, resume]);

    const close = React.useCallback(() => {
      if (!panel.isConnected) return;
      bypass.current = true;
      try { panel.querySelector(".AnXs9G_close")?.click(); }
      finally { bypass.current = false; }
    }, [panel]);

    // The native close listener destroys its portal synchronously. Keep a
    // single modal and hand the click back after its visual exit has ended.
    useLayout(() => {
      const nativeExit = (e) => {
        if (bypass.current || homeRef.current || e.defaultPrevented) return;
        const button = e.target?.closest?.(".AnXs9G_close, .AnXs9G_mask");
        if (!button || !overlay.contains(button)) return;
        if (controller.getConfig().motion === "reduced") return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (leaving.current) return;
        leaving.current = true;
        overlay.setAttribute("data-ef-leaving", "");
        releaseWatchWorkspace(panel);
        mixWatchLayer(overlay, 0, 310, () => {
          if (leaving.current && panel.isConnected) close();
        });
      };
      overlay.addEventListener("click", nativeExit, true);
      occupyWatchWorkspace(panel);
      if (!alreadyOpen && !homeRef.current && controller.getConfig().motion !== "reduced") {
        mixWatchLayer(overlay, 1, 300, () => overlay.style.removeProperty("opacity"), 0);
      }
      return () => {
        overlay.removeEventListener("click", nativeExit, true);
        watchFades.get(overlay)?.();
        overlay.removeAttribute("data-ef-leaving");
        overlay.style.removeProperty("opacity");
        releaseWatchWorkspace(panel);
      };
    }, [panel, overlay, close]);

    const select = React.useCallback((label) => {
      resume();
      const list = readSectionsFromPanel(panel);
      const target = (label && matchSettingSection(list, label)) || list.find((r) => r.active) || list[0];
      if (!target) return;
      if (!target.active) target.btn.click();
      if (homeRef.current) setCross(cfg.motion === "reduced" ? null : "settings");
      homeRef.current = false;
      setHome(false);
    }, [panel, cfg.motion, resume]);

    useLayout(() => {
      panel.toggleAttribute("data-ef-mixing", !!cross);
      const layers = panel.querySelectorAll(":scope > :not(.ef-wpc-overlay)");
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
            (document.activeElement !== document.body && !panel.contains(document.activeElement)) ||
            document.querySelector('[role="menu"],[role="listbox"],[role="dialog"]:not([data-shortcut-modal="settings"])')) return;
        e.preventDefault();
        e.stopPropagation();
        goHome();
      };
      // Do not steal focus back if a user has already reached a form control.
      const focusRow = () => {
        const focused = document.activeElement;
        if (!panel.isConnected || homeRef.current || leaving.current ||
            (focused && panel.contains(focused) && focused !== panel && !focused.closest(".ef-wpc-overlay"))) return;
        panel.querySelector('.AnXs9G_navCell[aria-current="true"]')?.focus({preventScroll:true});
      };
      // A focus() in the first rAF requires a synchronous layout of the
      // just-unhidden settings tree. Wait for its first completed layout.
      let focusObserver, focusFrame;
      if (!home) {
        if (typeof ResizeObserver === "function") {
          focusObserver = new ResizeObserver(() => {
            focusObserver.disconnect();
            focusRow();
          });
          focusObserver.observe(panel);
        } else focusFrame = requestAnimationFrame(focusRow);
      }
      panel.addEventListener("ef-toggle-watch", toggle);
      panel.addEventListener("ef-open-section", openSection);
      window.addEventListener("keydown", escape, true);
      return () => {
        focusObserver?.disconnect();
        if (focusFrame !== undefined) cancelAnimationFrame(focusFrame);
        panel.removeAttribute("data-ef-watch-home");
        onWatchHomeChange?.(false);
        panel.removeEventListener("ef-toggle-watch", toggle);
        panel.removeEventListener("ef-open-section", openSection);
        window.removeEventListener("keydown", escape, true);
      };
    }, [home, panel, goHome, select, onWatchHomeChange]);
    return h(React.Fragment, null,
      visited && ReactDOM.createPortal(h(SettingsWatch, {
        open: true, onClose: close, busy, sections: rows, onSection: select,
        hostPanel: panel, visible: home, cross, finishCross,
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
      const attach = (el, alreadyOpen = false) => {
        if (el === current) return;
        detach();
        current = el;
        overlay = el?.closest(".AnXs9G_overlay") || null;
        current?.setAttribute("data-ef-radial-open", "1");
        current?.setAttribute("data-ef-watch-home", "");
        overlay?.setAttribute("data-ef-radial-open", "1");
        setPanelState(el ? { el, alreadyOpen, key: ++panelSeqRef.current } : { el: null, key: panelSeqRef.current });
      };
      // DSH appends the overlay or its populated DocumentPortal wrapper to body.
      // Keep this shallow so chat, Watch and slider updates stay off this path.
      const observer = new MutationObserver((records) => {
        if (current?.isConnected) return;
        for (const record of records) {
          for (const child of record.addedNodes) {
            if (child.nodeType !== 1 || !child.isConnected || !child.matches(".AnXs9G_overlay, [data-document-portal]")) continue;
            const mounted = child.querySelector(panelSelector);
            if (mounted) return attach(mounted);
          }
        }
        if (current) attach(null);
      });
      observer.observe(document.body, { childList: true });
      const existing = document.querySelector(panelSelector);
      if (existing) attach(existing, true);
      else setPanelState({ el: null, key: panelSeqRef.current });
      return () => {
        observer.disconnect();
        detach();
      };
    }, [active]);

    if (!active || !panelState.el?.isConnected) return null;
    return h(SettingsSurface, { key: panelState.key, panel: panelState.el, alreadyOpen: panelState.alreadyOpen, cfg, busy, onWatchHomeChange });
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
    "/endfield-theme/assets/img/watch_shade.png",
    "/endfield-theme/assets/img/watch_caption.png",
    "/endfield-theme/assets/img/watch_horizon.png",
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
  // Pre-decode the small default controls too. Otherwise dozens of requests
  // contend with the first frame, even if the large rings are already cached.
  for (const name of [
    "watchfactory_bg","watchfactory_r_bg","adventurebook_icon","btn_techtree",
    "ui_main_menu_prgs_nml","aim_button_bg01","btn_number_back02","quit_icon_bg",
    "sns_icon","charfomation_icon","purchase_icon","ui_main_menu_banner_bg_1",
    "ui_main_menu_prgs_nml_29329","ui_out2_ring","ui_main_menu_bg","ui_triangle_fx",
    "ui_main_menu_logo_bloom","deco_inring01_1","aim_button_bg05","gem_enhance_icon",
    "ui_main_menu_option_btn","quit_icon","ui_main_menu_btn01(bloom)","deco_btn01",
    "deco_btn02","ui_main_menu_btn02(bloom)","deco_arrowline","button_bg01",
    "shop_star_icon","btn_hubdata","power_storage_icon",
    "storage_icon","ui_plus_fx","icon_equipmake",
    ...[1,2,3,4].flatMap(i => ["rightbutton_bg0"+i,"aim_rightbutton_bg0"+i]),
  ]) urls.push("/endfield-theme/assets/watch_sprites/"+name+".png");
  for (const name of ["icon_secmenu_01","audio_normal","audio_mute","bg_sns_mask","icon_settings_video",
    "icon_settings_account","icon_settings_key","icon_settings_language"])
    urls.push("/endfield-theme/assets/img/"+name+".png");
  const next = () => {
    if (!document.body?.hasAttribute("data-ef-enabled") || document.querySelector(".ef-wpc-overlay")) return;
    const jobs = [];
    while (urls.length && jobs.length < 4) {
      const url = urls.shift();
      if (warmedImages.has(url)) continue;
      const img = new Image();
      img.decoding = "async";
      img.fetchPriority = "low";
      warmedImages.set(url,img);
      img.src = url;
      jobs.push(img.decode?.().catch(() => warmedImages.delete(url)));
      if (url.includes("ring.png") || url.includes("bg_loading") || url.includes("bg_hud")) break;
    }
    if (urls.length) Promise.all(jobs).then(() => window.requestIdleCallback(next,{timeout:160}));
  };
  window.requestIdleCallback(next,{timeout:180});
}

// The first settings frame used to request every navigation mask, texture
// and numeric font at once. Decode only local, reusable artwork, in small
// batches outside the click handler. Never preload user images here.
function warmSettingsArt(rows) {
  if (typeof window === "undefined" || !window.requestIdleCallback ||
      typeof Image !== "function" || navigator.connection?.saveData) return;
  const paths = [
    "/endfield-theme/assets/img/login_btn_setting.png",
    "/endfield-theme/assets/img/setting_btn_active.png",
    "/endfield-theme/assets/img/deco_settings_bg_contour.png",
    "/endfield-theme/assets/watch_sprites/close_btn_bg.png",
    "/endfield-theme/assets/img/setting_deco_line.png",
    "/endfield-theme/assets/img/deco_settings_texture02.png",
    "/endfield-theme/assets/img/setting_btn_hover.png",
    "/endfield-theme/assets/img/avatar_prts.png",
    "/endfield-theme/assets/img/avatar_operator.png",
    ...rows.map((row, index) => resolveSettingIconUrl(row.label, index)),
  ].filter(url => !warmedImages.has(url));
  if (!paths.length) return;
  const batch = () => {
    if (document.hidden || !document.body?.hasAttribute("data-ef-enabled")) return;
    for (const url of paths.splice(0, 4)) {
      if (warmedImages.has(url)) continue;
      const image = new Image();
      image.decoding = "async";
      image.fetchPriority = "low";
      image.src = url;
      warmedImages.set(url, image);
      image.decode?.().catch(() => warmedImages.delete(url));
    }
    if (paths.length) window.requestIdleCallback(batch, {timeout: 350});
  };
  window.requestIdleCallback(batch, {timeout: 220});
  document.fonts?.load?.('700 14px "EF-Novecento"', '01').catch(() => {});
}

// Chromium can return a cached error page on force-cache, including after reopening WATCH.
let watchSceneLoadFailed = false;
export function preloadWatchScene() {
  if (cachedWatchScene) return Promise.resolve(cachedWatchScene);
  if (watchScenePromise) return watchScenePromise;
  if (typeof fetch !== "function") return Promise.resolve(null);
  watchScenePromise = fetch("/endfield-theme/assets/prefabs/watch-panel-pc.json", {
    cache: watchSceneLoadFailed ? "reload" : "default",
  })
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (data && data.root) {
        cachedWatchScene = data;
        warmWatchTextures();
        warmSettingsArt([]);
        preloadWatchPlanet();
      }
      return cachedWatchScene;
    })
    .catch(() => null)
    .finally(() => {
      watchSceneLoadFailed = !cachedWatchScene;
      watchScenePromise = null;
    });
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

  return { initialX, follow, cancel, sync(viewport) {
    cancel();
    pendingViewport = viewport;
    rows = null;
    flush();
  } };
}

export function makeWatchHubOverlay(React, controller) {
  const h = React.createElement;
  const { UguiSceneViewport, WatchLabel } = makeUguiRenderer(React);
  const useWatchLayout = React.useLayoutEffect || React.useEffect;

  // Leave the last decoded image in place until the next one can paint.
  // Replacing a custom file never exposes the solid plate or a broken icon.
  function WatchPicture({ src, fallback, className, containerRef }) {
    const local = React.useRef(null);
    const holder = containerRef || local;
    useWatchLayout(() => {
      const host = holder.current;
      if (!host) return;
      let live = true;
      const image = new Image();
      image.alt = "";
      image.referrerPolicy = "no-referrer";
      image.decoding = "async";
      const load = async (url) => {
        if (host.lastElementChild?.getAttribute("src") === url) return;
        image.src = url;
        try { await image.decode(); }
        catch {
          if (live && url !== fallback) return load(fallback);
          return;
        }
        if (!live) return;
        const old = host.lastElementChild;
        host.appendChild(image);
        const release = () => old?.remove();
        if (!host.animate || controller.getConfig().motion === "reduced" || host.closest("[data-ef-parked]")) {
          release();
        } else {
          const fade = image.animate([{opacity:0}, {opacity:1}], {duration:old ? 220 : 120, easing:"ease-out"});
          fade.onfinish = fade.oncancel = release;
        }
      };
      load(src || fallback);
      return () => { live = false; };
    }, [src, fallback, holder]);
    return h("div", { className, ref:holder, "aria-hidden":true });
  }

  function WatchToast({ message }) {
    const last = React.useRef("");
    useWatchLayout(() => { if (message) last.current = message; }, [message]);
    return h("div", {
      className:"ef-wpc-toast", role:"status", "aria-hidden":!message,
    }, h(WatchLabel, { value:message || last.current }));
  }

  function LiveClock() {
    const [clock, setClock] = React.useState(() => formatClock());
    const clockRef = React.useRef(null);
    React.useEffect(() => {
      const id = window.setInterval(() => {
        if (!clockRef.current?.closest("[data-ef-parked]")) setClock(formatClock());
      }, 1000);
      return () => window.clearInterval(id);
    }, []);
    return h("span", { ref: clockRef, className: "ef-ugui-banner-clock" }, clock);
  }

  const WatchMap = makeWatchMap(React, LiveClock);

  function WatchHubOverlay({ open, onClose, busy = false, sections, onSection, hostPanel, visible = true, cross, finishCross }) {
    const [cfg, setCfg] = React.useState(() => controller.getConfig());
    const [mounted, setMounted] = React.useState(false);
    const [scene, setScene] = React.useState(() => cachedWatchScene);
    const [panels, setPanels] = React.useState([]);
    const [rightMode, setRightMode] = React.useState("settings");
    const [convoTitle, setConvoTitle] = React.useState("PRTS 枢纽终端");
    const [terminalInfo, setTerminalInfo] = React.useState("");
    const {name:opName, avatarUrl:opAvatar} = useOperatorProfile(React);
    const [recentSessions, setRecentSessions] = React.useState([]);
    const mapRef = React.useRef(null);
    const stageRef = React.useRef(null);
    const backdropRef = React.useRef(null);
    const bgImgRef = React.useRef(null);
    const backdropAnimsRef = React.useRef([]);
    const closingRef = React.useRef(false);
    const stopAnimRef = React.useRef(null);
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

    const exitClipRef = React.useRef(null);
    const exitSurface = React.useRef(null);
    const enteredRef = React.useRef(false);
    const navigationRef = React.useRef(false);
    const stopPlayback = React.useCallback(() => {
      exitClipRef.current?.();
      exitClipRef.current = null;
      stopAnimRef.current?.();
      stopAnimRef.current = null;
      for (const a of backdropAnimsRef.current) a.cancel();
      backdropAnimsRef.current.length = 0;
    }, []);

    const reverseClose = React.useCallback(() => {
      const layer = dialogRef.current;
      if (!closingRef.current || !layer || navigationRef.current) return;
      closingRef.current = false;
      occupyWatchWorkspace(hostPanel || layer);
      layer.inert = false;
      layer.focus({ preventScroll: true });
      if (!exitClipRef.current?.reverse?.()) exitClipRef.current?.();
      exitClipRef.current = null;
      const surface = exitSurface.current || layer;
      exitSurface.current = null;
      mixWatchLayer(surface, 1, controller.getConfig().motion === "reduced" ? 0 : 310, () => {
        if (surface !== layer) surface.style.removeProperty("opacity");
        else layer.setAttribute("data-ef-opaque", "");
      });
    }, [hostPanel]);

    const requestClose = React.useCallback((afterFn) => {
      const layer = dialogRef.current;
      if (closingRef.current || !mountedRef.current || !layer) return;
      const owner = hostPanel || layer;
      const navigate = typeof afterFn === "function";
      const still = controller.getConfig().motion === "reduced";
      closingRef.current = true;
      navigationRef.current = navigate;
      layer.removeAttribute("data-ef-opaque");
      controller.audio.play("close");
      layer.inert = true;
      // Keep the old conversation hidden until the host has received the
      // navigation command. Ordinary exits instead reveal it on the same tick.
      if (!navigate) releaseWatchWorkspace(owner);
      const finishClose = () => {
        if (!closingRef.current) return;
        closingRef.current = false;
        mountedRef.current = false;
        const handoff = navigate ? {} : null;
        if (handoff) {
          watchWorkspaceOwner = handoff;
          document.body?.setAttribute("data-ef-handoff", "1");
        }
        stopPlayback();
        setMounted(false);
        closeRef.current();
        if (focusRef.current?.isConnected) focusRef.current.focus?.({ preventScroll: true });
        focusRef.current = null;
        if (handoff) {
          // Backstop for a missing host action or a plugin disabled mid-hop.
          setTimeout(() => releaseWatchWorkspace(handoff), 600);
          afterFn();
        }
      };
      if (still || !layer.animate) { finishClose(); return; }
      // Never reset the native entrance pose to frame zero on a fast Escape.
      // The outer fade remains reversible even before the prefab has arrived.
      if (enteredRef.current && stageRef.current) {
        exitClipRef.current = controller.anim.playClip(stageRef.current, "watch_out", {
          baseline: "start", keepFinalStyle: true,
        });
      }
      // Escape can arrive before the return from a section has finished.
      // Fade the whole composite then, or the settings grid underneath the
      // still-translucent Watch would flash for one frame at teardown.
      const composite = hostPanel?.hasAttribute("data-ef-mixing")
        ? hostPanel.closest(".AnXs9G_overlay") : null;
      exitSurface.current = composite || layer;
      mixWatchLayer(exitSurface.current, 0, 340, finishClose);
    }, [hostPanel, stopPlayback]);

    // Keep external toggles, in-scene buttons and rapid reopen on one state
    // machine. Changing a preference must not restart the scene.
    useWatchLayout(() => {
      if (!open || !cfg.enabled) {
        if (mountedRef.current) requestClose();
        return;
      }
      if (mountedRef.current) {
        reverseClose();
        return;
      }
      enteredRef.current = false;
      navigationRef.current = false;
      if (!onSection) focusRef.current = document.activeElement;
      if (cachedWatchScene) {
        setScene(cachedWatchScene);
        setShowLoading(false);
      }
      setMounted(true);
      setPanels(readSidebarPanels());
      setRecentSessions(readWatchSessions(controller.getWatchServices()));
      setConvoTitle(readConversationTitle());
      const project = document.querySelector(".WOwLGG_workspaceLabel,.wnFoaW_folderActive .wnFoaW_projectText");
      const model = document.querySelector(".GRgSLq_select[aria-haspopup],.GRgSLq_row [data-slot*=model] button");
      setTerminalInfo([project,model].map(node=>node?.textContent?.trim()).filter(Boolean).join("  /  "));
      setPage(0);
      controller.audio.play("open");
    }, [open, cfg.enabled, requestClose, reverseClose]);

    useWatchLayout(() => {
      if (!mounted || !visible) return;
      const onKey = (e) => {
        if (e.defaultPrevented || e.isComposing) return;
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          requestClose();
        } else if (e.key === "Tab" && dialogRef.current && !dialogRef.current.inert) {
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
    }, [mounted, visible, requestClose]);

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

    const parked = !visible && !cross;
    const parkedRef = React.useRef(parked);
    parkedRef.current = parked;

    useWatchLayout(() => {
      const layer = dialogRef.current;
      if (!mounted || !layer) return;
      const owner = hostPanel || layer;
      occupyWatchWorkspace(owner);
      const close = () => closingRef.current ? reverseClose() : requestClose();
      layer.addEventListener("ef-request-close", close);
      return () => {
        layer.removeEventListener("ef-request-close", close);
        watchFades.get(layer)?.();
        releaseWatchWorkspace(owner);
        closingRef.current = false;
        stopPlayback();
      };
    }, [mounted, hostPanel, requestClose, reverseClose, stopPlayback]);

    // One alpha envelope for cold open, Watch <-> settings and interruption.
    // The settings plate sits below it; fading both layers would produce a dip.
    useWatchLayout(() => {
      const layer = dialogRef.current;
      if (!mounted || !layer || closingRef.current) return;
      const cameFromSettings = layer.hasAttribute("data-ef-parked");
      layer.inert = !visible;
      if (visible) {
        layer.removeAttribute("data-ef-parked");
        layer.style.visibility = "";
        if (cameFromSettings) {
          mapRef.current?.suspend(false);
          stopAnimRef.current?.resume?.();
        }
        layer.focus({ preventScroll: true });
      }
      const duration = prefersStill ? 0 : (visible ? 330 : 300);
      mixWatchLayer(layer, visible ? 1 : 0, duration, () => {
        layer.toggleAttribute("data-ef-opaque", visible);
        if (!visible) {
          layer.setAttribute("data-ef-parked", "");
          layer.style.visibility = "hidden";
          mapRef.current?.suspend(true);
          stopAnimRef.current?.pause?.();
        }
        finishCross?.();
      }, 0);
    }, [mounted, visible, prefersStill, finishCross]);

    useWatchLayout(() => {
      if (!mounted || !scene || !stageRef.current || closingRef.current) return;
      const stage = stageRef.current;
      if (prefersStill) {
        enteredRef.current = true;
        return;
      }
      let active = true;
      const startLoop = () => {
        if (!active || !stage.isConnected) return;
        enteredRef.current = true;
        stopAnimRef.current = controller.anim.playClip(stage, "watch_loop", {
          loop: true, baseline: "start",
        });
        if (parkedRef.current) stopAnimRef.current?.pause?.();
      };
      if (enteredRef.current) startLoop();
      else {
        if (bgImgRef.current?.animate) {
          backdropAnimsRef.current.push(bgImgRef.current.animate(
            [{ transform: "scale(1.045)" }, { transform: "scale(1)" }],
            { duration: 480, easing: "cubic-bezier(.16,.88,.24,1)" },
          ));
        }
        mapRef.current?.deploy();
        const stop = controller.anim.playClip(stage, "watch_in01", { baseline: "end", onComplete: startLoop });
        if (!enteredRef.current) stopAnimRef.current = stop;
      }
      if (parkedRef.current) mapRef.current?.suspend(true);
      return () => {
        active = false;
        stopPlayback();
      };
    }, [mounted, scene, prefersStill, stopPlayback]);

    const loadingRef = React.useRef(null);
    const [showLoading, setShowLoading] = React.useState(!scene);
    useWatchLayout(() => {
      const loading = loadingRef.current;
      if (!loading || !mounted) return;
      loading.inert = !!scene;
      return mixWatchLayer(loading, scene ? 0 : 1, prefersStill ? 0 : 180, () => {
        if (scene) setShowLoading(false);
      }, 0);
    }, [mounted, scene, prefersStill]);

    // Never rebind a visible tile to its new action mid-frame. Hide the
    // old view, restore the destination's saved arc offscreen, then reveal.
    const panelMotion = React.useRef({ positions:new Map(), effect:null, target:null });
    const selectRightMode = React.useCallback((mode, nextPage = 0) => {
      const flow = panelMotion.current;
      const scroll = stageRef.current?.querySelector(".ef-ugui-scroll");
      const from = rightMode + ":" + page;
      const to = mode + ":" + nextPage;
      if (flow.target === to || (!flow.target && from === to)) return;
      if (scroll) flow.positions.set(from, scroll.scrollTop);
      const commit = () => {
        if (flow.target !== to) return;
        flow.target = null;
        setRightMode(mode);
        setPage(nextPage);
      };
      flow.target = to;
      const interrupted = flow.effect && scroll ? getComputedStyle(scroll) : null;
      const start = {opacity:interrupted?.opacity || "1", translate:interrupted?.translate || "none"};
      flow.effect?.cancel();
      flow.effect = null;
      if (!scroll?.animate || prefersStill) { commit(); return; }
      if (from === to) {
        flow.target = null;
        flow.effect = scroll.animate([start, {opacity:1, translate:"none"}], {duration:125, easing:"ease-out"});
        const resume = flow.effect;
        resume.onfinish = () => { if (flow.effect === resume) flow.effect = null; };
        return;
      }
      const out = scroll.animate([start, {opacity:0, translate:mode === "panels" ? "10px 0" : "-10px 0"}],
        {duration:84, easing:"ease-in", fill:"forwards"});
      flow.effect = out;
      out.onfinish = () => { if (flow.effect === out) commit(); };
    }, [rightMode, page, prefersStill]);
    useWatchLayout(() => {
      const flow = panelMotion.current;
      const scroll = stageRef.current?.querySelector(".ef-ugui-scroll");
      const key = rightMode + ":" + page;
      const changed = flow.key && flow.key !== key;
      flow.key = key;
      flow.target = null;
      flow.effect?.cancel();
      flow.effect = null;
      if (!scroll || !changed) return;
      scroll.scrollTop = flow.positions.get(key) || 0;
      arc?.sync(scroll);
      if (prefersStill || !scroll.animate) return;
      const incoming = scroll.animate([
        { opacity:0, translate:rightMode === "panels" ? "-12px 0" : "12px 0" },
        { opacity:1, translate:"none" },
      ], { duration:165, easing:"cubic-bezier(.2,.75,.25,1)" });
      flow.effect = incoming;
      incoming.onfinish = () => { if (flow.effect === incoming) flow.effect = null; };
    }, [rightMode, page, prefersStill, mounted, scene]);
    useWatchLayout(() => () => {
      const flow = panelMotion.current;
      flow.effect?.cancel();
      flow.effect = flow.target = null;
    }, []);

    const runAfterClose = React.useCallback((fn) => {
      if (typeof fn !== "function") return;
      const ticket = watchWorkspaceOwner;
      const raf = typeof requestAnimationFrame === "function" ? requestAnimationFrame : cb => setTimeout(cb, 16);
      let tries = 0;
      const handOver = () => {
        if (hostPanel?.isConnected && ++tries < 12) { raf(handOver); return; }
        try { fn(); }
        finally {
          // Let React commit the target session before its first visible frame.
          raf(() => raf(() => releaseWatchWorkspace(ticket)));
        }
      };
      raf(handOver);
    }, [hostPanel]);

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
      const extensions = settingGridItems.filter(item =>
        /插件|扩展|服务连接|MCP|plugin|marketplace|extension|connector/i.test(item.label));
      const tabs = {panels:"功能", settings:"设置"};
      if (!panelGridItems.length) delete tabs.panels;
      if (extensions.length) tabs.plugins = "扩展";
      const modeKey = tabs[rightMode] ? rightMode : "settings";
      const allItems = modeKey === "panels" ? panelGridItems : modeKey === "plugins" ? extensions :
        settingGridItems.filter(item => !extensions.includes(item));
      const pageSize = RIGHT_CELL_PATHS.length;
      const pageCount = Math.ceil(allItems.length / pageSize);
      const currentPage = Math.min(page, Math.max(0, pageCount - 1));
      const rightItems = allItems.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
      const rowCount = Math.ceil(rightItems.length / 2);
      const tileTitle = tabs[modeKey];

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
          className: "ef-watch-state",
          styleOverride: { opacity: cfg.sfxEnabled ? 1 : 0.65 },
          onClick: toggleSfx,
        },
        "Content/WatchNode/canvas_watch/TopLeftBtnNode/TopLeftBtn1/btn_1Node/btn/Shadow": {
          spriteUrl: "/endfield-theme/assets/img/audio_normal.png",
          alternateSprite: "/endfield-theme/assets/img/audio_mute.png", alternateActive: !cfg.sfxEnabled,
          preserveAspect: true,
        },
        "Content/WatchNode/canvas_watch/TopLeftBtnNode/TopLeftBtn1/btn_1Node/btn/Icon": {
          spriteUrl: "/endfield-theme/assets/img/audio_normal.png",
          alternateSprite: "/endfield-theme/assets/img/audio_mute.png", alternateActive: !cfg.sfxEnabled,
          preserveAspect: true,
        },
        "Content/WatchNode/canvas_watch/TopLeftBtnNode/TopLeftBtn3": {
          label: "动态效果 · " + (cfg.motion === "extreme" ? "完整" : cfg.motion === "standard" ? "标准" : "精简"),
          className: "ef-watch-state",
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
              src: watchCardArt(cfg.cardArt),
              alt: "", className: "ef-ugui-op-bg",
            }),
            h("div", { className: "ef-ugui-op-avatar" },
              h(WatchPicture, {
                src: cfg.customAvatar || opAvatar,
                fallback: "/endfield-theme/assets/img/avatar_operator.png",
                className: "ef-ugui-op-portrait",
              }),
            ),
            h("div", { className: "ef-ugui-op-meta" },
              h("div", { className: "ef-ugui-op-uid", title:terminalInfo || undefined }, terminalInfo || "ENDFIELD INDUSTRIES"),
              h("div", { className: "ef-ugui-op-row" },
                h("span", { className: "ef-ugui-op-name", title:cfg.operatorName || opName }, cfg.operatorName || opName),
              ),
              h("div", { className: "ef-ugui-op-status" }, h(WatchLabel, {value:busy ? "任务执行中" : "终端在线"})),
            ),
          ),
        },
        "Content/WatchNode/canvas_watch/RightBottomNode/BannerNode/BannerList": {
          customOverlay: h("div", { className: "ef-ugui-banner-card" },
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
            h("div", { className: "ef-ugui-banner-tabs", role: "group", "aria-label": tileTitle, "data-mode": modeKey, "data-count": Object.keys(tabs).length, "data-tab-index": Object.keys(tabs).indexOf(modeKey), "data-paged": pageCount > 1 },
              ...Object.keys(tabs).map((mode) => h("button", {
                key: mode, type: "button", "aria-pressed": modeKey === mode,
                className: modeKey === mode ? "ef-ugui-btab active" : "ef-ugui-btab",
                onClick: (e) => {
                  e.stopPropagation();
                  controller.audio.play("click");
                  selectRightMode(mode);
                },
              }, tabs[mode])),
              h("button", {
                type: "button", className: "ef-ugui-btab ef-ugui-next", disabled: pageCount <= 1, "aria-hidden": pageCount <= 1,
                "aria-label": "下一页",
                onClick: (e) => {
                  e.stopPropagation();
                  controller.audio.play("click");
                  selectRightMode(modeKey, (currentPage + 1) % pageCount);
                },
              }, h(WatchLabel, {value:(currentPage + 1) + " / " + pageCount})),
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

      // Bind shortcuts to host actions. Never synthesize a session or workspace.
      const basePath = "Content/WatchNode/canvas_watch/LeftBottomNode/LeftBottomNode01/";
      const slots = [
        ["CharInfoBtnNode","CharInfoBtnShadow/Btn/","Icon"],
        ["ActivityBtnNode","ActivityBtnShadow/Btn/","Icon"],
        ["GachaBtnNode","GachaBtnShadow/Btn/","Icon01"],
        ["PurchaseNode/PurchaseBtnNode","Btn/","Icon"],
      ];
      const workspace = () => {
        const target = document.querySelector(".WOwLGG_workspace,.GRgSLq_cardWorkspaceTrigger") ||
          document.querySelector(".wnFoaW_projectRow.wnFoaW_folderActive,.wnFoaW_projectRow:has(.wnFoaW_folderActive)") ||
          document.querySelector(".wnFoaW_projectRow");
        if (!target) return showToast("暂无可用工作区");
        requestClose(() => runAfterClose(() => {
          if (target.matches(".wnFoaW_projectRow")) {
            document.querySelector(".wtg9ga_root.wtg9ga_collapsed .wtg9ga_toggle")?.click();
            target.scrollIntoView({block:"nearest",behavior:prefersStill?"instant":"smooth"});
            target.focus({preventScroll:true});
          } else target.click();
        }));
      };
      const actions = { new:triggerNewSession, palette:cyclePreset, workspace };
      const icons = { new:"/endfield-theme/assets/watch_sprites/sns_icon.png",
        agent:"/endfield-theme/assets/watch_sprites/charfomation_icon.png",
        palette:"/endfield-theme/assets/img/icon_settings_video.png",
        workspace:"/endfield-theme/assets/watch_sprites/btn_techtree.png" };
      slots.forEach(([node, child, icon], i) => {
        const id = cfg.watchKeys[i];
        const [label, english] = WATCH_ACTIONS[id];
        const key = basePath + node;
        const button = key + "/" + child;
        b[key] = { label, onClick:actions[id] || (() => {
          const dest = settingGridItems.find(item => item.label === label || item.label.toLowerCase() === english.toLowerCase());
          if (dest) dest.onClick();
          else if (id === "archive") showToast("未找到归档设置");
          else openWatchSettings(label);
        }) };
        b[button+icon] = { spriteUrl:icons[id] || resolveSettingIconUrl(label,i),
          colorOverride:[.192,.192,.192,1], preserveAspect:true };
        b[button+"Text"] = { animateLabel:true, textOverride:id === "palette" ?
          "配色·" + (PRESET_LABEL[cfg.preset] || "自动") : label };
      });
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
          fontSizeOverride: item.label.length > 12 ? 15 : item.label.length > 6 ? 17 : 19,
          className: "ef-ugui-tile-label",
          styleOverride: { width: "127px", left: "calc(50% - 63.5px)", top: "88px", height: "40px", transform: "none" },
        };
      }

      return { bindings: b, forceActivePaths: fActive, hidePaths: hPaths };
    }, [scene, sections, panels, recentSessions, navigateSession, convoTitle, rightMode, page, cfg.preset, cfg.sfxEnabled, cfg.motion,
        prefersStill, cfg.customAvatar, cfg.operatorName, cfg.watchKeys, cfg.cardArt, terminalInfo, opName, opAvatar, busy, arc,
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
        h(WatchPicture, {
          containerRef: bgImgRef, className: "ef-wpc-bg",
          src: cfg.customWatchBg, fallback: "/endfield-theme/assets/img/bg_loading_dijiang_1.png",
        }),
        h("div", { className: "ef-wpc-vignette" }),
      ),
      h(WatchToast, {message:toast}),
      scene && h(UguiSceneViewport, { scene, bindings, forceActivePaths, hidePaths, audio: controller.audio, stageRef }),
      showLoading && h("div", {
        ref: loadingRef, className: "ef-ugui-loading", role: "status",
        style: { position: "absolute", inset: 0, zIndex: 1 },
      },
        h("span", { style: { display: "grid" } },
          ...["正在连接终端…", "终端资源加载失败"].map((message, i) => h("span", {
            key: message, "aria-hidden": !!i !== loadFailed,
            style: { gridArea: "1 / 1", opacity: !!i === loadFailed ? 1 : 0, transition: prefersStill ? "none" : "opacity 150ms" },
          }, message))),
        h("button", { type: "button", disabled: !loadFailed,
          style: { opacity: loadFailed ? 1 : 0, transition: prefersStill ? "none" : "opacity 150ms" },
          onClick: () => setRetry((v) => v + 1) }, "重试"),
        h("button", { type: "button", onClick: () => requestClose() }, "关闭"),
      ),
    );
  }

  WatchHubOverlay.displayName = "EndfieldWatchHubOverlay";
  return WatchHubOverlay;
}
