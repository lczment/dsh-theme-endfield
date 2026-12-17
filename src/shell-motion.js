import { terminalFrames } from "./terminal.js";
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

// Keep a single compositor layer per kind, regardless of history length.
// The avatar and bubble ride together; short-lived process notes clear first.
const chatRowSelector = "[data-chat-node-key],[data-chat-group-key][data-step-process]";
const chatExitFadeMs = {reply:220, user:195, process:155};
function chatExitPart(row) {
  const kind = row.dataset.chatFlowKind;
  if (kind === "user" || kind === "steering" || kind === "input-message") return "user";
  if (row.hasAttribute("data-step-process") || row.hasAttribute("data-turn-process-member") ||
      row.dataset.chatGroupPart === "reasoning" ||
      /^(turn-process|tool-call|tool-result|reasoning|compaction-progress)$/.test(kind)) return "process";
  return "reply";
}

// The host can replace the chat synchronously on click. Keep only the
// visible rows for the exit, without delaying or replaying the native event.
function snapshotChat(pane, view, unfolding) {
  if (!view || pane.dataset.contentPhase !== "active") return null;
  const scroll = view.closest("[data-conversation-scroll],.an3WzG_scrollBody");
  if (!scroll) return null;
  const bounds = scroll.getBoundingClientRect();
  const bottom = Math.min(bounds.bottom, scroll.querySelector("[data-composer-seat]")?.getBoundingClientRect().top ?? bounds.bottom);
  if (bottom <= bounds.top) return null;
  const layer = document.createElement("div");
  layer.inert = true;
  layer.setAttribute("aria-hidden","true");
  layer.className = "ef-chat-exit";
  layer.style.cssText = "position:fixed;pointer-events:none;overflow:clip;contain:layout style size;z-index:1;"
    + "left:"+bounds.left+"px;top:"+bounds.top+"px;width:"+bounds.width+"px;height:"+(bottom-bounds.top)+"px";
  // If another card is activated during the wipe, only take the part
  // already visible. Otherwise a full intermediate reply flashes on exit.
  if (unfolding) {
    const {x,y,painted} = unfolding;
    layer.style.clipPath = "circle("+painted+"px at "+
      (x-bounds.left)+"px "+(y-bounds.top)+"px)";
  }
  // Keep the moving layer edges outside the stationary viewport clip.
  // Fractional intersections here otherwise need a new antialiasing pass.
  const bleed = 18;
  const origin = {left:bounds.left-bleed, top:bounds.top-bleed};
  const strips = new Map(), scrollOffsets = [];
  const style = getComputedStyle(view);
  layer.style.setProperty("--dsh-chat-content-width",style.getPropertyValue("--dsh-chat-content-width"));
  layer.style.font = style.font;
  layer.style.color = style.color;
  const rows = view.querySelectorAll(chatRowSelector);
  let budget = 1000;
  // Seek to the visible region before spending the copy budget on tokens
  // or paragraphs. Preserve the space and collapsed margins of the prefix.
  function visibleWindow(source, target) {
    const lines = source.children;
    const firstAt = y => {
      let lo = 0, hi = lines.length;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (lines[mid].getBoundingClientRect().bottom < y) lo = mid + 1;
        else hi = mid;
      }
      return lo;
    };
    const index = Math.max(0, firstAt(bounds.top) - 2);
    const end = lines[firstAt(bottom) + 2];
    if (!index) return [source.firstChild, end];
    const first = lines[index], prev = lines[index-1];
    const gap = document.createElement("span");
    const top = lines[0].getBoundingClientRect().top;
    gap.style.cssText = "display:block;flex:none";
    if (source.matches("pre,code,pre > span")) {
      gap.style.height = (first.getBoundingClientRect().top - top)+"px";
    } else {
      gap.style.height = (prev.getBoundingClientRect().bottom - top)+"px";
      gap.style.marginTop = getComputedStyle(lines[0]).marginTop;
      gap.style.marginBottom = getComputedStyle(prev).marginBottom;
      if (source.localName === "ol") target.start = source.start + (source.reversed ? -index : index);
    }
    target.append(gap);
    return [first, end];
  }
  function place(item,rect,origin) {
    Object.assign(item.style,{position:"absolute",boxSizing:"border-box",margin:"0",transform:"none",translate:"none",
      top:(rect.top-origin.top)+"px",left:(rect.left-origin.left)+"px",width:rect.width+"px"});
  }
  // Process groups have their own scrollport and inter-row gaps. Recreating
  // their entire list would scroll back to the first step on the exit frame.
  function copyProcess(content, target) {
    const box = content.parentElement.getBoundingClientRect();
    Object.assign(target.style,{position:"relative",overflow:"clip",height:box.height+"px"});
    const top = Math.max(bounds.top,box.top);
    const end = Math.min(bottom,box.bottom);
    if (top >= end) return target;
    for (const child of content.children) {
      if (budget <= 0) break;
      const rect = child.getBoundingClientRect();
      if (!rect.height || rect.bottom <= top) continue;
      if (rect.top >= end) break;
      const item = copy(child);
      if (!item) continue;
      place(item,rect,box);
      target.append(item);
    }
    return target;
  }
  // Avoid deep clones, custom element constructors, IDs, media requests,
  // form controls and host data hooks in this inert, short-lived paint layer.
  function copy(node) {
    if (--budget < 0) return null;
    if (node.nodeType === 3) return node.cloneNode();
    if (node.nodeType !== 1 || node.hidden || node.localName.includes("-") ||
        node.matches("script,style,link,iframe,object,embed,audio,video,input,textarea,select,source,image,use")) return null;
    if (node.localName === "img" && (!node.complete || !node.currentSrc)) return null;
    const el = document.createElementNS(node.namespaceURI,node.localName);
    for (const attr of node.attributes) {
      if (/^(class|style|dir|width|height|start|reversed|viewBox|d|points|fill|stroke|stroke-width|data-plugin|data-message-bubble|data-chat-flow-kind|data-chat-group-part|data-turn-process-member|data-turn-process-hidden)$/.test(attr.name))
        el.setAttribute(attr.name,attr.value);
    }
    // Keep the original block and its margins, list counters and sibling
    // selectors. A plain height-only div loses every preceding paragraph gap.
    if (node.childElementCount && /^(P|DIV|LI|PRE|TABLE|SECTION|BLOCKQUOTE)$/.test(node.tagName)) {
      const rect = node.getBoundingClientRect();
      if (rect.height && (rect.bottom <= bounds.top || rect.top >= bottom)) {
        Object.assign(el.style,{boxSizing:"border-box",height:rect.height+"px"});
        return el;
      }
    }
    if (node.hasAttribute("data-step-process-content")) return copyProcess(node,el);
    // Copy the gutter without registering a second tool with the live HUD.
    if (node.matches("[data-tool],[data-program-call]")) {
      const css = getComputedStyle(node);
      el.style.borderInlineStart = css.borderInlineStart;
      el.style.paddingInlineStart = css.paddingInlineStart;
      el.style.backgroundImage = css.backgroundImage;
    }
    // A process body's visible children are already relative to its scrollport.
    if (/^(PRE|DIV|CODE|SECTION|TABLE)$/.test(node.tagName) &&
        !node.matches("[data-step-process-body],.BE0jCW_body") && (node.scrollTop || node.scrollLeft)) {
      scrollOffsets.push({el,top:node.scrollTop,left:node.scrollLeft});
    }
    if (node.localName === "img") el.src = node.currentSrc;
    if (node.localName === "button") el.type = "button";
    const [start,end] = node.childElementCount > 64 && node.matches("pre,code,pre > span,.GRA1Wq_markdown,ol,ul")
      ? visibleWindow(node,el) : [node.firstChild,null];
    for (let n=start; n && n!==end && budget>0; n=n.nextSibling) {
      const child = copy(n);
      if (child) el.append(child);
    }
    return el;
  }
  // Start at the visible end of a long history. The host normally virtualizes
  // these rows. Stop walking once the viewport is covered.
  for (let i=rows.length-1; i>=0 && budget>0; i--) {
    const row = rows[i];
    if (row.parentElement.closest(chatRowSelector)) continue;
    const rect = row.getBoundingClientRect();
    if (!rect.height || rect.top >= bottom) continue;
    if (rect.bottom <= bounds.top) break;
    const item = copy(row);
    if (!item) break;
    place(item,rect,origin);
    const part = chatExitPart(row);
    let strip = strips.get(part);
    if (!strip) {
      strip = document.createElement("div");
      strip.dataset.efExitPart = part;
      strip.style.cssText = "position:absolute;inset:-"+bleed+"px";
      strips.set(part,strip);
      layer.append(strip);
    }
    strip.prepend(item);
  }
  if (!strips.size) return null;
  return {layer,strips,scrollOffsets,opacity:Number(style.opacity)};
}

