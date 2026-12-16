// WatchPanel_PC material, focus and typography overrides.
export function buildWatchPolish() {
  return `
.ef-wpc-overlay {
  background-color: transparent;
  isolation: isolate;
  outline: none;
  contain: layout paint;
  color-scheme: dark;
}
.ef-wpc-backdrop-layer {
  position: absolute;
  inset: 0;
  background-color: #0b1015;
  pointer-events: none;
  will-change: opacity;
}
.ef-wpc-bg, .ef-wpc-vignette {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.ef-wpc-bg {
  transform: translateZ(0);
  will-change: transform, opacity;
}
.ef-wpc-vignette {
  background: radial-gradient(ellipse at 50% 46%, rgba(7,11,14,.12) 8%, rgba(7,11,14,.37) 63%, rgba(6,8,10,.66) 100%);
}
.ef-ugui-gpu {
  will-change: transform, opacity;
  contain: layout style;
}
.ef-ugui-canvas { will-change: auto; }
.ef-ugui-loading { gap: 15px; font-family: 'EF-HarmonyOS', sans-serif; }
.ef-ugui-loading button {
  color: #131313; background: #f5de27; border: 0; padding: 7px 13px; cursor: pointer;
}
.ef-ugui-clickable, .ef-ugui-clickable:hover {
  filter: none;
}
.ef-ugui-clickable:not(.ef-ugui-backdrop):is(:hover, :focus-visible) { z-index: 5; }
.ef-ugui-clickable:focus-visible {
  outline: 3px solid #ffed22;
  outline-offset: 2px;
}
.ef-ugui-clickable.ef-ugui-backdrop { cursor: default; }
.ef-ugui-hint {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
}
.ef-ugui-clickable:is(:hover, :focus-visible) .ef-ugui-hint {
  visibility: visible;
  opacity: 1;
}
.ef-ugui-scroll {
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: rgba(245,225,39,.62) transparent;
  will-change: scroll-position;
  transform: translateZ(0);
  contain: layout paint;
}
.ef-ugui-watch-row {
  will-change: transform;
  contain: layout style;
}
.ef-ugui-tile {
  contain: layout style paint;
}
.ef-ugui-tile-icon > .ef-ugui-img {
  filter: brightness(0.12);
}
.ef-ugui-scroll .ef-ugui-tile { scroll-margin-block: 23px; }
.ef-ugui-text > span {
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ef-ugui-tile-label .ef-ugui-text, .ef-ugui-card-label .ef-ugui-text {
  letter-spacing: 0; line-height: 1.15;
  align-items: center !important; justify-content: center !important; text-align: center !important;
}
.ef-ugui-tile-label .ef-ugui-text > span {
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2;
  white-space: normal; overflow-wrap: anywhere; max-height: 100%;
}
.ef-ugui-tile > [data-ef-node$="/Btn"] > .ef-ugui-img { opacity: .9 !important; }
.ef-ugui-factory-light { opacity: .23; }
.ef-ugui-clickable:is(:hover,:focus-visible) .ef-ugui-factory-light { opacity: .9; }
.ef-ugui-node[data-ef-node$="/GlowLeftBtn"] > .ef-ugui-img,
.ef-ugui-node[data-ef-node$="/GlowRightBtn"] > .ef-ugui-img { opacity: .16; }
.ef-ugui-mirrored-plane {
  position: absolute; inset: 0;
  transform: scaleY(-1);
}
.ef-ugui-mirrored-plane .ef-ugui-img { transform: scaleY(-1); }
.ef-ugui-mirrored-plane > .ef-ugui-node > .ef-ugui-img { opacity: .58; }
/* The inner dial is offset above the Prefab's RegionRoot origin. */
.ef-ugui-center-map {
  position: absolute;
  top: calc(50% - 38px);
  left: 50%;
  width: 518px;
  height: 518px;
  transform: translate(-50%, -50%);
  pointer-events: none;
  color: #fff;
  font-family: 'EF-HarmonyOS', sans-serif;
  text-align: center;
}
.ef-map-field {
  position: absolute; inset: 0; border-radius: 50%; overflow: visible;
  isolation: isolate; pointer-events: auto; touch-action: none;
  cursor: grab; overscroll-behavior: contain;
}
/* The Prefab's alpha mask has a shorter lower lip. Center its opaque
   footprint on the dial, leaving pins and hit targets outside the mask. */
.ef-map-field canvas, .ef-map-field .ef-map-horizon {
  mask: url('/endfield-theme/assets/watch_sprites/region_map_mask.png') center calc(50% + 17px) / 106% 112% no-repeat;
}
.ef-ugui-center-map[data-renderer="static"] .ef-map-horizon {
  background: #162129 url('/endfield-theme/assets/img/common_deco_contour.png') center / cover;
}
.ef-map-field[data-drag] { cursor: grabbing; }
.ef-map-field canvas, .ef-map-horizon {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%,-50%);
  width: var(--ef-map-extent); height: var(--ef-map-extent); pointer-events: none;
}
.ef-map-horizon {
  background: linear-gradient(180deg, rgba(5,12,15,.52), transparent 28%);
}
.ef-map-sites { position: absolute; inset: 0; pointer-events: none; }
.ef-map-sites button { pointer-events: auto; }
.ef-orbit-anchor {
  position: absolute; left: -10px; top: -10px; width: 20px; height: 20px;
  box-sizing: border-box; border: 2px solid #ffed46; border-radius: 50%;
  pointer-events: none; opacity: 0; box-shadow: 0 0 0 1px #1119, inset 0 0 0 1px #1119;
}
.ef-orbit-anchor::after {
  content: ""; position: absolute; inset: 4px; background: #ffe823;
  box-shadow: 0 0 5px #2e1d08; border-radius: 50%;
}
.ef-map-heading {
  position: absolute; left: 50%; top: -62px; transform: translateX(-50%);
  display: flex; align-items: center; justify-content: center;
  font-weight: 700; font-size: 22px; letter-spacing: .09em;
  background: linear-gradient(90deg, transparent, #070c12a6 24% 76%, transparent);
  padding: 4px 46px;
  color: #ffe638; white-space: nowrap; pointer-events: none;
  text-shadow: 0 1px 4px #020507;
}
.ef-ugui-banner-clock {
  margin-left: 12px; padding-left: 12px; border-left: 1px solid #ffffff85;
  font: 600 15px/1 'EF-Orbitron', monospace; font-variant-numeric: tabular-nums;
  color: #fff; letter-spacing: .09em;
}
.ef-map-field .ef-map-pin {
  --signal: #f6f8f7;
  position: absolute; left: -30px; top: -54px; width: 60px; height: 70px;
  padding: 0; border: none; appearance: none; background: transparent;
  color: var(--signal); cursor: pointer; outline: none;
  pointer-events: auto; touch-action: manipulation; visibility: hidden;
}
.ef-map-pin[data-below] { top: -16px; }
.ef-map-pin[aria-current=true], .ef-map-pin[data-preview], .ef-map-pin:focus-visible {
  --signal: #ffe724; z-index: 2;
}
.ef-map-pin[data-preview], .ef-map-pin:focus-visible { z-index: 3; }
.ef-map-base, .ef-map-mast { position: absolute; left: 50%; pointer-events: none; }
.ef-map-base {
  top: 54px; width: 30px; height: 16px; transform: translate(-50%, -50%);
  border: 2px solid currentColor; border-radius: 50%; box-shadow: 0 1px 4px #101519;
  background: rgba(9,15,18,.55);
}
.ef-map-pin[data-below] .ef-map-base { top: 16px; }
.ef-map-base::before {
  content: ""; position: absolute; inset: 3px 7px; background: currentColor;
  border-radius: 50%;
}
.ef-map-mast {
  top: 54px; height: 54px; width: 2px; transform: translate(-50%, -100%);
  background: currentColor; box-shadow: 0 1px 4px #000;
}
.ef-map-mast span {
  display: grid; place-items: center; position: absolute; left: -18px; width: 38px; height: 28px;
  color: #0c1518; background: var(--signal); font: 700 19px/1 'EF-Bender', monospace;
  box-shadow: 0 2px 6px #0610199c;
}
.ef-map-pin[data-below] .ef-map-mast { top: 16px; transform: translate(-50%, 0); }
.ef-map-pin[data-below] .ef-map-mast span { transform: translateY(26px); }
.ef-map-pin:is([data-preview],:focus-visible) .ef-map-mast span {
  outline: 2px solid var(--signal); outline-offset: 4px;
}
.ef-map-pin[aria-current=true] .ef-map-base::after {
  content: ""; position: absolute; inset: -6px -10px;
  border: 1.5px solid currentColor; border-radius: 50%;
}
.ef-map-readout {
  position: absolute; top: calc(100% + 20px); left: 50%;
  width: 470px; transform: translateX(-50%);
  text-shadow: 0 2px 5px #050709, 0 0 12px #060b10;
  background: linear-gradient(90deg, transparent, #0a1016a8 22% 78%, transparent);
  padding: 6px 0 8px;
}
.ef-map-caption {
  max-width: 408px; margin: auto; font-weight: 700; font-size: 26px;
  line-height: 1.25; white-space: nowrap; text-overflow: ellipsis; overflow: hidden;
}
.ef-map-help { font-size: 15px; color: #e2e6e7; letter-spacing: .06em; margin-top: 5px; }
.ef-map-empty {
  position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
  color: #13191b; background: #ffe724; font-weight: 700; font-size: 21px;
  border: none; padding: 9px 20px; cursor: pointer;
}
.ef-ugui-session-btn[data-preview] { background: #ffe72430; border-left-color: #ffe724; }
.ef-map-number { color: #d1d7d7; font: 700 15px 'EF-Bender', monospace; }
.ef-ugui-session-btn:is([data-preview],.active) .ef-map-number { color: #ffe724; }
@media (prefers-reduced-motion: no-preference) {
  .ef-ugui-center-map[data-deploy="waiting"] { opacity: 0; pointer-events: none; }
  .ef-ugui-center-map[data-deploy="running"] .ef-map-field {
    animation: ef-map-deploy 680ms both cubic-bezier(.19,.78,.24,1);
  }
  .ef-ugui-center-map[data-deploy="running"] :is(.ef-map-heading,.ef-map-readout) {
    animation: ef-map-pin-rise 320ms 270ms both var(--ef-ease-out);
  }
  body:not([data-ef-motion="reduced"]) .ef-map-mast span { transition: background-color .12s; }
  .ef-ugui-center-map[data-deploy="running"] .ef-map-pin {
    animation: ef-map-pin-rise 260ms 330ms backwards var(--ef-ease-out);
  }
  .ef-ugui-center-map[data-deploy="running"] .ef-map-pin:nth-of-type(2n) { animation-delay: 425ms; }
  .ef-ugui-center-map[data-deploy="running"] .ef-map-pin:nth-of-type(3n) { animation-delay: 500ms; }
  .ef-ugui-center-map[data-deploy="running"] .ef-map-pin[aria-current=true] { animation-delay: 240ms; }
  body:not([data-ef-motion="reduced"]) .ef-ugui-center-map[data-flying] {
    animation: ef-map-away 320ms both;
  }
  .ef-ugui-center-map[data-flying] .ef-map-pin:not([data-preview]),
  .ef-ugui-center-map[data-flying] .ef-map-readout { opacity: 0 !important; transition: opacity .14s; }
}
@keyframes ef-map-pin-rise { from { opacity: 0; translate: 0 16px; } to { opacity: 1; translate: none; } }
@keyframes ef-map-deploy { from { opacity: 0; transform: scale(.68); } 52% { opacity: 1; } to { opacity: 1; transform: none; } }
@keyframes ef-map-away { 0%, 48% { opacity: 1; } 100% { opacity: 0; } }

.ef-ugui-operator-card {
  inset: 3px auto auto 10px;
  width: 386px;
  height: 148px;
  padding: 21px 30px 20px 24px;
  box-sizing: border-box;
  gap: 14px;
  border-radius: 0;
  box-shadow: none;
  cursor: pointer;
  pointer-events: auto;
  transition: filter 120ms ease-out, transform 120ms ease-out;
}
.ef-ugui-operator-card:is(:hover, :focus-visible) {
  filter: brightness(1.08);
}
.ef-ugui-operator-card:focus-visible {
  outline: 2px solid #ffed22;
  outline-offset: 2px;
}
.ef-wpc-toast {
  position: absolute;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 25;
  padding: 7px 18px;
  background: rgba(14, 17, 22, 0.94);
  border: 1px solid rgba(246, 225, 38, 0.65);
  border-left: 4px solid #f6e126;
  color: #f4f4f0;
  font-family: 'EF-HarmonyOS', sans-serif;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.06em;
  pointer-events: none;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
}
.ef-ugui-op-avatar { width: 98px; height: 98px; overflow: hidden; border-radius: 4px; }
.ef-ugui-op-portrait { position: relative; width: 100%; height: 100%; }
:is(.ef-ugui-op-portrait,.ef-wpc-bg) > img {
  position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; pointer-events: none;
}
.ef-wpc-toast[aria-hidden=true] { opacity: 0; translate: 0 -7px; visibility: hidden; }
.ef-watch-dual { position: absolute; inset: 0; pointer-events: none; }
.ef-watch-dual[data-alternate=true] > :first-child,
.ef-watch-dual[data-alternate=false] > :last-child { opacity: 0 !important; }
.ef-watch-label { position: relative; display: inline-block; white-space: nowrap; }
.ef-watch-label > span { display: inline-block; }
.ef-ugui-card-label .ef-ugui-text > .ef-watch-label { overflow: visible; }
.ef-watch-label[data-before]::before {
  content: attr(data-before); position: absolute; left: 50%; translate: -50% 0;
  white-space: nowrap; opacity: 0; pointer-events: none;
}
@keyframes ef-watch-label-old { from {opacity: 1; transform: translateY(0)} to {opacity: 0; transform: translateY(-4px)} }
@keyframes ef-watch-label-new { from {opacity: 0; transform: translateY(4px)} to {opacity: 1; transform: translateY(0)} }
.ef-ugui-op-meta { overflow: hidden; }
.ef-ugui-op-name { font-size: 26px; line-height: 1.25; }
.ef-ugui-op-uid {
  font-size: 11.5px;
  letter-spacing: .11em;
  margin: 0 0 5px;
  color: rgba(245,245,240,.69);
}
.ef-ugui-op-status {
  margin-top: 6px;
  color: #f6e126;
  font-family: 'EF-HarmonyOS',sans-serif;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: .08em;
}
.ef-ugui-banner-card {
  overflow: visible;
  display: block;
  border-radius: 5px;
  background: linear-gradient(155deg, rgba(20, 24, 30, 0.94), rgba(11, 14, 18, 0.96));
  border: 1px solid rgba(255, 255, 255, 0.14);
}
.ef-ugui-sessions-box {
  position: relative;
  z-index: 2;
  height: 100%;
  padding: 8px 10px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 3px;
}
.ef-map-list {
  display: grid; grid-auto-rows: calc((100% - 6px) / 3); gap: 3px;
  position: relative; flex: 1 1 0; min-height: 0; min-width: 0;
  grid-template-columns: minmax(0, 1fr);
  overflow: hidden auto; scrollbar-width: thin;
  scrollbar-color: #eada3c88 transparent; overscroll-behavior: contain;
  pointer-events: auto;
}
.ef-ugui-session-hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: 'EF-HarmonyOS', sans-serif;
  font-size: 13px;
  font-weight: 700;
  color: #f6e126;
  letter-spacing: 0.08em;
}
.ef-ugui-session-btn {
  appearance: none;
  border: 0;
  border-left: 3px solid transparent;
  background: rgba(255, 255, 255, 0.06);
  color: #ebedf0;
  padding: 4px 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-family: 'EF-HarmonyOS', sans-serif;
  font-size: 15px;
  line-height: 1.2;
  cursor: pointer;
  border-radius: 2px;
  text-align: left;
  pointer-events: auto;
}
.ef-ugui-session-btn:is(:hover, :focus-visible) {
  background: rgba(255, 255, 255, 0.14);
  border-left-color: #f6e126;
}
.ef-ugui-session-btn.active {
  background: rgba(246, 225, 38, 0.14);
  border-left-color: #f6e126;
  color: #ffffff;
  font-weight: 700;
}
.ef-ugui-session-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ef-ugui-session-time {
  font-family: 'EF-Orbitron', monospace;
  font-size: 11px;
  color: rgba(235, 237, 240, 0.65);
  flex: none;
}
.ef-ugui-session-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'EF-HarmonyOS', sans-serif;
  font-size: 13px;
  color: rgba(235, 237, 240, 0.45);
  letter-spacing: 0.08em;
}
.ef-ugui-banner-tabs {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 18px);
  height: 39px;
  display: flex;
  align-items: center;
  gap: 4px;
}
.ef-ugui-btab, .ef-ugui-btab.active {
  box-sizing: border-box;
  height: 100%;
  border: 0;
  border-radius: 0;
  font-weight: 700;
  font-size: 19px;
  padding: 0 7px;
  text-shadow: 0 1px 5px #080808;
  background: rgba(12,15,18,.78);
  color: rgba(250,250,247,.83);
}
.ef-ugui-btab.active {
  background-color: rgba(12,15,18,.92);
  color: #ffeb21;
}
.ef-ugui-banner-tabs::after {
  content: ""; position: absolute; left: 0; bottom: 0; height: 3px;
  width: calc(50% - 2px); pointer-events: none;
  background: url('/endfield-theme/assets/watch_sprites/ui_main_menu_prgs_nml_29329.png') center / 100% 100% no-repeat;
}
.ef-ugui-banner-tabs[data-mode=settings]::after { transform: translateX(calc(100% + 4px)); }
.ef-ugui-banner-tabs[data-paged=true]::after { width: calc(50% - 41px); }
.ef-ugui-btab:is(:hover,:focus-visible) { color: white; }
.ef-ugui-next { flex: 0 0 74px; min-width: 0; overflow: hidden; white-space: nowrap; }
.ef-ugui-next:disabled {
  flex-basis: 0; padding-inline: 0; opacity: 0; margin-left: -4px; visibility: hidden; pointer-events: none;
}
@media (prefers-reduced-motion: no-preference) {
  body:not([data-ef-motion=reduced]) .ef-ugui-banner-tabs::after {
    transition: transform 195ms cubic-bezier(.2,.76,.22,1), width 165ms ease;
  }
  body[data-ef-enabled="1"]:not([data-ef-motion=reduced]) .ef-ugui-btab.ef-ugui-next {
    transition: flex-basis 165ms ease, padding 165ms ease, margin-left 165ms ease,
      opacity 125ms ease, visibility 165ms, scale 115ms ease, background-color 125ms ease, color 125ms ease;
  }
  body:not([data-ef-motion=reduced]) .ef-ugui-session-btn {
    transition: color 130ms, border-color 130ms, background-color 130ms;
  }
  body:not([data-ef-motion=reduced]) :is(.ef-map-number,.ef-map-pin) { transition: color 128ms; }
  body:not([data-ef-motion=reduced]) :is(.ef-map-mast,.ef-map-mast span) {
    transition: transform 150ms ease-out, background-color 120ms;
  }
  body:not([data-ef-motion=reduced]) :is(.ef-ugui-factory-light,.ef-watch-dual > *) { transition: opacity 140ms; }
  body[data-ef-enabled="1"]:not([data-ef-motion=reduced]) .ef-watch-state.ef-ugui-clickable {
    transition: opacity 160ms, scale 150ms cubic-bezier(.2,.8,.3,1);
  }
  body:not([data-ef-motion=reduced]) .ef-wpc-toast {
    transition: opacity 155ms ease, translate 180ms ease, visibility 180ms;
  }
  body:not([data-ef-motion=reduced]) .ef-watch-label[data-before]::before {
    animation: ef-watch-label-old 110ms ease-in both;
  }
  body:not([data-ef-motion=reduced]) .ef-watch-label[data-before] > span {
    animation: ef-watch-label-new 145ms 60ms ease-out backwards;
  }
  body:not([data-ef-motion=reduced]) .ef-ugui-op-uid { transition: opacity 145ms; }
}

@media (max-width: 1040px), (max-height: 660px) {
  .ef-ugui-op-uid { opacity: 0; }
  .ef-ugui-op-name { font-size: 30px; }
  .ef-ugui-op-status, .ef-ugui-banner-clock { font-size: 21px; }
  .ef-ugui-btab, .ef-ugui-btab.active { font-size: 22px; }
  .ef-map-caption { font-size: 28px; }
}
`;
}
