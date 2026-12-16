import { bindConversationMotion, makePopupMotion } from "./shell-motion.js";
import { makeRadialSettingsBridge, makeWatchHubOverlay } from "./radial-settings.js";

// Track only changed branches. A streamed text node needs no selector queries,
// and a detached subtree can be retired by testing the small set of live markers.
function observeShellActivity(controller, setBusy, reduced) {
  const popupFx = reduced ? null : makePopupMotion();
  const streams = new Set(document.querySelectorAll("[data-streaming]"));
  const approvals = new Set(document.querySelectorAll("[data-approval-key]"));
  let busy = streams.size > 0;
  let waiting = approvals.size > 0;
  let settleTimer;
  setBusy(busy);
  const popup = '[role="dialog"],[role="menu"],[role="listbox"]';
  const markers = '[data-streaming],[data-approval-key],' + popup;
  const visit = (node) => {
    if (node.hasAttribute("data-streaming")) streams.add(node);
    if (node.hasAttribute("data-approval-key")) approvals.add(node);
    if (!node.matches(popup) || node.closest(".ef-hud-root,.ef-wpc-overlay,[data-ef-popup-tail]") ||
        node.matches('[data-shortcut-modal="settings"]')) return;
    popupFx?.show(node);
    if (node.closest("[data-shortcut-modal]") && !node.matches('[role="menu"],[role="listbox"]')) return;
    controller.audio.play("open");
    if (!reduced && node.matches('[role="dialog"]') && !node.classList.contains("ef-wpc-overlay")) {
      controller.anim.playClip(node, "loginalertdialog_in", { baseline: "end" });
    }
  };
  const obs = new MutationObserver((changes) => {
    let changed = false, retired = false;
    for (const m of changes) {
      if (m.type === "attributes") {
        const items = m.attributeName === "data-streaming" ? streams : approvals;
        if (m.target.hasAttribute(m.attributeName)) items.add(m.target);
        else items.delete(m.target);
        changed = true;
        continue;
      }
      if (m.removedNodes.length) {
        if (streams.size || approvals.size) changed = true;
        if (popupFx?.size) retired = true;
      }
      for (const node of m.addedNodes) {
        if (node.nodeType !== 1 || !node.isConnected ||
            node.matches("[data-ef-popup-tail],.ef-hud-root,.ef-boot-overlay,.ef-click-burst,.ef-scenery,.ef-wpc-overlay")) continue;
        if (node.matches(markers)) { visit(node); changed = true; }
        if (node.childElementCount && !node.closest(".ef-hud-root,[data-lexical-editor]")) {
          for (const child of node.querySelectorAll(markers)) { visit(child); changed = true; }
        }
      }
    }
    if (retired) popupFx.retire();
    if (!changed) return;
    for (const list of [streams, approvals]) for (const node of list) if (!node.isConnected) list.delete(node);
    if (approvals.size && !waiting) controller.audio.play("alert");
    waiting = approvals.size > 0;
    if (streams.size) {
      clearTimeout(settleTimer);
      settleTimer = null;
      if (!busy) { busy = true; setBusy(true); }
    } else if (busy && !settleTimer) {
      // A transition from reasoning to an answer briefly removes both markers.
      settleTimer = window.setTimeout(() => {
        settleTimer = null;
        busy = false;
        setBusy(false);
        controller.audio.play("complete");
      }, 220);
    }
  });
  obs.observe(document.body, { childList: true, subtree: true, attributes: true,
    attributeFilter: ["data-streaming", "data-approval-key"] });
  return () => { obs.disconnect(); popupFx?.dispose(); clearTimeout(settleTimer); };
}