// The composer lives outside the scrolling transcript. Preserve just its
// visible counters through the host's synchronous panel replacement.
function captureStats(pane) {
  const slot = pane.querySelector('[data-composer-dock] > [data-slot="conversation.composer.dock"]');
  if (!slot || slot.hasAttribute("data-ef-stats-pending")) return;
  const style = getComputedStyle(slot);
  const opacity = Number(style.opacity);
  if (opacity < .01 || style.visibility !== "visible") return;
  const rect = slot.getBoundingClientRect();
  if (!rect.height || !rect.width) return;
  const plate = document.createElement("div");
  plate.className = "ef-chat-exit ef-stats-exit";
  plate.inert = true;
  plate.setAttribute("aria-hidden","true");
  plate.setAttribute("data-composer-dock","");
  const width = slot.parentElement.clientWidth;
  Object.assign(plate.style,{position:"fixed",zIndex:"1",display:"block",
    left:rect.left+"px",top:rect.top+"px",width:width+"px",height:rect.height+"px",
    container:"ef-dock / inline-size",font:style.font,color:style.color,opacity});
  const copy = slot.cloneNode(true);
  copy.removeAttribute("data-slot");
  copy.setAttribute("data-ef-stats-copy","");
  copy.style.width = rect.width+"px";
  for (const el of copy.querySelectorAll("[id],[data-slot-item]")) {
    el.removeAttribute("id");
    el.removeAttribute("data-slot-item");
  }
  plate.append(copy);
  return plate;
}

