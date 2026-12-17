export const STYLE_ID = "dsh-theme-endfield-styles";

export function buildStylesheet() {
  return `
/* === 1. Official Extracted Endfield Fonts === */
@font-face {
  font-family: 'EF-HarmonyOS';
  src: url('/endfield-theme/assets/fonts/HarmonyOS_Sans_SC_Regular.woff2') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: 'EF-HarmonyOS';
  src: url('/endfield-theme/assets/fonts/HarmonyOS_Sans_SC_Medium.woff2') format('woff2');
  font-weight: 500;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: 'EF-HarmonyOS';
  src: url('/endfield-theme/assets/fonts/HarmonyOS_Sans_SC_Bold.woff2') format('woff2');
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: 'EF-Novecento';
  src: url('/endfield-theme/assets/fonts/NovecentoWide-Bold.otf') format('opentype');
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: 'EF-Bender';
  src: url('/endfield-theme/assets/fonts/JovannyLemonad_Bender-Bold.otf') format('opentype');
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: 'EF-Orbitron';
  src: url('/endfield-theme/assets/fonts/Orbitron%20Medium.otf') format('opentype');
  font-weight: 500;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: 'EF-Orbitron';
  src: url('/endfield-theme/assets/fonts/Orbitron%20Bold.otf') format('opentype');
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: 'EF-Code';
  src: url('/endfield-theme/assets/fonts/SourceCodePro-Regular.otf') format('opentype');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

@keyframes ef-prts-pulse {
  0%, 100% { scale: .7; }
  50% { scale: 1.25; }
}
@keyframes ef-click-burst {
  0% { opacity: 0.85; transform: translate(-50%, -50%) scale(0.32) rotate(0deg); }
  100% { opacity: 0; transform: translate(-50%, -50%) scale(1.25) rotate(24deg); }
}
/* === 3. Root Variables & Restrained Industrial Palette === */
body[data-ef-enabled="1"] {
  --ef-yellow: #FFEC1F;
  --ef-yellow-bright: #F5E227;
  --ef-ink-black: #141414;
  --ef-ok: #B3FF00;
  --ef-warn: #FFAF49;
  --ef-bad: #FF5458;

  --ef-dur-micro: 0.15s;
  --ef-dur-fast: 0.18s;
  --ef-dur-panel-in: 0.28s;
  --ef-dur-modal: 0.24s;
  --ef-ease-out: cubic-bezier(0.2, 0.9, 0.25, 1);

  --ds-ease-in-out: var(--ef-ease-out);
  --ds-transition-duration-fast: var(--ef-dur-micro);
  --ds-transition-duration: var(--ef-dur-fast);
  --ds-transition-duration-slow: var(--ef-dur-panel-in);

  --ef-surface-base: #EDEDED;
  --ef-surface-panel: #F5F5F5;
  --ef-surface-elevated: #FAFAFA;
  --ef-surface-hud: rgba(232, 231, 226, 0.96);
  --ef-border: rgba(20, 20, 20, 0.14);
  --ef-border-strong: rgba(20, 20, 20, 0.28);
  --ef-text: #141414;
  --ef-text-dim: #5A5D63;
  --ef-shadow-hard: 0 2px 10px rgba(20, 20, 20, 0.08);
}

body[data-ef-enabled="1"][data-ef-scheme="dark"] {
  --ef-surface-base: #141414;
  --ef-surface-panel: #1E1E1E;
  --ef-surface-elevated: #262626;
  --ef-surface-hud: rgba(15, 17, 21, 0.96);
  --ef-border: rgba(237, 237, 237, 0.10);
  --ef-border-strong: rgba(237, 237, 237, 0.20);
  --ef-text: #EDEDED;
  --ef-text-dim: #ADB0B1;
  --ef-shadow-hard: 0 4px 16px rgba(0, 0, 0, 0.36);
}

body[data-ef-enabled="1"][data-ef-fonts="full"] {
  --dsw-font-family: 'EF-HarmonyOS', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  --ds-font-family-code: 'EF-Code', 'JetBrains Mono', Consolas, 'EF-HarmonyOS', 'PingFang SC', 'Microsoft YaHei';
  font-family: var(--dsw-font-family);
}

body[data-ef-enabled="1"][data-ef-chamfer="full"] {
  --ef-clip-sm: polygon(0 0, calc(100% - 5px) 0, 100% 5px, 100% 100%, 5px 100%, 0 calc(100% - 5px));
  --ef-clip-md: polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px));
  --ef-clip-lg: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px));
}
body[data-ef-enabled="1"][data-ef-chamfer="subtle"] {
  --ef-clip-sm: polygon(0 0, calc(100% - 3px) 0, 100% 3px, 100% 100%, 3px 100%, 0 calc(100% - 3px));
  --ef-clip-md: polygon(0 0, calc(100% - 5px) 0, 100% 5px, 100% 100%, 5px 100%, 0 calc(100% - 5px));
  --ef-clip-lg: polygon(0 0, calc(100% - 7px) 0, 100% 7px, 100% 100%, 7px 100%, 0 calc(100% - 7px));
}
body[data-ef-enabled="1"][data-ef-chamfer="off"] {
  --ef-clip-sm: none;
  --ef-clip-md: none;
  --ef-clip-lg: none;
}

[data-ef-chat-wait] :is(.an3WzG_viewArea, [data-chat-flow]) {
  opacity: 0 !important;
  pointer-events: none !important;
}
body[data-ef-surface-open] :is(.ef-chat-exit,.ef-chat-loading) { visibility: hidden; }
.ef-chat-loading {
  position:absolute; left:50%; top:42%; translate:-50% -50%; z-index:1;
  display:flex; align-items:center; gap:12px;
  color:var(--ef-text); font-size:13px; font-weight:600; letter-spacing:.08em;
  white-space:nowrap; pointer-events:none; user-select:none;
  padding:9px 15px; border-radius:2px; background:var(--ef-surface-hud);
  box-shadow:inset 2px 0 var(--ef-mark),0 2px 10px #0001;
}
.ef-chat-loading > span { display:flex; gap:3px; transform:skewX(-22deg); }
.ef-chat-loading i { width:4px; height:14px; background:var(--ef-mark); }
.ef-chat-loading i:nth-child(2) { opacity:.7; animation-delay:110ms; }
.ef-chat-loading i:nth-child(3) { opacity:.45; animation-delay:220ms; }
@keyframes ef-load-signal {
  0%, 70%, 100% { opacity:.25; transform:scaleY(.65); }
  32% { opacity:1; transform:scaleY(1); }
}
body:not([data-ef-motion=reduced]) .ef-chat-loading i {
  animation-name:ef-load-signal; animation-duration:1.15s;
  animation-iteration-count:infinite; animation-timing-function:ease-in-out;
}
.ef-chat-exit, .ef-chat-exit * {
  pointer-events: none !important;
  animation: none !important;
  transition: none !important;
}
/* Shell identity. The HUD never establishes a hit area over the conversation. */
body[data-ef-enabled="1"] .mP3x-q_frame {
  --dsh-windows-content-radius: 0px !important;
  background-color: var(--dsw-specific-sidebar-fill) !important;
}
body[data-ef-enabled="1"] .mP3x-q_centerCol {
  border-radius: 0 !important;
  background-color: var(--ef-surface-base) !important;
  border-left: 1px solid var(--ef-border);
  border-top: 1px solid var(--ef-border);
}
.ef-brand-mark,.ef-brand-name-wrap { display: inline-flex; align-items: center; justify-content: center; }
.ef-brand-mark-img { width: 100%; height: 100%; object-fit: contain; }
.ef-brand-word { width: 112px; max-width: 100%; height: 25px; object-fit: contain; object-position: left; }
body[data-ef-scheme="light"] :is(.ef-brand-mark-img,.ef-brand-word) { filter: brightness(0); }
.ef-hud-root, .mP3x-q_overlayLayer > .ef-hud-root {
  pointer-events: none !important;
  position: fixed;
  inset: 0;
  z-index: 22;
}
.ef-hud-titlebar-cluster {
  position: fixed;
  top: 0;
  right: 152px;
  height: var(--dsh-windows-titlebar-height, 36px);
  display: flex;
  gap: 4px;
  align-items: center;
  color: var(--ef-text);
  z-index: 24;
  pointer-events: auto;
  -webkit-app-region: no-drag;
  font: 700 11px 'EF-Bender', sans-serif;
}
.ef-hud-titlebar-cluster button, .ef-hero-emblem button {
  cursor: pointer;
  -webkit-app-region: no-drag;
  color: inherit;
  background: transparent;
  border: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.ef-hud-btn {
  font: inherit;
  letter-spacing: .055em;
  padding: 0 7px;
  height: 23px;
  border-radius: 3px;
}
.ef-hud-titlebar-cluster .ef-watch-key {
  gap: 5px;
  padding-inline: 8px 11px;
  color: #151515;
  background: var(--ef-yellow);
  clip-path: var(--ef-clip-sm);
}
.ef-watch-key img { width: 15px; height: 15px; object-fit: contain; filter: brightness(0); }
.ef-hud-titlebar-cluster .ef-watch-key:is(:hover,[aria-expanded=true]) { background: #fff; color: #16171a; }
.ef-hud-titlebar-cluster .ef-hud-btn:not(.ef-watch-key):hover { background: var(--dsw-alias-interactive-bg-hover); }
.ef-preset-key { min-width: 48px; }
.ef-sound-key img { width: 16px; height: 16px; object-fit: contain; }
.ef-sound-key[aria-pressed=false] img { opacity: .45; }
body[data-ef-scheme=light] .ef-sound-key img { filter: brightness(0); }
.ef-hud-clock { min-width: 38px; letter-spacing: .04em; font: 500 11px 'EF-Orbitron',monospace; }
.ef-hud-dot { width: 4px; height: 4px; background: var(--ef-text-dim); margin: 0 4px 0 9px; }
.ef-hud-dot[data-busy="1"] { background: var(--ef-ok); }
body:not([data-ef-motion=reduced]) .ef-hud-dot {
  position: relative; transition: background-color 160ms ease;
}
body:not([data-ef-motion=reduced]) .ef-hud-dot::after {
  content: ""; position: absolute; inset: -2px;
  background: var(--ef-ok); opacity: 0; transition: opacity 180ms ease;
  pointer-events: none;
}
body:not([data-ef-motion=reduced]) .ef-hud-dot[data-busy="1"]::after {
  opacity: .45; animation: ef-prts-pulse 1.1s ease-in-out infinite;
}
html:not([data-windows-titlebar]) .ef-hud-titlebar-cluster { right: 16px; }
@media(max-width: 850px) { .ef-hud-clock,.ef-hud-dot { display: none; } }
@media(max-width: 730px) { .ef-hud-titlebar-cluster :is(.ef-preset-key,.ef-sound-key) { display: none; } }
@media(max-width: 590px) { .ef-hud-titlebar-cluster { display: none; } }

/* Full-bleed login plate. Its texture is already diffused in the source. */
.ef-boot-overlay {
  position: fixed;
  inset: var(--dsh-windows-titlebar-height, 36px) 0 0;
  pointer-events: auto;
  z-index: 115;
  background: #111 url('/endfield-theme/assets/img/deco_prts_main_top_left.png') left top / min(72vw, 1024px) auto no-repeat;
  border: 0; padding: 0;
  display: grid; place-items: center;
  color: #fff; cursor: pointer;
  animation: ef-boot-enter 140ms ease-out both;
}
.ef-boot-box {
  width: min(36vw, 42vh, 340px);
  display: flex; flex-direction: column; align-items: center; gap: 20px;
}
.ef-boot-logo { width: 62%; height: auto; }
.ef-boot-line { width: 95%; height: auto; transform-origin: center; }
.ef-boot-sub { font: 700 clamp(9px,1vw,13px) 'EF-Novecento',sans-serif; letter-spacing: .24em; }
.ef-boot-state {
  position: absolute; bottom: 6%; right: 4%; display: flex;
  align-items: center; gap: 10px; font: 700 14px 'EF-Bender',sans-serif; letter-spacing: .14em;
}
.ef-boot-state img { width: 27px; height: 27px; }
@keyframes ef-boot-enter { from { opacity: 0; } to { opacity: 1; } }
.ef-click-burst {
  position: fixed; width: 35px; height: 35px; object-fit: contain;
  pointer-events: none; z-index: 125;
  animation: ef-click-burst .23s var(--ef-ease-out) both;
}

/* PRTS paper and the original dot texture are behind native content. */
body[data-ef-enabled="1"] [data-conversation-content] {
  isolation: isolate;
  --ef-plate: url('/endfield-theme/assets/img/bg_prts_main_3.png');
  --ef-plate-alpha: .62;
  --ef-dot-ink: #16171a;
  background: var(--ef-surface-base);
}
body[data-ef-scheme="dark"] [data-conversation-content] {
  --ef-plate-alpha: .065;
  --ef-dot-ink: #eee;
}
body[data-ef-enabled="1"] [data-conversation-content]::before,
body[data-ef-enabled="1"] [data-conversation-content]::after {
  content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none;
}
body[data-ef-enabled="1"] [data-conversation-content]::before {
  background: var(--ef-plate) center / cover no-repeat;
  opacity: var(--ef-plate-alpha);
}
body[data-ef-enabled="1"] [data-conversation-content]::after {
  background: var(--ef-dot-ink);
  opacity: var(--ef-grid-alpha,0);
  mask: url('/endfield-theme/assets/img/deco_prts_2.png') left top / 116px 116px repeat-y,
        url('/endfield-theme/assets/img/deco_prts_2.png') right top / 116px 116px repeat-y;
}
body[data-ef-hero="1"] [data-content-phase=hero]::before { display: none; }
body[data-ef-hero="1"] [data-content-phase=hero]::after { top: 76%; z-index: 0; }
body[data-ef-hero="1"] [data-content-phase=hero] .an3WzG_scrollBody {
  justify-content: flex-start !important;
  scrollbar-gutter: auto;
  margin: 0;
}
body[data-ef-hero="1"] [data-content-phase=hero] .an3WzG_composerSeat {
  margin-top: auto;
  background: none;
}
body[data-ef-hero="1"] .an3WzG_composerHero {
  padding: 0 0 clamp(24px, 6vh, 84px);
  gap: 9px;
}
.ef-scenery {
  position: absolute; inset: 0; z-index: -1;
  overflow: hidden; pointer-events: none;
  background-color: #141719;
  --ef-base: 20,20,20;
  --ef-veil: rgba(8,12,17,.58);
  --ef-blend: 52%;
  container-type: size;
}
body[data-ef-scheme=light] .ef-scenery {
  --ef-base: 237,237,237;
  --ef-veil: rgba(244,247,251,.82);
  background-color: #e2e6e9;
}
.ef-scenery::after {
  content: "";
  position: absolute; inset: 0;
  background:
    linear-gradient(0deg, rgb(var(--ef-base)) 1%, rgba(var(--ef-base),.97) 16%, rgba(var(--ef-base),.83) 29%, rgba(var(--ef-base),.13) var(--ef-blend), transparent 75%),
    radial-gradient(ellipse 50% 52% at 8% 6%,var(--ef-veil),transparent 90%);
}
.ef-landscape {
  position: absolute;
  left: -6%; top: -9%;
  width: 112%; height: 104%; max-width: none;
  object-fit: cover; object-position: 50% 53%;
  opacity: 0;
  z-index: 0;

}
.ef-landscape-prev { opacity: 1; z-index: 0; }
.ef-landscape[data-ready] { opacity: 1; }
body:not([data-ef-motion=reduced]) .ef-landscape:not(.ef-landscape-switching) { transition: opacity .28s ease-out; }
.ef-title-art {
  position: absolute; top: 7.8%; left: 5.6%; width: clamp(150px, 25%, 410px); height: auto;
  z-index: 1;
}
body[data-ef-scheme=dark] .ef-title-art { filter: brightness(0) invert(1); }
.ef-landscape[data-scene=wuling] { object-position: center 46%; }
.ef-landscape[data-scene=valley] { object-position: center 38%; }
body[data-ef-scheme=dark] .ef-scenery:not([data-scene=dijiang]) { --ef-veil: rgba(8,12,17,.85); }
body[data-ef-scheme=light] .ef-scenery[data-scene=dijiang] { --ef-veil: rgba(245,245,245,.94); }
@container (max-height: 590px) {
  .ef-title-art { width: min(28%,210px); top: 6%; }
  .ef-landscape { top: -14%; }
  .ef-scenery::after {
    background: linear-gradient(0deg, rgb(var(--ef-base)) 2%,rgba(var(--ef-base),.94) 32%,rgba(var(--ef-base),.68) 50%,transparent 78%),
      radial-gradient(ellipse 45% 53% at 10% 6%,var(--ef-veil),transparent);
  }
}
@container (max-height: 420px) { .ef-title-art { display: none; } }
body[data-ef-hero="1"] .WOwLGG_root { height: auto; padding: 0 var(--dsh-composer-side-clearance,16px); }
body[data-ef-hero="1"] .WOwLGG_stack { gap: 0; }
body[data-ef-hero="1"] .WOwLGG_headline { display: block; font-size: inherit; line-height: normal; }
body[data-ef-hero="1"] .WOwLGG_headline:has(.ef-hero-emblem) .WOwLGG_titleGroup { display: none; }
body[data-ef-hero="1"] .WOwLGG_fishHitbox { width: 100%; display: flex; }
.ef-hero-emblem {
  width: 100%; display: flex; justify-content: space-between; align-items: flex-end;
  gap: 12px; padding: 0 0 14px; border-bottom: 1px solid var(--ef-border-strong);
  color: var(--ef-text);
}
.ef-hero-emblem .ef-place {
  gap: 12px; text-align: left; padding: 0; min-width: 0; font: inherit;
}
.ef-place > img { width: 24px; height: 24px; object-fit: contain; flex: none; }
.ef-place-copy { display: flex; flex-direction: column; gap: 4px; }
.ef-place-en { white-space: nowrap; font: 700 11px 'EF-Bender',sans-serif; letter-spacing: .12em; }
.ef-place-copy strong {
  white-space: nowrap; font-family: var(--dsw-font-family, sans-serif);
  font-size: clamp(26px, 3vw, 38px); line-height: 1.15; font-weight: 700; letter-spacing: .065em;
}
.ef-page-no { align-self: flex-end; padding-bottom: 3px; font: 700 14px 'EF-Bender',sans-serif; white-space: nowrap; }
.ef-page-no span { opacity: .62; font-size: 12px; }
.ef-hero-emblem .ef-enter-watch {
  position: relative; gap: 8px; padding: 0 13px; min-height: 36px;
  border-radius: 2px; font: 500 14px var(--dsw-font-family,sans-serif);
  color: #141414; background: var(--ef-yellow); clip-path: var(--ef-clip-sm);
}
.ef-enter-watch img { width: 19px; height: 19px; filter: brightness(0); object-fit: contain; }
.ef-enter-watch kbd { font: 700 11px 'EF-Bender',sans-serif; border-left: 1px solid #14141455; padding-left: 10px; }
.ef-hero-emblem .ef-enter-watch:is(:hover,:focus-visible) { background: #fff; color: #141414; }
.ef-place-copy strong { position: relative; align-self: flex-start; }
.ef-place-copy strong::after {
  content: ""; position: absolute; inset: auto 0 -3px; height: 2px;
  background: var(--ef-yellow); transform-origin: left; transform: scaleX(0);
}
.ef-place:is(:hover,:focus-visible) strong::after { transform: scaleX(1); }
body:not([data-ef-motion=reduced]) .ef-place-copy strong::after { transition: transform 170ms var(--ef-ease-out); }
.ef-place { position: relative; }
@keyframes ef-place-out { to { opacity: 0; transform: translateY(-5px); } }
@keyframes ef-place-in { from { opacity: 0; transform: translateY(6px); } }
body:not([data-ef-motion=reduced]) .ef-place-meta[data-old] { animation: ef-place-out 120ms ease-in both; }
body:not([data-ef-motion=reduced]) .ef-place-meta[data-old] + .ef-place-meta { animation: ef-place-in 195ms 90ms var(--ef-ease-out) both; }
.ef-place-meta { display: inline-flex; gap: 12px; align-items: center; min-width: 0; }
.ef-place-meta[data-old] { position: absolute; left: 36px; pointer-events: none; }
@media (max-width: 650px) { .ef-place-meta[data-old] { left: 0; } }
.ef-scenery[data-departing] { z-index: 1; pointer-events: none; }

body[data-ef-hero="1"] .an3WzG_heroWorkspaceRow { padding-inline: 16px; margin: 0; }
body[data-ef-hero="1"] .an3WzG_heroWorkspaceRow :is(.WOwLGG_workspace,.WOwLGG_workspaceLabel) { color: var(--ef-text); }
@media (max-height: 650px) {
  body[data-ef-hero="1"] .an3WzG_composerHero { padding-bottom: 16px; gap: 6px; }
  .ef-hero-emblem { padding-bottom: 9px; }
  .ef-place-copy strong { font-size: 25px; }
}
@media (max-width: 840px) {
  .ef-enter-watch kbd, .ef-page-no { display: none; }
}
@media (max-width: 650px) {
  .ef-place > img, .ef-enter-watch img { display: none; }
  .ef-hero-emblem .ef-enter-watch { font-size: 12px; padding-inline: 8px; }
  .ef-place-en { font-size: 9px; }
}

/* Use the host's real selection and drag states. Never clip menus or the editor. */
body[data-ef-enabled="1"] .wtg9ga_root {
  background: var(--dsw-specific-sidebar-fill) !important;
}
body[data-ef-enabled="1"] .wtg9ga_root:not(.wtg9ga_collapsed) .wtg9ga_newSession {
  border: 0 !important; background: var(--ef-text) !important; color: var(--ef-surface-panel) !important;
  border-radius: 2px !important; font-weight: 700; letter-spacing: .06em;
  clip-path: var(--ef-clip-sm);
}
body[data-ef-enabled="1"] .wtg9ga_root:not(.wtg9ga_collapsed) .wtg9ga_newSession:hover {
  color: #141414 !important; background: #ffec1f !important;
}
body[data-ef-enabled="1"] :is(.wtg9ga_panelRow,.wnFoaW_sessionRow,.wnFoaW_projectRow) { border-radius: 2px; }
body[data-ef-enabled="1"] :is(.wtg9ga_panelActive,.wnFoaW_sessionRow.wnFoaW_selected) {
  background: var(--dsw-alias-interactive-bg-active) !important; box-shadow: inset 3px 0 var(--ef-yellow);
  color: var(--ef-text);
}
body[data-ef-enabled="1"] .wtg9ga_panelList { border-bottom: 1px solid var(--ef-border); padding-bottom: 10px; }
body[data-ef-enabled="1"] .wtg9ga_footArea { border-top: 1px solid var(--ef-border); }
body[data-ef-enabled="1"] :is(.wnFoaW_time,.wtg9ga_buildVersion) { font-variant-numeric: tabular-nums; }
body[data-ef-enabled="1"] .an3WzG_header:not(.an3WzG_headerBlank) {
  background: var(--ef-surface-panel);
  border-bottom: 1px solid var(--ef-border) !important;
}
body[data-ef-enabled="1"] .an3WzG_crumbCurrent { font-weight: 700; }
body[data-ef-enabled="1"] .an3WzG_tabActive { font-weight: 700; color: var(--ef-text); }
body[data-ef-enabled="1"] .an3WzG_tabActive::after { background: var(--ef-yellow) !important; height: 3px; }
body[data-ef-enabled="1"] .LOmM4q_bubble {
  background: var(--dsw-specific-bubble) !important;
  border: 1px solid var(--ef-border); border-radius: 3px !important;
  box-shadow: inset -3px 0 var(--ef-yellow), 0 2px 5px rgb(0 0 0 / 5%);
}
body[data-ef-enabled="1"] :is(.LOmM4q_fileCard,pre) {
  border-radius: 3px !important; border: 1px solid var(--ef-border);
}
body[data-ef-enabled="1"] [data-variant="think"] { box-shadow: inset 2px 0 var(--ef-border-strong); padding-inline-start: 12px; }
body[data-ef-enabled="1"] [data-code-block-banner] {
  border-radius: 3px 3px 0 0; border-bottom: 1px solid var(--ef-border);
}
body[data-ef-enabled="1"] .Zf6DNq_card {
  border-radius: 3px !important; border: 1px solid var(--ef-border-strong) !important;
  box-shadow: inset 3px 0 var(--ef-yellow);
}
body[data-ef-enabled="1"] .GRgSLq_card {
  background: var(--dsw-specific-input-major) !important;
  box-shadow: 0 5px 18px rgb(0 0 0 / 11%) !important;
  border: 1px solid var(--ef-border-strong) !important; border-radius: 4px !important;
}
body[data-ef-enabled="1"] .GRgSLq_card:focus-within {
  box-shadow: inset 0 -2px var(--ef-yellow), 0 4px 14px rgb(0 0 0 / 9%) !important;
  border-color: var(--ef-text-dim) !important;
}
body[data-ef-enabled="1"] .GRgSLq_primary:not(:disabled) {
  color: #16171a !important; background: var(--ef-yellow) !important; border-radius: 3px !important;
}
body[data-ef-enabled="1"] .GRgSLq_primary:hover:not(:disabled) { background: #ffdb19 !important; }
body[data-ef-enabled="1"] :is(.GRgSLq_add,.GRgSLq_select) { border-radius: 3px; }
body[data-ef-motion=reduced] :is(.ef-hud-btn,.ef-ugui-clickable,.ef-enter-watch,.ef-boot-overlay) {
  transition: none; animation: none;
}

/* The response ornament lives outside the Markdown body. Wide tables, code,
   editor chips and copied text keep their original width and semantics. */
body[data-ef-enabled="1"] [data-content-phase=active]::before {
  background: url('/endfield-theme/assets/img/deco_prts_main_top_left.png') top left / min(43%, 540px) auto no-repeat,
    var(--ef-plate) center / cover no-repeat;
}
body[data-ef-scheme=dark] [data-content-phase=active]::before { opacity: .055; }
body[data-ef-scheme=light] [data-content-phase=active]::before { opacity: .38; }
body:has(.AnXs9G_overlay) > .ef-boot-overlay { z-index: 1001; }
body[data-ef-enabled="1"] .ef-hero-emblem button:focus-visible,
body[data-ef-enabled="1"] .ef-hud-btn:focus-visible { outline: 2px solid currentColor; outline-offset: -3px; }
body[data-ef-enabled="1"] [data-chat-group-part="response"] .xMeOpW_root::before {
  content: var(--ef-assistant-name, "PRTS");
  max-width: 100%; box-sizing: border-box; overflow-wrap: anywhere;
  display: flex; align-items: center; align-self: flex-start;
  min-height: 32px; padding: 0 95px 0 42px; margin-bottom: 9px;
  color: var(--ef-text); letter-spacing: .1em;
  font: 700 14px 'EF-Bender', sans-serif;
  background: var(--ef-assistant-avatar, url('/endfield-theme/assets/img/avatar_prts.png')) left center / 32px 32px no-repeat,
    url('/endfield-theme/assets/img/banner_deco02.png') right center / 78px auto no-repeat;
}
body[data-ef-scheme=dark] [data-chat-group-part=response] .xMeOpW_root[data-streaming]::before { color: var(--ef-yellow); }
body[data-ef-enabled="1"] .an3WzG_root[data-phase=active] .an3WzG_header {
  background-image: linear-gradient(color-mix(in srgb, var(--ef-surface-panel) 64%,transparent),color-mix(in srgb, var(--ef-surface-panel) 64%,transparent)), url('/endfield-theme/assets/img/deco_prts_26.png');
  background-repeat: no-repeat; background-position: 65% 48%; background-size: 152px 19px;
}
body[data-ef-enabled="1"] .an3WzG_root[data-phase=active] .an3WzG_header .an3WzG_crumbCurrent {
  padding-inline-start: 9px;
  box-shadow: inset 3px 0 var(--ef-yellow);
}
body[data-ef-enabled="1"] .an3WzG_root[data-phase=active] .an3WzG_composerSeat {
  background: linear-gradient(transparent, var(--ef-surface-base) 32px);
}
body[data-ef-enabled="1"] .GRgSLq_row { border-top: 1px solid var(--ef-border); padding-top: 6px; }
.ef-quick-toggle {
  box-sizing: border-box;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  align-self: center;
  flex: none;
  gap: 7px;
  height: 36px;
  padding: 0 10px;
  border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(255, 255, 255, 0.14));
  background: transparent;
  color: var(--dsw-alias-label-secondary, inherit);
  font: inherit;
  font-size: 13px;
  line-height: 1;
  white-space: nowrap;
  overflow: hidden;
  transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease;
}
.ef-quick-toggle[data-wide="0"] {
  width: 36px;
  padding: 0;
  gap: 0;
}
.ef-quick-toggle:hover {
  background: var(--dsw-alias-interactive-bg-hover) !important;
  color: var(--dsw-alias-label-primary, inherit);
}
body[data-ef-enabled="1"] .ef-quick-toggle {
  background: transparent;
  color: var(--ef-text);
  border: 1px solid var(--ef-border-strong);
  border-radius: 3px;
}
.ef-quick-dot {
  flex: none;
  height: 15px;
  width: 16px;
  display: inline-block;
  background-color: currentColor;
  mask: url('/endfield-theme/assets/img/login_endfield_logo.png') center / contain no-repeat;
  -webkit-mask: url('/endfield-theme/assets/img/login_endfield_logo.png') center / contain no-repeat;
}
body[data-ef-scheme=dark] .ef-quick-toggle[data-active="1"] .ef-quick-dot { background: var(--ef-yellow); }
@media(max-width:980px) {
  body[data-ef-enabled="1"] .an3WzG_root[data-phase=active] .an3WzG_header { background-image: none; }
}
@media(max-width:620px) {
  body[data-ef-enabled="1"] [data-conversation-content]::after { display: none; }
}
@media(prefers-reduced-motion: reduce) {
  .ef-hud-root *, .ef-scenery * { transition: none !important; animation: none !important; }
}

/* The document transition exists only for discrete appearance changes. */
html[data-ef-appearance]::view-transition { pointer-events: none; }
html[data-ef-appearance]::view-transition-group(root) { animation-duration: 205ms; }
html[data-ef-appearance]::view-transition-old(root),
html[data-ef-appearance]::view-transition-new(root) {
  animation-duration: 205ms; animation-timing-function: cubic-bezier(.26,.66,.26,1);
}
body[data-ef-enabled="1"]:not([data-ef-motion=reduced]) [data-conversation-content]::after {
  transition: opacity 165ms ease;
}
body[data-ef-enabled="1"]:not([data-ef-motion=reduced]) :is(.GRgSLq_card,.wtg9ga_newSession,.wnFoaW_projectRow,[role=menuitem]) {
  transition: border-color 135ms ease, box-shadow 165ms ease, color 130ms ease, background-color 130ms ease;
}
body[data-ef-enabled="1"]:not([data-ef-motion=reduced]) :is(.wtg9ga_root,.mP3x-q_frame) :is(.wnFoaW_sessionRow,.wtg9ga_panelRow) {
  transition: color 135ms ease, background-color 145ms ease, box-shadow 165ms ease, scale 125ms ease-out;
}
body[data-ef-enabled="1"]:not([data-ef-motion=reduced]) [data-chat-group-part="response"] .xMeOpW_root::before {
  transition: color 150ms ease;
}
/* Fade compact header details without moving the native window controls. */
@media (prefers-reduced-motion: no-preference) {
  body:not([data-ef-motion=reduced]) :is(.ef-hud-titlebar-cluster,.ef-hud-clock,.ef-hud-dot,.ef-enter-watch kbd,.ef-page-no,.ef-place > img,.ef-enter-watch img) {
    transition: opacity 135ms ease, visibility 135ms, background-color 150ms ease;
  }
  @media (max-width: 850px) {
    body:not([data-ef-motion=reduced]) :is(.ef-hud-clock,.ef-hud-dot) {
      display: inline-block; opacity: 0; visibility: hidden; position: absolute; right: 0;
    }
  }
  @media (max-width: 590px) {
    body:not([data-ef-motion=reduced]) .ef-hud-titlebar-cluster {
      display: flex; opacity: 0; visibility: hidden; pointer-events: none;
    }
  }
  @supports (transition-behavior: allow-discrete) {
    body:not([data-ef-motion=reduced]) :is(.ef-enter-watch kbd,.ef-page-no,.ef-place > img,.ef-enter-watch img) {
      transition: opacity 130ms, display 130ms allow-discrete;
    }
    @starting-style {
      body:not([data-ef-motion=reduced]) :is(.ef-enter-watch kbd,.ef-page-no,.ef-place > img,.ef-enter-watch img) { opacity: 0; }
    }
    @media(max-width:840px) { .ef-enter-watch kbd,.ef-page-no { opacity: 0; } }
    @media(max-width:650px) { .ef-place > img,.ef-enter-watch img { opacity: 0; } }
  }
}

/* === 14. Fix Popup Menu Checkerboard & Stacking Glitch === */
body[data-ef-enabled="1"] [role="menu"],
body[data-ef-enabled="1"] [role="listbox"] {
  background: var(--ef-surface-elevated) !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  border-radius: 4px !important;
  clip-path: none !important;
  border: 1px solid var(--ef-border-strong) !important;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55) !important;
  z-index: 1200 !important;
}
body[data-ef-enabled="1"] [role="menu"] ._material_ri079_21,
body[data-ef-enabled="1"] [role="listbox"] ._material_ri079_21 {
  display: none !important;
  backdrop-filter: none !important;
}
body[data-ef-enabled="1"] [role="menuitem"] {
  border-radius: 2px !important;
}

/* === 16. True 1:1 Unity UGUI Renderer & WatchPanel_PC Viewport === */
.ef-wpc-overlay {
  pointer-events: auto;
  position: fixed;
  top: var(--dsh-windows-titlebar-height, 36px);
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1050;
  background: radial-gradient(circle at 50% 50%, rgba(16, 19, 24, 0.88) 0%, rgba(8, 10, 14, 0.96) 75%);
  overflow: hidden;
  user-select: none;
}
.ef-ugui-loading {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'EF-Orbitron', monospace;
  font-size: 13px;
  letter-spacing: 0.16em;
  color: #EAECEF;
}
.ef-ugui-viewport {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
.ef-ugui-canvas {
  position: absolute;
  left: 50%;
  top: 50%;
  transform-origin: center center;
  pointer-events: none;

}
.ef-ugui-node {
  box-sizing: border-box;
  pointer-events: none;
}
.ef-ugui-clickable {
  cursor: pointer;
  pointer-events: auto;

}

.ef-ugui-img,
.ef-ugui-solid,
.ef-ugui-sliced,
.ef-ugui-tiled {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  pointer-events: none;
}
.ef-ugui-text {
  position: absolute;
  inset: 0;
  display: flex;
  font-family: 'EF-HarmonyOS', sans-serif;
  font-weight: 700;
  line-height: 1.15;
  white-space: pre-wrap;
  overflow: hidden;
  pointer-events: none;
}

/* Official Operator Business Card inside PlayInfoPosNode (492x164) */
.ef-ugui-operator-card {
  position: absolute;
  inset: 6px 10px;
  border-radius: 6px;
  overflow: hidden;
  padding: 14px 20px;
  display: flex;
  align-items: center;
  gap: 18px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55);
}
.ef-ugui-op-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: fill;
  pointer-events: none;
}
.ef-ugui-op-avatar {
  position: relative;
  z-index: 2;
  width: 90px;
  height: 90px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.ef-ugui-op-frame {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.ef-ugui-op-logo {
  position: relative;
  width: 50px;
  height: 50px;
  object-fit: contain;
}
.ef-ugui-op-meta {
  position: relative;
  z-index: 2;
  flex: 1;
  min-width: 0;
}
.ef-ugui-op-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}
.ef-ugui-op-name {
  font-family: 'EF-HarmonyOS', sans-serif;
  font-size: 24px;
  font-weight: 700;
  color: #F4F4F0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ef-ugui-op-lv {
  font-family: 'EF-Orbitron', monospace;
  font-size: 26px;
  font-weight: 700;
  color: #FFFFFF;
}
.ef-ugui-op-uid {
  font-family: 'EF-Orbitron', monospace;
  font-size: 13.5px;
  color: #B4BAC4;
  margin: 5px 0 9px;
}
.ef-ugui-op-bar {
  position: relative;
  height: 8px;
  overflow: hidden;
}
.ef-ugui-op-track {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: fill;
  opacity: 0.45;
}
.ef-ugui-op-fill {
  position: relative;
  width: 68%;
  height: 100%;
  background: #F5E227;
}

/* Official Banner Art inside Prefab BannerList (365x128.5) */
.ef-ugui-banner-card {
  position: absolute;
  inset: 4px 6px;
  border-radius: 4px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  pointer-events: auto;
}
.ef-ugui-banner-scrim {
  position: relative;
  z-index: 2;
  padding: 8px 12px;
  background: linear-gradient(180deg, rgba(12, 14, 18, 0.25) 0%, rgba(12, 14, 18, 0.90) 100%);
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.ef-ugui-banner-tabs {
  display: flex;
  gap: 8px;
}
.ef-ugui-btab {
  flex: 1;
  border: 1px solid rgba(255, 255, 255, 0.28);
  background: rgba(18, 20, 24, 0.72);
  color: #E2E5EC;
  font-family: 'EF-HarmonyOS', sans-serif;
  font-size: 16px;
  font-weight: 600;
  padding: 5px 10px;
  border-radius: 2px;
  cursor: pointer;
}
.ef-ugui-btab.active {
  background: #F5E227;
  border-color: #F5E227;
  color: #141414;
}
.ef-ugui-banner-clock {
  font-family: 'EF-Orbitron', monospace;
  font-size: 13px;
  color: #D0D4DC;
  letter-spacing: 0.1em;
}

/* Share one response curve with the Watch and settings layers.
   Never apply transform to .mP3x-q_centerCol / .mP3x-q_rightbarCol / .an3WzG_header, because
   they contain position:fixed titlebar corner controls and floating panels. */
body[data-ef-enabled="1"]:not([data-ef-motion="reduced"]) :is(.an3WzG_body, .wtg9ga_root, .mP3x-q_bottomRow) {
  transition: transform 340ms cubic-bezier(.22,.8,.26,1), opacity 320ms cubic-bezier(.22,.8,.26,1);
  transform-origin: center center;
}
body[data-ef-enabled="1"][data-ef-surface-open="1"]:not([data-ef-motion="reduced"]) :is(.an3WzG_body, .wtg9ga_root, .mP3x-q_bottomRow) {
  transform: scale(.975) translate3d(0, 7px, 0);
  opacity: 0;
}
body[data-ef-enabled="1"]:not([data-ef-motion="reduced"]) :is(.mP3x-q_rightbarCol, .an3WzG_header > :not([data-conversation-header-corner])) {
  transition: opacity 320ms cubic-bezier(.22,.8,.26,1);
}
body[data-ef-enabled="1"][data-ef-surface-open="1"]:not([data-ef-motion="reduced"]) :is(.mP3x-q_rightbarCol, .an3WzG_header > :not([data-conversation-header-corner])) {
  opacity: 0;
}

`;
}