function bindShellFeedback(controller, ripple, sound, reduced) {
  const control = "button:not(:disabled),[role=button],[role=menuitem],a[href]";
  const owned = ".ef-wpc-overlay,.ef-boot-overlay,[data-ef-radial-open]";
  const pick = (e) => e.target instanceof Element ? e.target.closest(control) : null;
  const abort = new AbortController();
  const listen = (event, fn) => document.addEventListener(event, fn,
    { capture: true, passive: true, signal: abort.signal });
  const bursts = new Set();
  if (ripple && !reduced) listen("pointerdown", (event) => {
    const target = pick(event);
    if (event.button !== 0 || !target || event.clientY < 36 || target.closest(".ef-boot-overlay")) return;
    if (bursts.size >= 5) return;
    const fx = document.createElement("img");
    fx.className = "ef-click-burst";
    fx.alt = "";
    fx.src = "/endfield-theme/assets/watch_sprites/deco_ring_01.png";
    fx.style.left = event.clientX + "px";
    fx.style.top = event.clientY + "px";
    const remove = () => { fx.remove(); bursts.delete(fx); };
    fx.addEventListener("animationend", remove, { once: true });
    fx.addEventListener("animationcancel", remove, { once: true });
    bursts.add(fx);
    document.body.appendChild(fx);
  });
  if (sound) {
    listen("click", (event) => {
      const target = pick(event);
      if (!target || target.closest(owned + ",[data-ef-watch]")) return;
      controller.audio.play(target.matches(".GRgSLq_primary") ? "send" : "click");
    });
    if (!reduced) listen("pointerover", (event) => {
      const target = pick(event);
      if (!target || (event.relatedTarget instanceof Node && target.contains(event.relatedTarget)) || target.closest(owned)) return;
      controller.audio.play("hover");
    });
    listen("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing && !e.shiftKey && !e.repeat &&
          e.target instanceof Element && e.target.closest("[data-composer-seat] [contenteditable=true]")) {
        controller.audio.play("send");
      }
    });
  }
  return () => { abort.abort(); for (const fx of bursts) fx.remove(); };
}