// A status belongs to the pane that requested it. Never hold a ready
// conversation for a minimum display time or interfere with the composer.
function makeConversationHint(reduced, t, covered) {
  let target, timer, status, leaving;
  function clear(immediate = false) {
    clearTimeout(timer);
    target = null;
    leaving?.remove();
    leaving = null;
    const el = status;
    status = null;
    if (!el) return;
    if (immediate || reduced || !el.isConnected || !el.animate) return el.remove();
    el.setAttribute("aria-hidden","true");
    leaving = el;
    const fade = el.animate([{opacity:getComputedStyle(el).opacity},{opacity:0}],
      {duration:115,easing:"ease-out",fill:"forwards"});
    fade.onfinish = fade.oncancel = () => {
      el.remove();
      if (leaving === el) leaving = null;
    };
  }
  function schedule(pane, request) {
    if (!pane || pane === target) return;
    // The host may keep the old pane mounted while opening a local session.
    // Carry the same status across that handoff without restarting its fade.
    if (request && status) {
      target = pane;
      pane.append(status);
      return;
    }
    clear(true);
    target = pane;
    timer = setTimeout(() => {
      if (!pane.isConnected || covered() || target !== pane) return;
      status = document.createElement("div");
      status.className = "ef-chat-loading";
      status.setAttribute("role","status");
      const signal = document.createElement("span");
      signal.setAttribute("aria-hidden","true");
      for (let i=0; i<3; i++) signal.append(document.createElement("i"));
      status.append(signal, t("conversationLoading"));
      pane.append(status);
      if (!reduced) status.animate?.([{opacity:0},{opacity:1}],{duration:165,easing:"ease-out"});
    },request ? Math.max(0, 300 - (performance.now() - request.start)) : 300);
  }
  return {schedule, clear};
}

