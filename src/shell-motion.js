// Only rare, whole-layout edits need an old and new compositor frame.
// Sliders, stream updates and Watch navigation never snapshot the document.
export function makeAppearanceTransition(ReactDOM) {
  let active, pending;
  const release = () => {
    active?.skipTransition();
    active = pending = null;
    if (typeof document !== "undefined") document.documentElement?.removeAttribute("data-ef-appearance");
  };
  const swap = (apply, enabled) => {
    if (typeof document === "undefined" || !document.body || !enabled || document.hidden) {
      release();
      apply();
      return;
    }
    if (pending) { pending.apply = apply; return; }
    if (!document.startViewTransition || (document.activeViewTransition && document.activeViewTransition !== active)) {
      apply();
      const target = document.querySelector('[data-shortcut-modal="settings"], [data-conversation-content]');
      target?.animate?.([{opacity: .7}, {opacity: 1}], {duration: 160, easing: "ease-out"});
      return;
    }
    active?.skipTransition();
    const request = pending = { apply };
    const commit = () => {
      if (pending !== request) return;
      pending = null;
      if (ReactDOM?.flushSync) ReactDOM.flushSync(request.apply);
      else request.apply();
    };
    document.documentElement.setAttribute("data-ef-appearance", "");
    try {
      const transition = active = document.startViewTransition(commit);
      const finish = () => {
        if (active === transition) {
          active = null;
          document.documentElement.removeAttribute("data-ef-appearance");
        }
      };
      transition.ready.catch(() => {});
      transition.finished.then(finish, finish);
    } catch {
      commit();
      release();
    }
  };
  return { swap, release, queued: () => !!pending };
}