export function makeHudOverlay(React, ReactDOM, controller) {
  const h = React.createElement;
  const RadialBridge = React.memo(makeRadialSettingsBridge(React, ReactDOM, controller));
  const WatchHubOverlay = React.memo(makeWatchHubOverlay(React, controller));

  function Clock() {
    const now = () => new Date().toTimeString().slice(0, 5);
    const [time, tick] = React.useState(now);
    React.useEffect(() => {
      let timer;
      const sync = () => {
        clearTimeout(timer);
        if (document.hidden) return;
        tick(now());
        timer = window.setTimeout(sync, 60020 - (Date.now() % 60000));
      };
      sync();
      document.addEventListener("visibilitychange", sync);
      return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", sync); };
    }, []);
    return h("time", { className: "ef-hud-clock" }, time);
  }

  function Boot({ done, plate }) {
    const ref = React.useRef(null);
    const spinner = React.useRef(null);
    React.useEffect(() => {
      controller.audio.play("boot");
      const deco = controller.anim.playClip(ref.current, "commondecoline_in", { baseline: "end" });
      const spin = controller.anim.playClip(spinner.current, "loadingicon_loop", { loop: true, baseline: "start" });
      const timer = window.setTimeout(done, 1250);
      window.addEventListener("keydown", done, true);
      return () => {
        window.removeEventListener("keydown", done, true);
        clearTimeout(timer);
        deco();
        spin();
      };
    }, [done]);
    return h("button", { className: "ef-boot-overlay", ref: plate, type: "button", onClick: done, "aria-label": "跳过开场" },
      h("span", { className: "ef-boot-box", ref },
        h("img", { src: "/endfield-theme/assets/img/login_endfield_logo.png", alt: "终末地工业", className: "ef-boot-logo", "data-ef-node": "Ring1" }),
        h("img", { src: "/endfield-theme/assets/img/login_deco_line02.png", alt: "", className: "ef-boot-line", "data-ef-node": "LineLongAnim" }),
        h("span", { "data-ef-node": "Text2", className: "ef-boot-sub" }, "ENDFIELD INDUSTRIES")),
      h("span", { className: "ef-boot-state" },
        h("img", { src: "/endfield-theme/assets/img/login_loading_icon.png", ref: spinner, alt: "" }), "PRTS"));
  }

  function HudOverlay() {
    const [cfg, setCfg] = React.useState(() => controller.getConfig());
    const [busy, setBusy] = React.useState(false);
    const [boot, setBoot] = React.useState(() => controller.shouldShowBoot());
    const [open, setOpen] = React.useState(false);
    const [watchHomeOpen, setWatchHomeOpen] = React.useState(false);
    const reduced = cfg.motion === "reduced";
    const close = React.useCallback(() => setOpen(false), []);
    const plate = React.useRef(null);
    const exit = React.useRef(null);
    const done = React.useCallback(() => {
      controller.markBootDone();
      const el = plate.current;
      if (!el?.animate || controller.getConfig().motion === "reduced" || !controller.getConfig().enabled) {
        exit.current?.cancel();
        exit.current = null;
        setBoot(false);
        return;
      }
      if (exit.current) return;
      el.style.pointerEvents = "none";
      const fade = exit.current = el.animate([{ opacity: getComputedStyle(el).opacity }, {opacity: 0}],
        { duration: 160, easing: "ease-out", fill: "forwards" });
      fade.onfinish = fade.oncancel = () => {
        if (exit.current !== fade) return;
        exit.current = null;
        setBoot(false);
      };
    }, []);
    React.useEffect(() => () => {
      const previous = exit.current;
      exit.current = null;
      previous?.cancel();
    }, []);
    React.useEffect(() => {
      if (cfg.enabled && !reduced) return bindConversationMotion();
    }, [cfg.enabled, reduced]);

    React.useEffect(() => controller.subscribe(setCfg), []);
    React.useEffect(() => controller.onReplayBoot(() => {
      if (controller.getConfig().enabled && controller.getConfig().motion !== "reduced") setBoot(true);
    }), []);
    React.useEffect(() => {
      if (!cfg.enabled) { close(); done(); return; }
      if (reduced) done();
      const off = controller.onToggleWatchHub((force) => {
        done();
        if (controller.getConfig().radialSettings) {
          const panel = document.querySelector('[data-shortcut-modal="settings"]');
          if (panel) {
            if (force !== true || !panel.hasAttribute("data-ef-watch-home"))
              panel.dispatchEvent(new Event("ef-toggle-watch"));
            return;
          }
          if (force === false) {
            setOpen(false);
            return;
          }
          controller.consumePendingSection();
          if (controller.openNativeSettings()) return;
        }
        setOpen((was) => typeof force === "boolean" ? force : !was);
      });
      const key = (e) => {
        if (e.altKey && !e.ctrlKey && !e.metaKey && !e.repeat && !e.isComposing && e.key.toLowerCase() === "w") {
          e.preventDefault();
          controller.toggleWatchHub();
        }
      };
      window.addEventListener("keydown", key, true);
      return () => { off(); window.removeEventListener("keydown", key, true); };
    }, [cfg.enabled, reduced, done, close]);
    React.useEffect(() => {
      if (cfg.enabled)
        return observeShellActivity(controller, setBusy, reduced);
    }, [cfg.enabled, reduced]);
    React.useEffect(() => {
      if (cfg.enabled && (cfg.sfxEnabled || cfg.clickRipple && !reduced))
        return bindShellFeedback(controller, cfg.clickRipple, cfg.sfxEnabled, reduced);
    }, [cfg.enabled, cfg.clickRipple, cfg.sfxEnabled, reduced]);

    if (!cfg.enabled) return null;
    return h("div", { className: "ef-hud-root" },
      cfg.hudChrome && h("div", { className: "ef-hud-titlebar-cluster", role: "group", "aria-label": "终末地快捷操作" },
        h("button", { type: "button", className: "ef-hud-btn ef-watch-key", "data-ef-watch": "", "aria-expanded": open || watchHomeOpen,
          onClick: () => controller.toggleWatchHub(), title: "终末地菜单  Alt + W", "aria-keyshortcuts": "Alt+W" },
          h("img", { src: "/endfield-theme/assets/watch_sprites/icon_explore.png", alt: "" }), "WATCH"),
        h("span", { className: "ef-hud-dot", "data-busy": busy ? "1" : "0", title: busy ? "生成中" : "就绪" }), h(Clock)),
      boot && !reduced && (ReactDOM?.createPortal ? ReactDOM.createPortal(h(Boot, { done, plate }), document.body) : h(Boot, { done, plate })),
      ReactDOM?.createPortal
        ? ReactDOM.createPortal(h(WatchHubOverlay, { open, onClose: close, busy }), document.body)
        : h(WatchHubOverlay, { open, onClose: close, busy }),
      h(RadialBridge, { busy, onWatchHomeChange: setWatchHomeOpen }));
  }
  HudOverlay.displayName = "EndfieldHudOverlay";
  return HudOverlay;
}