// Rasterize the small, immutable light textures once. The old CSS sweep,
// masks and blurred shadows compiled several GPU pipelines on first click.
function makeConversationArt() {
  function texture(name, width, height) {
    const canvas = document.createElement("canvas");
    canvas.className = name;
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }
  const front = texture("ef-unfold-front",480,480);
  const flare = texture("ef-unfold-source",480,160);
  const arc = front.getContext("2d",{willReadFrequently:true});
  const spark = flare.getContext("2d",{willReadFrequently:true});
  if (!arc || !spark) return null;
  const gold = alpha => "rgba(255,226,42,"+alpha+")";
  const rim = arc.createRadialGradient(240,240,0,240,240,240);
  rim.addColorStop(.65,gold(0));
  rim.addColorStop(.88,gold(.045));
  rim.addColorStop(.98,gold(.14));
  rim.addColorStop(.998,gold(.47));
  rim.addColorStop(1,gold(.42));
  arc.fillStyle = rim;
  // The gradient's last color extends beyond the radius on Canvas.
  // Clip at the exact boundary used for the transcript, not the texture box.
  arc.beginPath();
  arc.arc(240,240,240,0,Math.PI*2);
  arc.fill();
  spark.scale(2,2);
  spark.translate(80,40);
  spark.save();
  spark.scale(1,.5);
  const bloom = spark.createRadialGradient(0,0,0,0,0,80);
  bloom.addColorStop(0,"#fffbd0");
  bloom.addColorStop(.09,gold(.55));
  bloom.addColorStop(.4,gold(.17));
  bloom.addColorStop(1,gold(0));
  spark.fillStyle = bloom;
  spark.fillRect(-80,-80,160,160);
  spark.restore();
  spark.fillStyle = "#fffde2";
  spark.shadowColor = "#ffe833";
  spark.shadowBlur = 18;
  spark.fillRect(-1.5,-13,3,26);
  spark.shadowBlur = 5;
  spark.fillRect(-1.5,-13,3,26);
  spark.shadowBlur = 0;
  const ray = spark.createLinearGradient(-40,0,160,0);
  ray.addColorStop(0,gold(0));
  ray.addColorStop(.2,"#fffcdc");
  ray.addColorStop(.25,gold(.9));
  ray.addColorStop(1,gold(0));
  spark.fillStyle = ray;
  spark.beginPath();
  spark.moveTo(-40,0);
  spark.lineTo(0,-1);
  spark.lineTo(160,0);
  spark.lineTo(0,1);
  spark.fill();
  const effect = document.createElement("div");
  effect.className = "ef-unfold";
  effect.inert = true;
  effect.setAttribute("aria-hidden","true");
  const field = document.createElement("div");
  field.className = "ef-unfold-field";
  field.append(front);
  effect.append(field,flare);
  return {effect, field, front, flare};
}

// The first scaled, translucent texture can trigger synchronous GPU pipeline
// creation. Prime the same two surfaces once, at idle, in a bounded area.
// Any navigation or disposal takes precedence over this optional warm-up.
function primeConversationArt(art) {
  if (!art || !window.requestIdleCallback || document.hidden) return;
  const {effect,field,front,flare} = art;
  let cleanup;
  const idle = window.requestIdleCallback(() => {
    if (document.hidden || effect.isConnected) return;
    effect.className = "ef-unfold-prime";
    field.style.cssText = "inset:0";
    front.style.cssText = "left:-4px;top:40px";
    flare.style.cssText = "left:5px;top:80px";
    document.body.append(effect);
    const light = flare.animate([
      {opacity:.1,transform:"scale(.25,.45)"}, {opacity:1,transform:"scale(1.32,.45)"}
    ],140);
    const ring = front.animate([
      {opacity:1,transform:"scale(.14)"}, {opacity:.7,transform:"scale(1.32)"}
    ],140);
    cleanup = () => {
      ring.onfinish = null;
      light.cancel();
      ring.cancel();
      effect.remove();
      effect.className = "ef-unfold";
      for (const el of [field,front,flare]) el.removeAttribute("style");
      cleanup = null;
    };
    ring.onfinish = cleanup;
  });
  return () => {
    window.cancelIdleCallback(idle);
    cleanup?.();
  };
}

