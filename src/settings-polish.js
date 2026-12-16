// Native DSH settings shell. Decorations are the existing GameSettingPanel /
// GameSettingItemCellV2 sprites. The backing plate is opaque, so no desktop blur.
export function buildSettingsPolish() {
  return `
body[data-ef-enabled="1"] .AnXs9G_overlay,
.AnXs9G_overlay[data-ef-radial-open="1"] {
  top: var(--dsh-windows-titlebar-height, 36px) !important;
}
.AnXs9G_overlay[data-ef-radial-open="1"] {
  padding: 0 !important;
  align-items: stretch !important;
  justify-content: stretch !important;
}
.AnXs9G_overlay[data-ef-radial-open="1"] > .AnXs9G_mask {
  inset: 0 !important;
  background: var(--ef-surface-base) !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}
.AnXs9G_panel[data-ef-radial-open="1"] {
  --ef-gs-bar: clamp(60px, 8.3vh, 90px);
  --ef-gs-gutter: clamp(20px, 3.3vw, 68px);
  --ef-gs-tint: color-mix(in srgb, var(--ef-surface-base) 78%, transparent);
  --ef-gs-center: color-mix(in srgb, var(--ef-surface-base) 64%, transparent);
  --ef-gs-rail: color-mix(in srgb, var(--ef-surface-base) 85%, transparent);
  width: 100% !important;
  max-width: 100% !important;
  height: 100% !important;
  max-height: 100% !important;
  border-radius: 0 !important;
  clip-path: none !important;
  border: 0 !important;
  box-shadow: none !important;
  color: var(--ef-text);
  background:
    radial-gradient(ellipse at 55% 52%, var(--ef-gs-center), var(--ef-gs-tint) 76%),
    var(--ef-surface-base) url('/endfield-theme/assets/img/bg_hud_settings_panel.png') center / cover no-repeat !important;
  flex-direction: row !important;
}
/* Grid host and legacy flex host share the same backdrop. */
.AnXs9G_panel[data-ef-radial-open="1"] > .AnXs9G_navTitle {
  background: var(--ef-gs-rail);
  padding-inline: clamp(20px, 2vw, 36px);
}
@media (min-width: 851px) {
  .AnXs9G_panel[data-ef-radial-open="1"]:has(> .AnXs9G_options) {
    grid-template-columns: clamp(236px, 21vw, 304px) minmax(0, 1fr);
    grid-template-rows: var(--ef-gs-bar) minmax(0, 1fr);
  }
}
@media (max-width: 850px) {
  .AnXs9G_panel[data-ef-radial-open="1"]:has(> .AnXs9G_options) {
    grid-template: "AnXs9G_header" auto "AnXs9G_nav" auto "AnXs9G_options" minmax(0, 1fr) / minmax(0, 1fr);
  }
}
.AnXs9G_panel[data-ef-radial-open="1"] > .AnXs9G_nav {
  flex: 0 0 clamp(212px, 20vw, 304px);
  min-width: 0;
  padding: 0 clamp(12px, 1.15vw, 22px) 16px;
  gap: 12px;
  color: var(--ef-text);
  background: var(--ef-gs-rail);
}
.AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_navTitle {
  display: flex;
  align-items: center;
  flex: none;
  gap: 12px;
  padding: 0 12px;
  height: var(--ef-gs-bar);
  color: var(--ef-text);
  font-size: clamp(18px, 1.5vw, 24px);
  font-weight: 700;
  letter-spacing: .045em;
  border-bottom: 1px solid var(--ef-border-strong);
}
.AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_navTitle::before {
  content: "";
  width: 29px;
  height: 29px;
  background: currentColor;
  mask: url('/endfield-theme/assets/img/login_btn_setting.png') center / contain no-repeat;
}
.AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_navList {
  flex: 1 1 auto;
  min-height: 0;
  padding: 2px;
  gap: clamp(3px, .55vh, 7px);
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
.AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_navCell {
  height: clamp(42px, 5.5vh, 56px);
  flex: none;
  padding: 0 clamp(12px, 1.3vw, 24px);
  gap: clamp(10px, .9vw, 18px);
  background: transparent;
  color: var(--ef-text);
  font-size: clamp(14px, .95vw, 17px);
  border-radius: 0;
  font-weight: 500;
}
.AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_navCell[data-ef-icon] .AnXs9G_navIcon { display: none; }
.AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_navCell[data-ef-icon]::before {
  content: "";
  width: clamp(21px, 1.55vw, 29px);
  aspect-ratio: 1;
  flex: none;
  background: currentColor;
  mask: var(--ef-gs-icon) center / contain no-repeat;
  opacity: .82;
}
.AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_navCell:hover {
  background: var(--dsw-alias-interactive-bg-hover-solid);
}
.AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_navCell:is(.AnXs9G_active,[aria-current="true"]) {
  background: var(--ef-yellow) url('/endfield-theme/assets/img/setting_btn_active.png') center / 100% 100% no-repeat;
  color: #161616;
  font-weight: 700;
  border-radius: 4px;
}
.AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_navCell[aria-current="true"]::before { opacity: 1; }
.ef-gs-sidebar-foot {
  display: flex;
  align-items: center;
  gap: 8px;
  border-top: 1px solid var(--ef-border-strong);
  padding-top: 14px;
}
.ef-gs-sidebar-foot button, .ef-preferences button {
  appearance: none;
  border: 0;
  color: inherit;
  background: none;
  font: inherit;
  cursor: pointer;
  border-radius: 2px;
}
.ef-gs-sidebar-foot button {
  flex: 1;
  font-size: 12px;
  font-weight: 500;
  min-height: 36px;
  padding: 4px;
  background-color: var(--ef-surface-elevated);
  border: 1px solid var(--ef-border-strong);
}
body[data-ef-fonts="full"] .ef-gs-sidebar-foot button:first-child {
  font: 700 12px 'EF-Novecento', sans-serif;
  letter-spacing: .06em;
}
.ef-gs-sidebar-foot button:hover, .ef-preferences .ef-pref-action:hover:enabled {
  color: var(--dsw-alias-label-primary-inverted);
  background: var(--dsw-alias-label-primary);
}
.AnXs9G_panel[data-ef-radial-open="1"] > .AnXs9G_content {
  flex: 1 1 auto;
  min-width: 0;
  background: transparent;
  border-left: 1px solid var(--ef-border);
}
.AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_header {
  gap: 18px;
  align-items: center;
  height: var(--ef-gs-bar);
  border-bottom: 1px solid var(--ef-border-strong);
  padding: 0 var(--ef-gs-gutter);
  background: var(--ef-surface-panel) url('/endfield-theme/assets/img/deco_settings_bg_contour.png') right center / auto 100% no-repeat;
}
.ef-gs-top-header {
  order: -1;
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  gap: clamp(16px, 2.8vw, 44px);
  align-items: center;
}
.ef-gs-title-text {
  flex: 1 1 0;
  min-width: 0;
  margin: 0;
  color: var(--ef-text);
  font-size: clamp(19px, 1.6vw, 28px);
  font-weight: 700;
  line-height: 1.25;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ef-gs-loadbar {
  display: flex;
  gap: 9px;
  align-items: center;
  flex: 0 0 clamp(108px, 12vw, 204px);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  color: var(--ef-text-dim);
}
body[data-ef-fonts="full"] .ef-gs-loadbar, body[data-ef-fonts="full"] .ef-pref-level output {
  font-family: 'EF-Bender', monospace;
  font-weight: 700;
}
.ef-gs-loadbar > span { flex: 0 0 1.4em; text-align: center; }
.ef-gs-loadbar span:first-child { color: var(--ef-text); }
.ef-gs-loadbar-track {
  flex: 1;
  height: 4px;
  background: var(--ef-border-strong);
}
.ef-gs-loadbar-fill {
  height: 100%;
  background: var(--ef-text);
  transform-origin: left;
}
body[data-ef-scheme="dark"] .ef-gs-loadbar-fill { background: var(--ef-yellow); }
@media (prefers-reduced-motion: no-preference) {
  body:not([data-ef-motion="reduced"]) .AnXs9G_panel[data-ef-radial-open] .AnXs9G_navList { scroll-behavior: smooth; }
  body:not([data-ef-motion="reduced"]) .ef-gs-loadbar-fill { transition: transform 180ms var(--ef-ease-out); }
}
.AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_close {
  flex: none;
  width: clamp(38px, 3.4vw, 56px);
  height: clamp(38px, 3.4vw, 56px);
  background: transparent url('/endfield-theme/assets/watch_sprites/close_btn_bg.png') center / contain no-repeat;
}
.AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_close svg { display: none; }
body[data-ef-scheme="light"] .AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_close { filter: invert(1); }
.AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_close:hover { background-color: var(--ef-border); }
.AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_options {
  padding: clamp(16px, 3vh, 32px) var(--ef-gs-gutter) clamp(32px, 5vh, 64px);
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
}
body[data-ef-enabled="1"] .Iwzhua_themeCube { border-radius: 2px !important; }
body[data-ef-enabled="1"] .Iwzhua_selected { border-color: var(--ef-yellow) !important; }

/* Compact settings cells. Fallback tokens keep the section readable while disabled. */
.ef-preferences {
  --ef-pref-line: var(--ef-border, var(--dsw-alias-border-l1));
  --ef-pref-dim: var(--ef-text-dim, var(--dsw-alias-label-secondary));
  --ef-pref-ink: var(--ef-text, var(--dsw-alias-label-primary));
  --ef-pref-cell: var(--ef-surface-elevated, var(--dsw-alias-bg-layer-1));
  --ef-pref-accent: var(--ef-yellow, #ffec1f);
  max-width: 1200px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(22px, 3.3vh, 36px);
  color: var(--ef-pref-ink);
  font-size: 14px;
  line-height: 1.5;
  container: ef-prefs / inline-size;
}
.ef-pref-group { display: grid; gap: 5px; min-width: 0; }
.ef-pref-group h3 {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 16px;
  font-weight: 700;
  margin: 0 0 7px;
}
.ef-pref-group h3::after {
  content: "";
  height: 2px;
  flex: 1;
  background-color: var(--ef-pref-dim);
  mask: url('/endfield-theme/assets/img/setting_deco_line.png') left center / 100% 100% no-repeat;
  opacity: .55;
}
.ef-pref-row {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  min-height: clamp(55px, 6.3vh, 74px);
  padding: 10px clamp(14px, 2.1vw, 36px);
  background-color: var(--ef-pref-cell);
  border-bottom: 1px solid var(--ef-pref-line);
}
body[data-ef-enabled="1"] .ef-pref-row {
  background-image: url('/endfield-theme/assets/img/deco_settings_texture02.png');
  background-position: right center;
  background-repeat: no-repeat;
  background-size: auto 100%;
  background-blend-mode: overlay;
}
.ef-pref-copy { font-size: clamp(14px, .95vw, 17px); font-weight: 500; }
.ef-pref-copy small {
  display: block;
  color: var(--ef-pref-dim);
  margin-top: 2px;
  font-size: 12px;
  font-weight: 400;
}
.ef-pref-controls, .ef-pref-options, .ef-pref-level, .ef-pref-switch {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
}
.ef-pref-controls { flex: none; font-size: 13px; }
.ef-pref-options {
  gap: 0;
  padding: 2px;
  border-radius: 3px;
  background: var(--ef-surface-base, var(--dsw-alias-bg-base));
  box-shadow: inset 0 0 0 1px var(--ef-pref-line);
}
.ef-pref-options button, .ef-preferences .ef-pref-action {
  min-width: clamp(66px, 6.6vw, 98px);
  min-height: 32px;
  padding: 5px 14px;
  line-height: 1.4;
  font-size: 13px;
  font-weight: 500;
}
/* GameSettingItemControls/ToggleSetting: paired labels and the 513:78 track. */
.ef-pref-switch {
  width: clamp(158px, 15.6vw, 240px);
  max-width: 100%;
  gap: 0;
  padding: 2px;
  border: 1px solid #626262;
  border-radius: 3px;
  background: #171717;
  color: #ddd;
}
.ef-pref-switch button {
  flex: 1;
  min-height: clamp(28px, 2.35vw, 36px);
  padding: 3px 9px;
  font-weight: 500;
}
/* A single textured plate travels behind native rows, including horizontal
   compact tabs. Its coordinates belong to the scrollport, not the viewport. */
.AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_navList {
  position: relative;
  isolation: isolate;
}
.AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_navList[data-ef-cursor]::before {
  content: "";
  position: absolute;
  left: 0; top: 0;
  width: var(--ef-tab-w);
  height: var(--ef-tab-h);
  transform: var(--ef-tab-xy);
  background: var(--ef-yellow) url('/endfield-theme/assets/img/setting_btn_active.png') center / 100% 100% no-repeat;
  border-radius: 4px;
  pointer-events: none;
  z-index: -1;
}
.AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_navList[data-ef-cursor] .AnXs9G_navCell {
  color: var(--ef-text);
  font-weight: 500;
  border-radius: 4px;
  background: transparent;
}
.AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_navList[data-ef-cursor] .AnXs9G_navCell[data-ef-mark] {
  color: #161616;
}
.AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_navList[data-ef-cursor] .AnXs9G_navCell:not([data-ef-mark]):hover {
  background-color: color-mix(in srgb, var(--ef-text) 8%, transparent);
}
.AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_navCell[data-ef-mark]::before { opacity: 1; }

/* Equal tracks keep the selected plate under the right label at any zoom. */
.ef-pref-options, .ef-pref-switch {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: repeat(var(--ef-n), 1fr);
  align-items: stretch;
}
.ef-pref-options::before, .ef-pref-switch::before {
  content: "";
  position: absolute;
  top: 2px; bottom: 2px; left: 2px;
  width: calc((100% - 4px) / var(--ef-n));
  border-radius: 2px;
  background: var(--ef-pref-accent);
  transform: translateX(calc(var(--ef-pick) * 100%));
  pointer-events: none;
  z-index: -1;
}
.ef-pref-switch::before {
  background: #f5f5f3 url('/endfield-theme/assets/img/setting_btn_hover.png') center / 100% 100% no-repeat;
}
.ef-pref-switch button[aria-pressed="true"], .ef-pref-options button[aria-pressed="true"] {
  color: #151515;
}
.ef-pref-switch button[aria-pressed="false"]:hover { color: var(--ef-pref-accent); }
.ef-pref-options button[aria-pressed="false"]:hover {
  background: color-mix(in srgb, var(--ef-pref-ink) 9%, transparent);
}
@keyframes ef-gs-count-in {
  from { opacity: 0; translate: 0 4px; }
  to { opacity: 1; translate: 0 0; }
}
@media (prefers-reduced-motion: no-preference) {
  body[data-ef-enabled="1"]:not([data-ef-motion="reduced"]) .AnXs9G_navList { scroll-behavior: smooth; }
  body[data-ef-enabled="1"]:not([data-ef-motion="reduced"]) .AnXs9G_navList[data-ef-cursor]::before {
    transition: transform 220ms cubic-bezier(.22,.74,.19,1), width 175ms ease-out, height 175ms ease-out;
  }
  body[data-ef-enabled="1"]:not([data-ef-motion="reduced"]) :is(.ef-pref-options,.ef-pref-switch)::before {
    transition: transform 198ms cubic-bezier(.2,.8,.2,1);
  }
  body[data-ef-enabled="1"]:not([data-ef-motion="reduced"]) .AnXs9G_navCell::before {
    transition: opacity 145ms ease, background-color 135ms ease;
  }
  body[data-ef-enabled="1"]:not([data-ef-motion="reduced"]) .ef-gs-total {
    animation: ef-gs-count-in 175ms ease-out;
  }
  body[data-ef-enabled="1"]:not([data-ef-motion="reduced"]) .ef-gs-loadbar {
    transition: flex-basis 180ms ease-out, opacity 130ms ease-out;
  }
  body[data-ef-enabled="1"]:not([data-ef-motion="reduced"]) .ef-gs-top-header { transition: gap 180ms ease-out; }
  body[data-ef-enabled="1"]:not([data-ef-motion="reduced"]) :is(.ef-pref-action,.ef-gs-sidebar-foot button,.AnXs9G_close,.ef-pref-level input) {
    transition: color 125ms ease, background-color 140ms ease, opacity 140ms ease, scale 125ms ease;
  }
}
.ef-preferences .ef-pref-action {
  border: 1px solid var(--ef-border-strong, var(--dsw-alias-border-l2));
  background: var(--ef-pref-cell);
}
.ef-preferences button:disabled, .ef-preferences input:disabled { opacity: .48; cursor: default; }
.ef-pref-level input { width: clamp(140px, 16vw, 300px); margin: 0; accent-color: var(--ef-pref-ink); }
body[data-ef-scheme="dark"] .ef-pref-level input { accent-color: var(--ef-pref-accent); }
.ef-pref-level output { font-size: 16px; min-width: 3.3em; text-align: right; font-variant-numeric: tabular-nums; }
.ef-pref-footer { display: flex; justify-content: flex-end; }
.ef-pref-footer .ef-pref-action { min-height: 38px; padding: 6px 22px; }
.ef-pref-thumb {
  position: relative;
  overflow: hidden;
  display: inline-block;
  width: 56px;
  height: 34px;
  border: 1px solid var(--ef-border-strong, var(--dsw-alias-border-l2));
  border-radius: 2px;
  background: #14171c;
  flex: none;
}
.ef-pref-thumb img {
  position: absolute;
  inset: 0;
  width: 100%; height: 100%;
  object-fit: cover;
}
.ef-pref-thumb-avatar {
  width: 34px;
  height: 34px;
  border-radius: 4px;
}
.ef-pref-warning { color: var(--dsw-alias-state-error-primary); }
.ef-preferences :is(button,input):focus-visible, .AnXs9G_panel[data-ef-radial-open="1"] :is(.AnXs9G_navCell,.AnXs9G_close,.ef-gs-sidebar-foot button):focus-visible {
  outline: 2px solid var(--dsw-focus-ring-color);
  outline-offset: 1px;
}
@container ef-prefs (max-width: 520px) {
  .ef-pref-row { flex-wrap: wrap; gap: 8px 12px; padding: 10px 12px; }
  .ef-pref-controls { margin-left: auto; max-width: 100%; flex-wrap: wrap; }
  .ef-pref-options { flex-wrap: wrap; }
  .ef-pref-switch { width: 140px; }
  .ef-pref-options button { min-width: 52px; padding: 5px 9px; }
  .ef-pref-level input { min-width: 0; max-width: 52cqi; }
}
/* At compact widths put DSH's native tabs above the content. The list stays
   keyboard-navigable even when a long locale or extra plugins require scrolling. */
@media (max-width: 850px) {
  .AnXs9G_panel[data-ef-radial-open="1"] { flex-direction: column !important; --ef-gs-bar: 52px; --ef-gs-gutter: 16px; }
  .AnXs9G_panel[data-ef-radial-open="1"] > .AnXs9G_nav { flex: none; width: 100%; padding: 6px 10px; flex-direction: row; gap: 8px; }
  .AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_navTitle {
    position: absolute; width: 1px; height: 1px; overflow: hidden; padding: 0; clip: rect(0,0,0,0);
  }
  .AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_navList {
    flex-direction: row; overflow-x: auto; overflow-y: hidden; min-width: 0; align-items: center;
  }
  .AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_navCell { height: 36px; font-size: 13px; gap: 7px; }
  .AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_navCell::before { max-width: 19px; }
  .AnXs9G_panel[data-ef-radial-open="1"] > .AnXs9G_content { min-height: 0; border: 0; }
  .ef-gs-loadbar { min-width: 0; flex-basis: 0; opacity: 0; overflow: hidden; }
  .ef-gs-top-header { gap: 0; }
  .ef-gs-sidebar-foot { border: 0; gap: 4px; padding: 0; flex: none; }
  .ef-gs-sidebar-foot button { padding: 0 9px; white-space: nowrap; }
}
@media (max-width: 520px) {
  .AnXs9G_panel[data-ef-radial-open="1"] .AnXs9G_header { gap: 8px; }
  .ef-gs-sidebar-foot button { font-size: 11px; padding: 0 5px; }
}

/* The native dialog remains the sole modal and owns its close and focus lifecycle. */
.AnXs9G_panel[data-ef-radial-open="1"] { position: relative; }
/* Prepare the backdrop only once Watch fully covers it. Native controls
   stay hidden and inert. Clear the plate before any workspace exit. */
.AnXs9G_panel[data-ef-watch-home]:not([data-ef-mixing]):not(:has(> [data-ef-opaque])) {
  background: transparent !important;
}
.AnXs9G_overlay[data-ef-radial-open="1"]:has([data-ef-watch-home]:not([data-ef-mixing])) > .AnXs9G_mask {
  background: transparent !important;
}
.AnXs9G_panel[data-ef-watch-home]:not([data-ef-mixing]) > :not(.ef-wpc-overlay) {
  /* DSH now mounts title, header and options as separate grid items. */
  display: none !important;
  pointer-events: none !important;
}
.AnXs9G_panel[data-ef-radial-open="1"] > .ef-wpc-overlay {
  position: absolute; inset: 0; z-index: 2;
}
body[data-ef-enabled="1"]:not([data-ef-motion=reduced]) :is(.ef-pref-row,.ef-pref-options button,.ef-pref-switch button,.AnXs9G_navCell,.ef-hud-btn,.wtg9ga_panelRow,.wnFoaW_sessionRow,.GRgSLq_primary,.an3WzG_tab,.ef-ugui-btab,.ef-enter-watch) {
  transition: background-color 135ms ease-out, color 110ms ease-out, scale 125ms cubic-bezier(.2,.8,.25,1);
}
body[data-ef-enabled="1"]:not([data-ef-motion=reduced]) :is(.ef-pref-controls button,.ef-hud-btn,.AnXs9G_navCell,.ef-ugui-btab,.ef-enter-watch,.GRgSLq_primary):active {
  scale: .976;
}
body[data-ef-enabled="1"]:not([data-ef-motion=reduced]) .ef-ugui-clickable:not(.ef-ugui-backdrop) {
  transition: scale 150ms cubic-bezier(.2,.8,.3,1);
}
body[data-ef-enabled="1"]:not([data-ef-motion=reduced]) .ef-ugui-clickable:not(.ef-ugui-backdrop):active { scale: .965; }
body[data-ef-enabled="1"]:not([data-ef-motion=reduced]) .ef-ugui-hint {
  transition: opacity 125ms ease-out, visibility 125ms;
}
`;
}