// Work on the native scroll surface, never the fixed titlebar or the editor.
// A navigation intent fades the old surface slightly. Only a committed host
// session/phase change reveals the new surface. Cancelled actions recover too.
export function bindConversationMotion() {
  const paneSelector = '[data-conversation-content]:not([data-conversation-variant="embedded"])';
  const rowSelector = '.wnFoaW_sessionRow,.wtg9ga_newSession,.an3WzG_tab,.wtg9ga_panelRow';
  const active = new Map();
  const abort = new AbortController();
  const surface = pane => pane?.querySelector('[data-conversation-scroll],.an3WzG_scrollBody');
  const covered = () => document.hidden || document.body.hasAttribute("data-ef-surface-open") ||
    document.documentElement.hasAttribute("data-ef-appearance");
  const play = (node, entering) => {
    if (!node?.animate || !node.isConnected || covered()) return;
    const old = active.get(node);
    const computed = old ? getComputedStyle(node) : null;
    const start = computed ? Number(computed.opacity) : 1;
    const offset = computed?.translate;
    old?.cancel();
    const frames = entering
      ? [{ opacity: Math.min(start, .36), translate: offset && offset !== "none" ? offset : "0 5px" }, { opacity: 1, translate: "0 0" }]
      : [{ opacity: start }, { opacity: .58, offset: .32 }, { opacity: 1 }];
    const animation = node.animate(frames, { duration: entering ? 230 : 290, easing: entering ? "cubic-bezier(.2,.74,.24,1)" : "ease-in-out" });
    active.set(node, animation);
    animation.onfinish = animation.oncancel = () => {
      if (active.get(node) === animation) active.delete(node);
    };
  };
  const before = e => {
    if (covered() || e.defaultPrevented || e.isComposing || e.repeat || e.altKey || e.shiftKey ||
        !(e.target instanceof Element) || e.target.closest('[role=dialog],.ef-wpc-overlay')) return;
    const key = e.type === "keydown";
    if (key ? e.key !== "Enter" && e.key !== " " && !((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "n") : e.button !== 0) return;
    const row = e.target.closest(rowSelector);
    if (row?.matches(".wnFoaW_selected,.an3WzG_tabActive,.wtg9ga_panelActive")) return;
    let pane;
    if (row || key && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "n") pane = document.querySelector(paneSelector);
    else if (e.target.closest(key ? '[contenteditable=true]' : '.GRgSLq_primary')) {
      if (key && e.key !== "Enter") return;
      pane = e.target.closest('[data-content-phase="hero"]');
    }
    play(surface(pane), false);
  };
  for (const event of ["pointerdown", "keydown"]) document.addEventListener(event, before, { capture: true, passive: true, signal: abort.signal });
  const observer = new MutationObserver(records => {
    if (covered()) return;
    const panes = new Set();
    for (const { target, oldValue, attributeName } of records) {
      if (!target.isConnected || !target.matches(paneSelector) || target.getAttribute(attributeName) === oldValue) continue;
      panes.add(target);
    }
    for (const pane of panes) play(surface(pane), true);
  });
  observer.observe(document.body, { subtree: true, attributes: true, attributeOldValue: true,
    attributeFilter: ["data-content-phase", "data-conversation-session"] });
  return () => {
    observer.disconnect();
    abort.abort();
    for (const a of active.values()) a.cancel();
    active.clear();
  };
}

// React may remove portals before an exit animation can run. Cache only their
// geometry, then fade an inert paint layer. Never retain live controls, IDs,
// forms, links, custom elements, or application listeners after dismissal.
export function makePopupMotion() {
  const open = new Map(), tails = new Set();
  const measure = el => {
    if (!open.has(el) || !el.isConnected) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const css = getComputedStyle(el);
    open.set(el, { rect, color: css.color, background: css.backgroundColor, border: css.borderRadius, shadow: css.boxShadow });
  };
  const resize = typeof ResizeObserver === "function" ? new ResizeObserver(entries => {
    for (const {target} of entries) measure(target);
  }) : null;
  const show = el => {
    if (open.has(el) || !el.animate || el.closest(".ef-wpc-overlay,[data-ef-popup-tail]")) return;
    open.set(el, null);
    resize?.observe(el);
    if (!resize) requestAnimationFrame(() => measure(el));
    if (el.matches('[role="menu"],[role="listbox"]')) {
      el.animate([{opacity: 0, translate: "0 -4px"}, {opacity: 1, translate: "0 0"}],
        {duration: 145, easing: "cubic-bezier(.2,.72,.22,1)"});
    }
  };
  const retire = () => {
    for (const [el, info] of open) {
      if (el.isConnected) continue;
      open.delete(el);
      resize?.unobserve(el);
      if (!info || document.hidden || tails.size >= 3) continue;
      const { rect, background, border, shadow, color } = info;
      const plate = document.createElement("div");
      plate.inert = true;
      plate.setAttribute("aria-hidden", "true");
      plate.setAttribute("data-ef-popup-tail", "");
      Object.assign(plate.style, {
        position: "fixed", pointerEvents: "none", overflow: "hidden", zIndex: "1200",
        margin: "0", left: rect.left+"px", top: rect.top+"px", width: rect.width+"px", height: rect.height+"px",
        borderRadius: border, color, background: background === "rgba(0, 0, 0, 0)" ? "var(--ef-surface-elevated)" : background,
        boxShadow: shadow, contain: "strict",
      });
      // Recreate only lightweight menu typography. Complex dialogs leave a
      // short, translucent plate instead of copying sensitive form contents.
      const menu = el.matches('[role="menu"],[role="listbox"]');
      const plain = menu && el.getElementsByTagName("*").length < 90 &&
        !el.querySelector("input,textarea,form,[contenteditable],iframe,video,canvas,img");
      if (plain) {
        plate.className = el.className;
        const copy = (source, dest) => {
          for (const child of source.childNodes) {
            if (child.nodeType === 3) dest.append(child.data);
            else if (child.nodeType === 1 && /^(DIV|SPAN|BUTTON|LI|UL|P|STRONG|SMALL)$/.test(child.tagName)) {
              const part = document.createElement(child.tagName === "BUTTON" ? "div" : child.tagName);
              part.className = child.className;
              dest.append(part);
              copy(child, part);
            }
          }
        };
        copy(el, plate);
      }
      document.body.append(plate);
      tails.add(plate);
      const exit = plate.animate([{opacity: plain ? .76 : .28, scale: 1}, {opacity: 0, scale: .989}],
        { duration: plain ? 115 : 90, easing: "ease-out", fill: "forwards" });
      exit.onfinish = exit.oncancel = () => { plate.remove(); tails.delete(plate); };
    }
  };
  return { show, retire, get size() { return open.size; }, dispose() {
    resize?.disconnect();
    open.clear();
    for (const el of tails) el.remove();
    tails.clear();
  }};
}