// Anchor the reveal in viewport coordinates. Only the transcript is clipped:
// the composer, toolbar and sidebar stay interactive throughout.
function unfoldConversation(node, row, art) {
  if (!row?.isConnected || !node.animate || !art) return;
  const card = row.getBoundingClientRect();
  const view = node.getBoundingClientRect();
  const scroll = node.closest("[data-conversation-scroll]");
  const port = scroll?.getBoundingClientRect() || view;
  const x = card.right - row.clientLeft - 1;
  const y = card.top + card.height / 2;
  const left = Math.max(0, port.left, view.left);
  const right = Math.min(innerWidth, port.right, view.right);
  const top = Math.max(0, port.top, view.top);
  const bottom = Math.min(innerHeight, port.bottom, view.bottom,
    scroll?.querySelector("[data-composer-seat]")?.getBoundingClientRect().top ?? Infinity);
  if (!card.width || !card.height || x <= 0 || x > left + 8 || y <= 0 ||
      y >= innerHeight || right <= left || bottom <= top) return;
  const list = row.closest('[role="tree"],.wtg9ga_root');
  if (list) {
    const bounds = list.getBoundingClientRect();
    if (y < bounds.top || y > bounds.bottom) return;
  }

  const radius = Math.ceil(Math.hypot(right-x, Math.max(Math.abs(y-top),Math.abs(bottom-y)))) + 4;
  const {effect, field, front, flare} = art;
  Object.assign(flare.style,{left:x+"px",top:y+"px"});
  Object.assign(field.style,{left:left+"px",top:top+"px",width:(right-left)+"px",height:(bottom-top)+"px"});
  Object.assign(front.style,{left:(x-left)+"px",top:(y-top)+"px"});
  document.body.append(effect);
  const spark = flare.animate([
    {opacity:0, transform:"scale(.25,.45)"},
    {opacity:1, transform:"scale(.82,1)", offset:.16},
    {opacity:.62, transform:"scale(1.12,.9)",offset:.42},
    {opacity:0, transform:"scale(1.32,.45)"}
  ],{duration:310,easing:"ease-out"});
  // Only one clock advances the reveal. Commit the two edges together;
  // independent compositor animations can present different frames on a miss.
  const animation = node.animate([{opacity:0},{opacity:.9,offset:.52},{opacity:1}],
    {delay:24,duration:350,fill:"backwards",easing:"cubic-bezier(.32,.12,.3,1)"});
  const original = node.style.clipPath;
  let frame, painted = 0;
  function paint(rect, progress) {
    painted = radius*progress;
    node.style.clipPath = "circle("+painted+"px at "+(x-rect.left)+"px "+(y-rect.top)+"px)";
    front.style.transform = "scale("+painted/240+")";
    front.style.opacity = String(Math.min(1,(1-progress)*1.7));
  }
  function tick() {
    const progress = animation.effect.getComputedTiming().progress;
    if (progress == null || !node.isConnected) return;
    // The host can restore scroll position after mounting its virtual list.
    // Read the local origin before any writes, only during the 350ms reveal.
    paint(node.getBoundingClientRect(),progress);
    frame = requestAnimationFrame(tick);
  }
  paint(view,0);
  frame = requestAnimationFrame(tick);
  return {
    animation, x, y, get painted() { return painted; },
    dispose() {
      cancelAnimationFrame(frame);
      node.style.clipPath = original;
      spark.cancel();
      effect.remove();
    }
  };
}

export function bindConversationMotion(selection, reduced, t) {
  const paneSelector = '[data-conversation-content]:not([data-conversation-variant="embedded"])';
  const rowSelector = '[data-row-key^="session:"],.wnFoaW_sessionRow,.wtg9ga_newSession,.an3WzG_tab';
  const abort = new AbortController();
  const covered = () => document.hidden || document.body.hasAttribute("data-ef-surface-open") ||
    document.documentElement.hasAttribute("data-ef-appearance");
  const surface = pane => pane?.querySelector('.an3WzG_viewArea') ||
    pane?.querySelector('[data-chat-flow]');
  // DSH keys main.conversation by session incarnation. The old pane, its
  // scroller and its React children can all disappear in one commit.
  let pane = document.querySelector(paneSelector);
  let session = pane?.dataset.conversationSession;
  let phase = pane?.dataset.contentPhase;
  let pending, outgoing, incoming, waiting = false, wakeTimer;
  const ready = node => node?.firstElementChild &&
    ((!node.matches("[data-chat-flow]") && !node.querySelector("[data-chat-flow]")) ||
      node.querySelector(chatRowSelector));
  let opening, pressed, unfolding;
  const art = reduced ? null : makeConversationArt();
  let stopPrime = primeConversationArt(art);
  function takeArt() {
    stopPrime?.();
    stopPrime = null;
  }
  const awaitingPane = () => opening && session !== opening.id;
  const hint = makeConversationHint(reduced, t,
    () => covered() || (!awaitingPane() && phase !== "settling" && ready(surface(pane))));
  if (phase === "settling") hint.schedule(pane);

  // Press paints the selection immediately, but only the native click (or
  // Enter/Space) starts a load. Dragging out of the list restores selection.
  function syncPicking() {
    if (pressed || opening) document.body.setAttribute("data-ef-picking",pressed ? "press" : "open");
    else document.body.removeAttribute("data-ef-picking");
  }
  function releasePress() {
    if (!pressed) return;
    pressed.removeAttribute("data-ef-pressed");
    pressed = null;
    syncPicking();
  }
  function press(e) {
    if (!e.isPrimary || e.button !== 0 || e.defaultPrevented || e.ctrlKey || e.metaKey ||
        e.altKey || e.shiftKey || covered() || !(e.target instanceof Element) ||
        e.target.closest('button,a,input,[role=dialog],[role=menuitem],.wnFoaW_rowActions')) return;
    const row = e.target.closest('[data-row-key^="session:"]');
    if (!row || row.matches('.wnFoaW_archived,[aria-selected=true]')) return;
    releasePress();
    takeArt();
    pressed = row;
    row.setAttribute("data-ef-pressed","");
    syncPicking();
  }
  function finishOpening() {
    if (!opening) return;
    const {row, watchdog} = opening;
    opening = null;
    clearTimeout(watchdog);
    row.removeAttribute("data-ef-opening");
    syncPicking();
  }
  function beginOpening(row, event) {
    const id = row.dataset.rowKey.slice("session:".length);
    if (!id || id === session || id === opening?.id) return;
    finishOpening();
    hint.clear(true);
    takeArt();
    const request = opening = {id, row, start:performance.now()};
    row.setAttribute("data-ef-opening","");
    syncPicking();
    hint.schedule(pane, request);
    // Start on activation, before the host opens the session. The live
    // transcript stays hidden even if loading outlasts the entire exit.
    if (!reduced && !waiting && (pending || incoming)) {
      stopEntry();
      holdPane();
      exit();
    }
    const abandon = () => {
      if (opening !== request || !awaitingPane()) return;
      reset();
      if (phase === "settling") hint.schedule(pane);
    };
    // A native action can consume the click without changing selection.
    // Enter/Space are intentionally prevented by DSH even on success.
    if (event.type === "click") setTimeout(() => {
      if (event.defaultPrevented) abandon();
    },0);
    request.watchdog = setTimeout(abandon, 8000);
  }
  function dropPending() {
    clearTimeout(pending?.timer);
    pending = null;
  }
  function capture() {
    if (pending || outgoing || waiting || !pane?.isConnected || covered()) return;
    const shot = snapshotChat(pane, surface(pane), unfolding);
    if (!shot || shot.opacity < .02) return;
    shot.stats = captureStats(pane);
    pending = shot;
    // Commands without a card still wait for the host to confirm navigation.
    shot.timer = setTimeout(dropPending, 650);
  }
  function holdPane() {
    waiting = true;
    pane.setAttribute("data-ef-chat-wait","");
  }
  function releaseWait() {
    clearTimeout(wakeTimer);
    waiting = false;
    pane?.removeAttribute("data-ef-chat-wait");
  }
  function stopEntry() {
    incoming?.cancel();
    incoming = null;
    unfolding?.dispose();
    unfolding = null;
    releaseWait();
  }
  function stopExit() {
    if (!outgoing) return;
    const shot = outgoing;
    outgoing = null;
    shot.last.onfinish = shot.last.oncancel = null;
    for (const animation of shot.animations) animation.cancel();
    shot.layer.remove();
    shot.stats?.remove();
  }
  function reset() {
    dropPending();
    stopEntry();
    stopExit();
    releasePress();
    finishOpening();
    hint.clear(true);
  }
  function reveal(force = false) {
    if (!waiting || outgoing || awaitingPane() || !pane?.isConnected) return;
    if (covered() || phase === "hero") return reset();
    const node = surface(pane);
    if (!force && (phase === "settling" || !ready(node))) return;
    // The safety timeout may release an empty view. The host's explicit
    // loading phase remains authoritative until it settles or is replaced.
    const resolved = phase !== "settling";
    const source = resolved && (!force || ready(node)) ? opening?.row : null;
    if (resolved) {
      finishOpening();
      hint.clear();
    }
    releaseWait();
    if (!node?.animate || phase === "settling") return;
    unfolding = unfoldConversation(node, source, art);
    const animation = incoming = unfolding?.animation || node.animate([{opacity:0},{opacity:1}],
      {duration:245,easing:"cubic-bezier(.28,.08,.25,1)"});
    animation.onfinish = animation.oncancel = () => {
      if (incoming !== animation) return;
      unfolding?.dispose();
      unfolding = null;
      incoming = null;
    };
  }
  function exit() {
    if (!pending) return;
    const shot = outgoing = pending;
    dropPending();
    // Fixed viewport coordinates belong to the document, not the new
    // pane. Its scroll offset and lifetime are independent of this layer.
    document.body.append(shot.layer);
    shot.animations = [];
    if (shot.stats) {
      document.body.append(shot.stats);
      shot.animations.push(shot.stats.animate([{opacity:Number(shot.stats.style.opacity)},{opacity:0}],
        {duration:145,easing:"cubic-bezier(.35,0,.55,1)",fill:"forwards"}));
    }
    // Restore nested scrollers after mounting, before the first paint.
    for (const {el,top,left} of shot.scrollOffsets) el.scrollTo({top,left,behavior:"instant"});
    // Use one displacement curve for every row. Only fade times differ,
    // so the gaps between a question, its tools and its reply never shear.
    const duration = Math.max(...Array.from(shot.strips.keys(), part => chatExitFadeMs[part]));
    for (const [part,strip] of shot.strips) {
      const animation = strip.animate([
        {opacity:shot.opacity,offset:0,easing:"cubic-bezier(.35,0,.55,1)"},
        {transform:"translateY(0)",offset:0,easing:"cubic-bezier(.3,0,.28,1)"},
        {opacity:0,offset:chatExitFadeMs[part]/duration},
        {transform:"translateY(-14px)",opacity:0,offset:1}
      ],{duration,fill:"forwards"});
      shot.animations.push(animation);
      shot.last = animation;
    }
    shot.last.onfinish = shot.last.oncancel = () => {
      if (outgoing !== shot) return;
      stopExit();
      reveal();
    };
  }
  function before(e) {
    if (e.defaultPrevented || e.isComposing || e.repeat || e.altKey || e.shiftKey ||
        !(e.target instanceof Element) || covered() ||
        e.target.closest('[role=dialog],.ef-wpc-overlay,[role=menuitem],.wnFoaW_rowActions')) return;
    const newChat = (e.metaKey || e.ctrlKey) && e.key?.toLowerCase() === "n";
    if (e.type === "keydown" ? !newChat && e.key !== "Enter" && e.key !== " " : e.button !== 0) return;
    const row = e.target.closest(rowSelector);
    if (!newChat && !row) return;
    const picking = !newChat && row?.matches('[data-row-key^="session:"]');
    const control = picking && e.target.closest("button,a,input");
    if (picking && (e.metaKey || e.ctrlKey || (e.type === "keydown" && e.target !== row) ||
        (control && control !== row))) return;
    if (picking && row.dataset.rowKey === "session:"+session) {
      if (awaitingPane()) reset();
      return;
    }
    if (row?.matches('.wnFoaW_selected,[aria-selected=true],.an3WzG_tabActive,.wnFoaW_archived')) return;
    if (!picking && opening) reset();
    // Read geometry before the keyboard/click writes invalidate sidebar styles.
    if (!reduced) capture();
    if (picking) beginOpening(row,e);
  }
  const passive = {capture:true,passive:true,signal:abort.signal};
  document.addEventListener("pointerdown",press,passive);
  for (const event of ["pointerup","pointercancel","dragstart"]) document.addEventListener(event,releasePress,passive);
  window.addEventListener("blur",releasePress,{signal:abort.signal});
  // Capture at activation, not pointerdown (dragging, long press, menus).
  // Workspace selection covers navigation from commands and search too.
  for (const event of ["click","keydown"]) document.addEventListener(event,before,passive);
  let unsubscribe;
  if (!reduced) {
    unsubscribe = selection?.subscribe?.(() => {
      if (selection.getSnapshot()?.sessionId !== session) capture();
    });
  }
  function sync(records) {
    const previous = pane;
    let next = previous;
    if (!previous?.isConnected) {
      // No full document searches on streaming text, or in other panels.
      next = null;
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node.nodeType !== 1 || !node.isConnected) continue;
          next = node.matches(paneSelector) ? node : node.querySelector(paneSelector);
          if (next) break;
        }
        if (next) break;
      }
    }
    // Pinned and virtualized lists can remount the selected card.
    if (opening && !opening.row.isConnected) {
      const selector = '[data-row-key="session:'+CSS.escape(opening.id)+'"]';
      let row;
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node.nodeType !== 1 || !node.isConnected) continue;
          row = node.matches(selector) ? node : node.querySelector(selector);
          if (row) break;
        }
        if (row) break;
      }
      if (row) {
        opening.row.removeAttribute("data-ef-opening");
        opening.row = row;
        row.setAttribute("data-ef-opening","");
      }
    }
    const key = next?.dataset.conversationSession;
    const state = next?.dataset.contentPhase;
    const changed = next !== previous || key !== session || state !== phase;
    if (!changed) {
      if (waiting && !outgoing && state !== "settling") reveal();
      return;
    }
    stopEntry();
    pane = next;
    session = key;
    phase = state;
    if (covered()) return reset();
    // A command or search result can replace a loading session without
    // another sidebar click. Retire feedback once that session is superseded.
    if (opening && key === opening.id) {
      opening.committed = true;
      clearTimeout(opening.watchdog);
    } else if (opening?.committed) {
      finishOpening();
      hint.clear(true);
    }
    if (awaitingPane() || state === "settling" || (!reduced && state === "active")) {
      hint.schedule(pane, opening);
    } else {
      finishOpening();
      hint.clear();
    }
    if (reduced) return;
    exit();
    if (!pane || phase === "hero") return;
    holdPane();
    // A host error, empty transcript or third-party view may never mount rows.
    wakeTimer = setTimeout(() => reveal(true), 650);
    reveal();
  }
  const observer = new MutationObserver(sync);
  observer.observe(document.body, {subtree:true,childList:true,attributes:true,
    attributeFilter:["data-content-phase","data-conversation-session"]});
  document.addEventListener("visibilitychange",() => {
    if (document.hidden) reset();
    else if (phase === "settling") hint.schedule(pane);
  },{signal:abort.signal});
  return () => {
    observer.disconnect();
    takeArt();
    unsubscribe?.();
    abort.abort();
    reset();
  };
}

// React may remove portals before an exit animation can run. Cache only their
// geometry, then fade an inert paint layer. Never retain live controls, IDs,
// forms, links, custom elements, or application listeners after dismissal.
export function makePopupMotion() {
  const open = new Map(), tails = new Set(), entrances = new WeakMap();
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
    // The host owns toast dismissal. Starting a new exit after its fade
    // resurrects a notification that already reached zero opacity.
    if (el.matches(".IeL-4W_toast")) {
      const incoming = terminalFrames("common_toast_in");
      const outgoing = terminalFrames("common_toast_out");
      if (incoming) el.animate(incoming.frames, {duration:incoming.duration});
      const hold = el.style.getPropertyValue("--dsh-toast-hold").trim();
      if (outgoing && /^\d+(?:\.\d+)?ms$/.test(hold)) {
        el.animate(outgoing.frames, {delay:Math.max(incoming?.duration || 0,parseFloat(hold)),
          duration:outgoing.duration,fill:"forwards"});
      }
      return;
    }
    open.set(el, null);
    resize?.observe(el);
    if (!resize) requestAnimationFrame(() => measure(el));
    const kind = el.matches('[role="menu"],[role="listbox"]') ? "dropdownlist" : null;
    const fx = kind && terminalFrames(kind + "_in");
    if (!kind && el.matches('[role="dialog"]:not([data-shortcut-modal])')) {
      const footer = el.querySelector("footer,[data-dialog-actions],.YND1Ca_footer");
      const bottom = terminalFrames("dialog_bottom_in");
      if (footer && bottom) footer.animate(bottom.frames,{duration:Math.min(300,bottom.duration)});
    }
    if (fx) {
      const anim = el.animate(fx.frames, { duration:fx.duration });
      entrances.set(el,anim);
      anim.onfinish = () => { entrances.delete(el); measure(el); };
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
      const fx = plain && terminalFrames("dropdownlist_out");
      const amount = entrances.get(el)?.effect?.getComputedTiming().progress ?? 1;
      plate.style.animation = "none";
      plate.style.transform = "none";
      const exit = fx ? plate.animate(fx.frames.map(frame => ({...frame, opacity:frame.opacity*amount})), {duration:fx.duration,fill:"forwards"}) : plate.animate([{opacity: plain ? .76 : .28, scale: 1}, {opacity: 0, scale: .989}],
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
