import { evalHermiteTrack } from "./anim-player.js";
// Labels are independent of the host's localized, dynamically registered sections.
export const WATCH_ACTIONS = {
  new:["新会话","New session"], agent:["Agent 预设","Agent presets"], palette:["切换配色","Color scheme"],
  market:["插件市场","Marketplace"], model:["模型","Models"], archive:["归档","Archive"],
  workspace:["工作区","Workspace"], theme:["终末地主题","Endfield"], account:["账号与余额","Account"],
};
export function watchCardArt(kind) {
  if (kind === "ridge") return "/endfield-theme/assets/img/business_card_topic_normal_2.png";
  if (kind === "relay") return "/endfield-theme/assets/img/business_card_topic_normal_3.png";
  return "/endfield-theme/assets/watch_sprites/business_card_topic_normal_1.png";
}

// Original Hermite tracks, packed into the bundle at build time. Retarget
// size to a small scale delta so the native menus don't reflow during motion.
const SHELL_CLIPS = /* packed-shell-curves */ {};
const shellSamples = new Map();
export function terminalFrames(name) {
  if (shellSamples.has(name)) return shellSamples.get(name);
  const clip = SHELL_CLIPS[name];
  if (!clip) return null;
  const toast = name.startsWith("common_toast");
  const menu = name.startsWith("dropdown");
  const curve = clip.tracks.find(t => t.property === (toast ? "m_LocalScale.x" : "m_Alpha"));
  if (!curve) return null;
  const keys = curve.keyframes;
  const sample = time => Math.min(1,Math.max(0,evalHermiteTrack(keys,0,time)));
  const frames = Array.from({length:13},(_,i)=>{
    const p = sample(i*clip.duration/12);
    if (name === "mailcell_selected_in") return {opacity:.6+.4*p,translate:(p-1)*4+"px 0"};
    if (name === "dialog_bottom_in") return {opacity:p,translate:"0 "+(1-p)*8+"px"};
    return {opacity:p, translate:"0 "+((1-p)*(menu ? -5 : 8))+"px",
      scale:toast ? (.93+.07*p)+" 1" : "1 "+(.97+.03*p)};
  });
  const result = {frames,duration:Math.round(1000*clip.duration)};
  shellSamples.set(name,result);
  return result;
}
export function buildTerminalStyles() {
  return `
@keyframes ef-signal { from { opacity: .24; scale: .7; } to { opacity: 1; scale: 1; } }
@keyframes ef-receive { from { opacity: 0; translate: 0 5px; } }

body[data-ef-enabled="1"] {
  --ef-wash: color-mix(in srgb,var(--ef-text) 5%,transparent);
  --ef-edge: color-mix(in srgb,var(--ef-text) 16%,transparent);
  --ef-mark: #756800;
  --ef-mono: 'EF-Bender', 'EF-HarmonyOS', sans-serif;
}
body[data-ef-scheme=dark] { --ef-mark: var(--ef-yellow); }
body[data-ef-enabled="1"][data-ef-fonts=system] { --ef-mono: system-ui,sans-serif; }
body[data-ef-enabled="1"] :is(.V4vHZW_scroll,.AnXs9G_options,.wtg9ga_root,.m2i3Fa_main,[role=listbox]) {
  scrollbar-color:var(--ef-border-strong) transparent; scrollbar-width:thin;
}
body[data-ef-enabled="1"] .wnFoaW_projectRow {
  color:var(--ef-text-dim); font-weight:600; letter-spacing:.035em;
}
body[data-ef-enabled="1"] .wnFoaW_sessionRow.wnFoaW_selected {
  background:linear-gradient(95deg,color-mix(in srgb,var(--ef-yellow) 13%,transparent),var(--ef-wash)) !important;
  box-shadow:inset 3px 0 var(--ef-yellow); color:var(--ef-text)!important;
}
/* Optimistic paint only. The tree's aria-selected, focus and actions
   continue to belong to DSH until it commits the requested session. */
body[data-ef-enabled="1"][data-ef-picking=press] .wnFoaW_sessionRow.wnFoaW_selected:not([data-ef-pressed]),
body[data-ef-enabled="1"][data-ef-picking=open] .wnFoaW_sessionRow.wnFoaW_selected:not([data-ef-opening]) {
  background:transparent !important; box-shadow:none; transition:none !important;
}
body[data-ef-enabled="1"][data-ef-picking=press] [data-ef-pressed],
body[data-ef-enabled="1"][data-ef-picking=open] [data-ef-opening] {
  color:var(--ef-text) !important;
  background:color-mix(in srgb,var(--ef-yellow) 14%,var(--ef-surface-base)) !important;
  box-shadow:inset 3px 0 var(--ef-yellow); transition:none !important;
}
body :is([data-ef-pressed],[data-ef-opening]) > .wnFoaW_slot {
  position:relative; color:var(--ef-mark);
}
body :is([data-ef-pressed],[data-ef-opening]) > .wnFoaW_slot > * { opacity:0 !important; }
body[data-ef-picking] :is([data-ef-pressed],[data-ef-opening]) > .wnFoaW_slot::before {
  content:""; position:absolute; inset:0; margin:auto; width:16px; height:16px; pointer-events:none;
  background:center/contain no-repeat url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='13' fill='none' stroke='%23ffec1f' stroke-width='4' stroke-dasharray='24 9 40 9'/%3E%3Cpath fill='%23ffec1f' d='M16 10L22 16 16 22 10 16Z'/%3E%3C/svg%3E");
}
body[data-ef-scheme=light][data-ef-picking] :is([data-ef-pressed],[data-ef-opening]) > .wnFoaW_slot::before {
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='13' fill='none' stroke='%23756800' stroke-width='4' stroke-dasharray='24 9 40 9'/%3E%3Cpath fill='%23756800' d='M16 10L22 16 16 22 10 16Z'/%3E%3C/svg%3E");
}
@keyframes ef-session-spin { to { transform:rotate(360deg); } }
body[data-ef-picking]:not([data-ef-motion=reduced]) :is([data-ef-pressed],[data-ef-opening]) > .wnFoaW_slot::before {
  animation:ef-session-spin .84s linear infinite;
}
.ef-unfold-prime {
  position:fixed; top:0; left:0; width:144px; height:150px; contain:strict;
  overflow:hidden; pointer-events:none; opacity:.004; z-index:1;
}
.ef-unfold {
  position:fixed; inset:0; pointer-events:none; z-index:4; overflow:hidden;
}
body[data-ef-surface-open] .ef-unfold { visibility:hidden; }
.ef-unfold-field { position:absolute; overflow:hidden; contain:strict; }
.ef-unfold-front {
  position:absolute; width:480px; height:480px; margin:-240px;
  will-change:transform,opacity; opacity:0;
}
.ef-unfold-source {
  position:absolute; width:240px; height:80px; margin:-40px 0 0 -80px;
  transform-origin:80px 40px; opacity:0;
}
body[data-ef-enabled="1"] .wnFoaW_time { font-family:var(--ef-mono); letter-spacing:.04em; }
body[data-ef-enabled="1"] .an3WzG_crumbCurrent::before {
  content:""; display:inline-block; vertical-align:-.14em; width:1.14em; height:1.14em; margin-inline-end:8px;
  mask:url('/endfield-theme/assets/img/sns_icon_chat.png') center/contain no-repeat; background:currentColor;
}
body[data-ef-enabled="1"] :is(.LOmM4q_userRow ._0b_jRq_bubble,.LOmM4q_userRow [data-message-bubble]) {
  border-radius:8px 2px 8px 8px; background:var(--ef-wash)!important;
  box-shadow:inset -2px 0 var(--ef-border-strong),inset 0 0 0 1px var(--ef-border);
}
body[data-ef-enabled="1"] .GRA1Wq_markdown { line-height:1.72; }
body[data-ef-enabled="1"] .GRA1Wq_markdown :is(h1,h2,h3) { line-height:1.42; font-weight:700; letter-spacing:.012em; }
body[data-ef-enabled="1"] .GRA1Wq_markdown blockquote {
  margin-inline:0; padding:6px 16px; background:var(--ef-wash); color:var(--ef-text);
  border-inline-start:3px solid var(--ef-mark);
}
body[data-ef-enabled="1"] .GRA1Wq_markdown :is(td,th) { border-color:var(--ef-edge); padding:7px 12px; }
body[data-ef-enabled="1"] .GRA1Wq_markdown th { background:var(--ef-wash); text-align:start; }
body[data-ef-enabled="1"] :is(.AhNOcG_card,.hKdVjq_ioCard,.cr4P6W_ioCard) {
  border:1px solid var(--ef-edge); border-radius:4px; background:var(--ef-surface-panel);
}
body[data-ef-enabled="1"] .AhNOcG_card pre { border:none; }
body[data-ef-enabled="1"] .AhNOcG_banner {
  background:var(--ef-wash); border-bottom:1px solid var(--ef-border); font:600 13px var(--ef-mono);
}
body[data-ef-enabled="1"] :is(.VJlF5q_thinkBody,.xXe6ja_reasoning,.xMeOpW_reasoning) {
  border-inline-start:1px dashed var(--ef-border-strong); padding-inline-start:14px; color:var(--ef-text-dim);
}
body[data-ef-enabled="1"] :is(.hKdVjq_summary,.cr4P6W_summary,.iFrn8G_summary,.VJlF5q_summary) {
  background:linear-gradient(100deg,var(--ef-wash),transparent); border-radius:2px;
  box-shadow:inset 2px 0 var(--ef-edge); padding:5px 10px;
}
body[data-ef-enabled="1"] :is(.hKdVjq_summary,.cr4P6W_summary,.iFrn8G_summary,.VJlF5q_summary):is(:hover,[aria-expanded=true]) {
  background-color:var(--ef-wash); box-shadow:inset 2px 0 var(--ef-yellow);
}
body[data-ef-enabled="1"] :is(.hKdVjq_errorSummary,.cr4P6W_errorSummary,.LOmM4q_turnErrorMessage,.m2i3Fa_error) {
  border-inline-start:3px solid var(--ef-bad); padding-inline-start:10px;
}
body[data-ef-enabled="1"] .V4vHZW_runningIcon > * { display:none !important; }
body[data-ef-enabled="1"] .V4vHZW_runningIcon::before {
  content:""; position:absolute; inset:0;
  mask:url('/endfield-theme/assets/img/sns_icon_task.png') center/contain no-repeat;
  -webkit-mask:url('/endfield-theme/assets/img/sns_icon_task.png') center/contain no-repeat;
  background:var(--ef-mark);
}
/* Each provider can return null on mount. The slot anchors exist before
   their controls do, so reserve the track and baseline from the first paint. */
body[data-ef-enabled="1"] [data-content-phase]:not([data-content-phase=hero]) [data-composer-dock] {
  box-sizing:border-box; width:100%; min-width:0; flex-wrap:nowrap;
  min-height:calc(32px + var(--dsh-content-font-delta-secondary,0px));
  container:ef-dock / inline-size;
  align-items:center; font-variant-numeric:tabular-nums;
}
body[data-ef-enabled="1"] [data-composer-dock] > :is([data-slot="conversation.composer.dock"],[data-ef-stats-copy]) {
  display:flex !important; align-items:center; gap:8px;
  min-width:0; max-width:100%; opacity:1;
}
body[data-ef-enabled="1"]:not([data-ef-motion=reduced]) [data-composer-dock] > [data-slot="conversation.composer.dock"] {
  transition:opacity 310ms cubic-bezier(.32,.04,.26,1);
}
body[data-ef-enabled="1"] [data-ef-chat-wait] [data-composer-dock] > [data-slot="conversation.composer.dock"],
body[data-ef-enabled="1"] [data-composer-dock] > [data-slot][data-ef-stats-pending] {
  visibility:hidden; opacity:0; transition:none;
}
/* DSH's list items have display:contents. Place the controls directly,
   leaving the middle track free when the cost module registers late. */
body[data-ef-enabled="1"] [data-composer-dock] > :is([data-slot="conversation.composer.dock"],[data-ef-stats-copy]):has([data-plugin*="dsh-plugin-save-token"],.st-strip) {
  display:grid !important; width:1114px; max-width:100%; gap:0 8px;
  grid-template-columns:minmax(0,164fr) minmax(0,194fr) minmax(0,388fr) minmax(0,344fr);
  grid-template-areas:"activity usage cost saver";
  grid-auto-flow:column; grid-auto-columns:auto;
  grid-template-rows:calc(26px + var(--dsh-content-font-delta-secondary,0px));
}
body[data-ef-enabled="1"] [data-composer-dock] [data-composer-stat=activity] { grid-area:activity; }
body[data-ef-enabled="1"] [data-composer-dock] [data-composer-stat=usage] { grid-area:usage; }
body[data-ef-enabled="1"] [data-composer-dock] :is(.cm-dp,.cm-dp-status) { grid-area:cost; }
body[data-ef-enabled="1"] [data-composer-dock] :is(.cm-dp,.cm-dl,.cm-dp-status) {
  box-sizing:border-box; min-width:0; max-width:100%; white-space:nowrap;
  text-overflow:ellipsis; overflow:hidden; font-variant-numeric:tabular-nums;
}
body[data-ef-enabled="1"] [data-composer-dock] .st-strip {
  grid-area:saver; box-sizing:border-box; margin:0; padding:2px 10px;
  gap:10px; line-height:18px; white-space:nowrap; flex-wrap:nowrap;
  justify-content:flex-start; align-items:center; min-width:0;
  overflow-x:auto; scrollbar-width:none; pointer-events:auto;
}
body[data-ef-enabled="1"] [data-composer-dock] .st-strip > span { flex:none; }
@container ef-dock (max-width:1080px) {
  body[data-ef-enabled="1"] [data-composer-dock] > :is([data-slot="conversation.composer.dock"],[data-ef-stats-copy]):has([data-plugin*="dsh-plugin-save-token"],.st-strip) {
    width:748px; grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);
    grid-template-areas:"activity usage" "cost saver";
    grid-template-rows:repeat(2,calc(25px + var(--dsh-content-font-delta-secondary,0px)));
    justify-items:center;
  }
}
@container ef-dock (max-width:740px) {
  body[data-ef-enabled="1"] [data-composer-dock] .st-strip { padding:2px 6px; gap:6px; }
  body[data-ef-enabled="1"] [data-composer-dock] .st-strip > span:first-child { display:none; }
}

body[data-ef-enabled="1"] .GRgSLq_card {
  position:relative; border-radius:7px 2px 7px 2px!important;
  background-image:linear-gradient(105deg,transparent 65%,var(--ef-wash))!important;
}
body[data-ef-enabled="1"] .GRgSLq_card::after {
  content:""; pointer-events:none; position:absolute; inset:auto 8px -1px; height:2px;
  background:var(--ef-yellow); transform:scaleX(0); transform-origin:left;
}
body[data-ef-enabled="1"] .GRgSLq_card:focus-within {
  box-shadow:0 6px 15px #0002!important;
}
body[data-ef-enabled="1"] .GRgSLq_card:focus-within::after { transform:scaleX(1); }
body[data-ef-enabled="1"] .GRgSLq_row {
  background:url('/endfield-theme/assets/img/common_deco_gradient_line.png') top left/100% 1px no-repeat;
}
body[data-ef-enabled="1"] .GRgSLq_primary:not(:disabled) {
  background-image:url('/endfield-theme/assets/img/setting_btn_active.png')!important;
  background-size:cover!important; box-shadow:0 2px 0 #0003;
}
body[data-ef-enabled="1"] .GRgSLq_primary:has(.GRgSLq_sendingSpinner) { background:#ddd!important; }
body[data-ef-enabled="1"] :is(.EEnIVa_card,.LOmM4q_fileCard,.jrmgQW_modelRow,.m2i3Fa_card,.V7pFBG_approval) {
  border-radius:4px; box-shadow:inset 0 0 0 1px var(--ef-edge); background-color:var(--ef-surface-elevated);
}
body[data-ef-enabled="1"] :is(.m2i3Fa_card,.jrmgQW_modelRow,.EEnIVa_card):is(:hover,:focus-within) {
  box-shadow:inset 3px 0 var(--ef-yellow),inset 0 0 0 1px var(--ef-border-strong);
}
body[data-ef-enabled="1"] .m2i3Fa_card {
  background-image:linear-gradient(90deg,var(--ef-surface-elevated) 58%,transparent),url('/endfield-theme/assets/img/bg_prts_item.png');
  background-repeat:no-repeat; background-position:right; background-size:100% 100%,auto 100%;
}
body[data-ef-enabled="1"] :is(.m2i3Fa_search,.AnXs9G_options input[type=search]) {
  border-radius:2px; background:var(--ef-wash); border:1px solid var(--ef-edge);
}
body[data-ef-enabled="1"] :is(.EEnIVa_progressBar,.yTDIAG_progressBar) { background:var(--ef-yellow); }
body[data-ef-enabled="1"] .mwbuSa_wrap {
  outline:1px dashed var(--ef-yellow); outline-offset:-10px; background:color-mix(in srgb,var(--ef-surface-base) 89%,transparent);
}
body[data-ef-enabled="1"] .n-Yh7q_gallery { background-color:#101215ee; }
body[data-ef-enabled="1"] :is([role=menuitem],[role=option]):is(:hover,:focus-visible,[aria-selected=true]) {
  background-color:var(--ef-wash); box-shadow:inset 3px 0 var(--ef-yellow);
}
body[data-ef-enabled="1"] :is(.eHXGia_bubble,[role=tooltip]) {
  border-radius:2px; background:#191b1f; color:#eee; box-shadow:inset 2px 0 var(--ef-yellow),0 3px 9px #0002;
}
body[data-ef-enabled="1"] .IeL-4W_toast {
  background:linear-gradient(100deg,#16171af7,#191b1ee8),url('/endfield-theme/assets/img/bg_mail_strip.png') center/cover;
  color:#fafafa; border-radius:3px; box-shadow:inset 3px 0 var(--ef-yellow),0 6px 20px #0002;
}
body[data-ef-enabled="1"] .IeL-4W_toast::after {
  content:""; width:32px; height:14px; opacity:.52; background:url('/endfield-theme/assets/img/deco_mail_barcode_icon.png') center/contain no-repeat;
}
body[data-ef-enabled="1"] :is(.m2i3Fa_dialog,.V7pFBG_approval,.Zf6DNq_card) {
  background-image:linear-gradient(110deg,var(--ef-surface-panel) 58%,transparent),url('/endfield-theme/assets/img/deco_settings_bg_contour.png');
  background-size:cover,auto 80px; background-position:right top; background-repeat:no-repeat;
}
body[data-ef-plate=plain] .AnXs9G_panel[data-ef-radial-open="1"] { background:var(--ef-surface-base)!important; }
body[data-ef-plate=scene] .AnXs9G_panel[data-ef-radial-open="1"] {
  background:linear-gradient(115deg,var(--ef-gs-tint),color-mix(in srgb,var(--ef-surface-base) 48%,transparent)),
    var(--ef-current-scene,url('/endfield-theme/assets/img/bg_loading_dijiang_1.png')) center/cover var(--ef-surface-base)!important;
}
body[data-ef-plate] .AnXs9G_panel[data-ef-watch-home]:not([data-ef-mixing]):not(:has(> [data-ef-opaque])) {background:transparent!important;}
body[data-ef-enabled="1"] .AnXs9G_options :is(input:not([type]),input[type=text],input[type=number],select,textarea) {
  color:var(--ef-text); background-color:var(--ef-surface-base); border:1px solid var(--ef-edge); border-radius:3px;
}
body[data-ef-enabled="1"] .AnXs9G_options :is(input,select,textarea):focus-visible { outline:2px solid var(--ef-mark); outline-offset:2px; }
body[data-ef-enabled="1"] .AnXs9G_options :is(input[type=range],input[type=checkbox],input[type=radio]) { accent-color:var(--ef-mark); }
.ef-pref-row select { min-height:32px; min-width:min(45%,180px); padding-inline:10px; font:inherit; }
.ef-id-preview {
  display:flex; align-items:center; gap:14px; padding:14px 18px; color:white; border-radius:4px;
  background-size:cover; background-position:center; max-width:480px; box-shadow:inset 3px 0 #ffec1f;
}
.ef-id-preview img { width:56px; height:56px; border-radius:4px; object-fit:cover; }
.ef-id-preview div { min-width:0; }
.ef-id-preview strong { display:block; font-size:20px; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
.ef-id-preview small,.ef-id-preview span { font:700 12px var(--ef-mono); letter-spacing:.14em; }
.ef-id-preview span { margin-inline-start:auto; color:#ffec1f; }
.ef-ugui-op-meta { min-width:0; }
.ef-ugui-op-uid, .ef-map-help { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.ef-map-help { max-width:390px; margin-inline:auto; }
.ef-ugui-op-uid { max-width:204px; }
.ef-ugui-banner-tabs[data-count="2"][data-tab-index="0"]::after { transform:none; }
.ef-ugui-banner-tabs[data-count="2"][data-tab-index="1"]::after { transform:translateX(calc(100% + 4px)); }
.ef-ugui-banner-tabs[data-count="1"]::after { width:100%; transform:none; }
.ef-pref-group[data-pref-group=mediaGroup] { content-visibility:auto; contain-intrinsic-block-size:auto 766px; }
.ef-pref-group[data-pref-group=hotkeys] { content-visibility:auto; contain-intrinsic-block-size:auto 298px; }
.ef-survey .ef-scale { width:78px; box-sizing:border-box; contain:layout paint; }
.ef-ugui-op-name { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:205px; }
.ef-ugui-banner-tabs[data-count="3"] { gap:0; }
.ef-ugui-banner-tabs[data-count="3"] .ef-ugui-btab:not(.ef-ugui-next) { flex:1 1 0; min-width:0; padding:0; font-size:18px; }
.ef-ugui-banner-tabs[data-count="3"]::after { width:calc(100% / 3); transform:none; }
.ef-ugui-banner-tabs[data-count="3"][data-paged=true]::after { width:calc((100% - 74px) / 3); }
.ef-ugui-banner-tabs[data-count="3"][data-mode=settings]::after { transform:translateX(100%); }
.ef-ugui-banner-tabs[data-count="3"][data-mode=plugins]::after { transform:translateX(200%); }
.ef-ugui-tile-label .ef-ugui-text > span { text-wrap:balance; text-overflow:clip!important; }
.ef-ugui-tile-label .ef-ugui-text { white-space:normal!important; }
.ef-survey { position:absolute; inset:0; pointer-events:none; color:#fff; font:700 13px 'EF-Bender',sans-serif; letter-spacing:.08em; }
.ef-survey svg { width:100%; height:100%; overflow:visible; }
.ef-survey .ef-scale { position:absolute; left:50%; top:75%; translate:-50%; padding:2px 9px; color:#fafafa; background:#0b1318ad; }
.ef-survey .ef-scale::before { content:""; display:block; height:4px; border:1px solid #eee; border-top:0; margin-bottom:3px; }
.ef-orbit-lines { opacity:0; pointer-events:none; }
.ef-ugui-center-map[data-view=orbit] .ef-orbit-lines { opacity:.85; }
.ef-ugui-center-map[data-view=orbit] .ef-ground-grid { opacity:0; }
.ef-map-pin[data-status=busy] .ef-map-base { outline:2px solid #fff6; outline-offset:5px; }
.ef-map-pin[data-status=waiting] .ef-map-mast span { background:#ffaf49; color:#151515; }
.ef-map-pin[data-status=failure] .ef-map-mast span { background:#ff5458; color:#151515; }
.ef-map-pin[data-status=pinned] .ef-map-mast span::after { content:" ◆"; }
.ef-scenery[data-scene=prts] { --ef-veil:rgba(13,16,20,.4)!important; }
body[data-ef-scheme=light] .ef-scenery[data-scene=prts] { --ef-veil:rgba(243,243,243,.72)!important; }
.ef-scenery::before {
  content:""; position:absolute; inset:0; z-index:1; opacity:0;
  background:repeating-linear-gradient(0deg,#0003 0 1px,transparent 1px 5px);
}
body:not([data-ef-motion=reduced]) .ef-scenery::before { transition:opacity 230ms; }
.ef-scenery[data-scene=prts]::before { opacity:.2; }
body[data-ef-enabled="1"] .ef-scenery::after {
  background:linear-gradient(0deg,rgb(var(--ef-base)) 0%,rgba(var(--ef-base),.83) 16%,rgba(var(--ef-base),.34) 42%,transparent 77%),
    radial-gradient(ellipse 66% 60% at 18% 24%,var(--ef-veil),transparent 90%);
}
body[data-ef-enabled="1"] .ef-hero-emblem .ef-place {
  background:linear-gradient(90deg,color-mix(in srgb,var(--ef-surface-base) 88%,transparent),transparent);
  border-inline-start:3px solid var(--ef-yellow); padding:8px 20px 8px 10px;
}
body[data-ef-enabled="1"] .ef-place .ef-place-meta[data-old] { left:46px; }
@media (prefers-reduced-motion:no-preference) {
  body[data-ef-enabled="1"]:not([data-ef-motion=reduced]) :is(.ef-ground-grid,.ef-orbit-lines,.ef-survey .ef-scale) { transition:opacity 210ms; }
  body[data-ef-enabled="1"]:not([data-ef-motion=reduced]) .GRgSLq_card::after { transition:transform .21s var(--ef-ease-out); }
  body[data-ef-enabled="1"]:not([data-ef-motion=reduced]) :is(.GRgSLq_primary,.GRgSLq_select,.hKdVjq_summary,.cr4P6W_summary,.VJlF5q_summary,.m2i3Fa_card,.jrmgQW_modelRow,.EEnIVa_card,.ef-pref-action,.AhNOcG_copyButton,[role=option]) {
    transition:background-color 140ms,color 140ms,box-shadow 170ms,scale 130ms var(--ef-ease-out);
  }
  body[data-ef-enabled="1"]:not([data-ef-motion=reduced]) :is(.GRgSLq_primary,.ef-pref-action,.AhNOcG_copyButton,.GRgSLq_add):active { scale:.95; }
  body[data-ef-enabled="1"]:not([data-ef-motion=reduced]) :is(.GRgSLq_pending,.mwbuSa_wrap,.ef-id-preview,.n-Yh7q_gallery,.EEnIVa_card,.VJlF5q_thinkBody,.hKdVjq_bodyWrap,.cr4P6W_bodyWrap) { animation:ef-receive .18s var(--ef-ease-out); }
  body[data-ef-enabled="1"]:not([data-ef-motion=reduced]):not([data-ef-surface-open]) .V4vHZW_runningIcon::before { animation:ef-signal .86s ease-in-out infinite alternate; }
  body[data-ef-enabled="1"]:not([data-ef-motion=reduced]) .ef-wpc-overlay:not([data-ef-parked]) .ef-map-pin[data-status=busy] .ef-map-base { animation:ef-signal .92s ease-in-out infinite alternate; }
}
/* Keep native per-turn collapsing, approvals and copy targets intact. */
body[data-ef-enabled="1"] [data-turn-process-member]:not([data-turn-process-hidden]) {
  border-inline-start:1px solid var(--ef-edge); padding-inline-start:12px;
}
body[data-ef-enabled="1"] [data-chat-call-id] :is([data-tool],[data-program-call]) {
  --ef-operation:var(--ef-border-strong);
  border-inline-start:2px solid var(--ef-operation); padding-inline-start:7px;
}
body[data-ef-enabled="1"] [data-chat-call-id] :is([data-tool],[data-program-call])[data-state=running] {
  --ef-operation:var(--ef-yellow); background:linear-gradient(90deg,var(--ef-wash),transparent);
}
body[data-ef-enabled="1"] [data-chat-call-id] :is([data-error=true],[data-state=error],[data-state=failed]) { --ef-operation:var(--ef-bad); }
body[data-ef-enabled="1"] [data-chat-call-id] :is([data-state=success],[data-state=completed]) { --ef-operation:color-mix(in srgb,var(--ef-ok) 65%,var(--ef-border)); }
body[data-ef-enabled="1"] [data-chat-call-id] :is(.hKdVjq_summary,.cr4P6W_summary) { box-shadow:none; }
body[data-ef-fonts=full] :is(.AhNOcG_content, .cr4P6W_ioText, .hKdVjq_codeBody, .GRA1Wq_markdown pre) :is(code,pre) { font-family:'EF-Code',monospace; }
body[data-ef-enabled="1"] [data-message-bubble] {
  border-radius:8px 2px 8px 8px; background-color:var(--ef-wash);
  box-shadow:inset -2px 0 var(--ef-edge),inset 0 0 0 1px var(--ef-border);
}
body[data-ef-enabled="1"] .LOmM4q_userStack {
  padding-inline-end:42px; position:relative;
}
body[data-ef-enabled="1"] .LOmM4q_userStack::after {
  content:""; position:absolute; right:0; top:0; width:32px; height:32px;
  background:var(--ef-portrait,var(--ef-account-portrait,url('/endfield-theme/assets/img/avatar_operator.png'))) center/cover;
  border-radius:4px; pointer-events:none;
}
.ef-terminal-busy {
  display:flex; align-items:center; gap:7px; position:absolute; right:calc(100% + 14px);
  height:19px; padding:0 8px; white-space:nowrap; font:600 11px var(--ef-mono);
  pointer-events:none; letter-spacing:.04em; background:var(--ef-wash); opacity:0;
}
.ef-terminal-busy[data-live] { opacity:1; }
.ef-terminal-busy::before { content:""; width:7px; height:7px; background:var(--ef-yellow); transform:rotate(45deg); }
.ef-terminal-busy[data-live=approval]::before { background:var(--ef-warn); }
.ef-terminal-busy::after { content:""; position:absolute; inset:auto 0 0; height:1px; background:url('/endfield-theme/assets/img/common_deco_link_line.png') left/100% 100%; }
body[data-ef-scheme=dark] .ef-landscape[data-scene=prts] { filter:invert(1); }
.ef-foreground { position:absolute; inset:0; opacity:0; pointer-events:none; }
.ef-foreground[data-active=true] { opacity:1; }
.ef-foreground img { width:100%; height:100%; object-fit:cover; opacity:0; }
.ef-foreground img[data-ready] { opacity:1; }
/* Host controls retain their native states, semantics and hit boxes. */
body[data-ef-enabled="1"] :is(.YND1Ca_dialog,.KGxpjW_card,._4xPJAW_surface,.DONvYq_field,.dqzJAG_wrap,.O0EOaW_button) {
  border-radius:4px;
}
body[data-ef-enabled="1"] .YND1Ca_dialog {
  background:var(--ef-surface-panel); border:1px solid var(--ef-edge); box-shadow:0 12px 36px #0003;
}
body[data-ef-enabled="1"] .YND1Ca_header {
  background:linear-gradient(110deg,var(--ef-surface-panel) 50%,transparent),url('/endfield-theme/assets/img/deco_settings_bg_contour.png') right center/auto 100% no-repeat;
}
body[data-ef-enabled="1"] .YND1Ca_footer { border-top:1px solid var(--ef-edge); }
body[data-ef-enabled="1"] :is(.PoE2lq_switch,.PoE2lq_thumb,.VgtyVW_control,.VgtyVW_indicator,.VgtyVW_tab,.PbX5Va_key) {
  border-radius:2px;
}
body[data-ef-enabled="1"] :is(.PoE2lq_switch[aria-checked=true],.VgtyVW_indicator,.O0EOaW_button.O0EOaW_primary:not(:disabled,.YND1Ca_warning,[data-danger])) {
  background:var(--ef-yellow) url('/endfield-theme/assets/img/setting_btn_active.png') center/cover; color:#16171a;
}
body[data-ef-enabled="1"] .VgtyVW_tab[aria-selected=true] { color:#16171a; font-weight:600; }
body[data-ef-enabled="1"] .PoE2lq_switch[aria-checked=true] .PoE2lq_thumb { background:#16171a; }
body[data-ef-enabled="1"] .xfoxfW_checkbox input:checked { background:var(--ef-text); border-color:var(--ef-text); }
body[data-ef-enabled="1"] .xfoxfW_control :is(.xfoxfW_mark,.xfoxfW_dash) { color:var(--ef-surface-base); }
body[data-ef-enabled="1"] ._4xPJAW_material { background:var(--ef-surface-elevated); backdrop-filter:none; border:1px solid var(--ef-edge); }
body[data-ef-enabled="1"] :is(.i9XceG_selected,.i9XceG_item:not(.i9XceG_danger):hover) { box-shadow:inset 3px 0 var(--ef-yellow); }
body[data-ef-enabled="1"] .i9XceG_danger { color:var(--ef-bad); }
body[data-ef-enabled="1"] .YktDMq_block { background:var(--ef-surface-base); border:1px solid var(--ef-edge); border-radius:3px; }
body[data-ef-enabled="1"] .YktDMq_header { background:var(--ef-wash); border-bottom:1px solid var(--ef-border); }
body[data-ef-fonts=full] :is(.YktDMq_command,.YktDMq_output,.YktDMq_cwd) { font-family:'EF-Code',monospace; }
body[data-ef-enabled="1"] .hE4tRW_durationNumber { font-family:var(--ef-mono); font-variant-numeric:tabular-nums; }
body[data-ef-enabled="1"] :is(.DONvYq_field,.dqzJAG_wrap):focus-within { box-shadow:inset 0 -2px var(--ef-yellow); }
body[data-ef-enabled="1"] .IeL-4W_toast { animation-name:IeL-4W_dsh-toast-fade; animation-duration:1s; animation-delay:var(--dsh-toast-hold,3s); animation-fill-mode:forwards; }
@media (prefers-reduced-motion:no-preference) {
  body[data-ef-enabled="1"]:not([data-ef-motion=reduced]) :is(.PoE2lq_thumb,.VgtyVW_indicator,.xfoxfW_control input,.O0EOaW_button,.PoE2lq_switch,.DONvYq_field,.dqzJAG_wrap) {
    transition:transform 185ms var(--ef-ease-out),color 135ms,background-color 150ms,box-shadow 160ms,border-color 140ms;
  }
}
body[data-ef-motion=reduced] :is(.PoE2lq_thumb,.VgtyVW_indicator,.VgtyVW_tab) { transition:none; }
.ef-archive-legend {
  position:absolute; top:10%; right:6%; color:var(--ef-text); opacity:0; z-index:1;
  display:grid; grid-template-columns:auto auto; column-gap:18px; align-items:center;
  text-align:end; font:700 12px var(--ef-mono); letter-spacing:.13em;
}
.ef-archive-legend span:first-child { font:700 33px var(--ef-mono); letter-spacing:.08em; }
.ef-archive-legend i { height:4px; background:repeating-linear-gradient(90deg,currentColor 0 1px,transparent 1px 5px); }
.ef-archive-legend small { font:700 9px var(--ef-mono); letter-spacing:.15em; }
.ef-archive-legend::before { content:""; position:absolute; inset:-7px -12px auto auto; width:12px; height:12px; background:url('/endfield-theme/assets/img/deco_hudmode_line01.png') center/contain; }
.ef-archive-legend::after { content:""; position:absolute; left:-30px; top:11px; width:14px; height:14px; background:var(--ef-yellow); transform:rotate(45deg); }
.ef-scenery[data-scene=prts] .ef-archive-legend { opacity:.78; }
body:not([data-ef-motion=reduced]) .ef-archive-legend { transition:opacity 280ms var(--ef-ease-out); }
@container (max-width:660px) { .ef-archive-legend { display:none; } }
@container (max-height:480px) { .ef-archive-legend { display:none; } }
body[data-ef-enabled="1"] .ef-hud-titlebar-cluster { color:var(--ef-text); }
body[data-ef-plate=scene] .AnXs9G_nav { background:color-mix(in srgb,var(--ef-surface-base) 86%,transparent); }
.ef-ugui-banner-tabs[data-count="3"] .ef-ugui-next:disabled { margin-left:0; }
.ef-map-list { mask:url('/endfield-theme/assets/img/bg_sns_mask.png') center/100% 100%,linear-gradient(#000c,#000c); }
@media (max-width:840px) { .ef-terminal-busy { display:none; } }
@media (max-width:650px) {
  body[data-ef-enabled="1"] .LOmM4q_userStack { padding-inline-end:0; }
  body[data-ef-enabled="1"] .LOmM4q_userStack::after { display:none; }
  body[data-ef-enabled="1"] .ef-hero-emblem .ef-place { padding-inline:5px; gap:5px; }
  .ef-place-copy strong { font-size:clamp(16px,4vw,24px); }
  .ef-place-en { max-width:32vw; overflow:hidden; text-overflow:ellipsis; }
}
@keyframes ef-scene-arrival { from { scale:1.035; } to { scale:1; } }
@media (prefers-reduced-motion:no-preference) {
  body[data-ef-enabled="1"]:not([data-ef-motion=reduced]) :is(.ef-terminal-busy,.ef-foreground,.ef-foreground img) { transition:opacity .24s; }
  body[data-ef-enabled="1"]:not([data-ef-motion=reduced]) .ef-scenery[data-drift=on] .ef-landscape[data-ready] {
    animation:ef-scene-arrival 3.2s cubic-bezier(.17,.7,.24,1) both;
  }
  body[data-ef-surface-open] .ef-landscape { animation-play-state:paused!important; }
  body[data-ef-enabled="1"]:not([data-ef-motion=reduced]) [data-chat-call-id] :is([data-tool],[data-program-call]) { transition:border-color 170ms; }
}
`;
}

// Optional compatibility layer: restore the host's own corner radii on regular
// DSH controls without touching the Endfield palette, type, motion or Watch UI.
export function buildNativeRadiusStyles() {
  const b = 'body[data-ef-enabled="1"][data-ef-native-radius="1"]';
  return `
${b} .wtg9ga_root:not(.wtg9ga_collapsed) .wtg9ga_newSession {
  border-radius: var(--dsw-radius-md) !important;
  clip-path: none !important;
}
${b} :is(.wtg9ga_panelRow,.wnFoaW_sessionRow,.wnFoaW_projectRow) {
  border-radius: var(--dsw-radius-md) !important;
}
${b} :is(.LOmM4q_bubble,.LOmM4q_userRow ._0b_jRq_bubble,.LOmM4q_userRow [data-message-bubble],[data-message-bubble]) {
  border-radius: var(--dsw-radius-xl) !important;
}
${b} .LOmM4q_fileCard {
  border-radius: var(--dsw-radius-lg) !important;
}
${b} pre {
  border-radius: 0 !important;
  border: 0 !important;
}
${b} .AhNOcG_block {
  border-radius: var(--dsl-code-block-border-radius, var(--dsw-radius-lg)) !important;
}
${b} .AhNOcG_card {
  border-radius: 0 !important;
  border: 0 !important;
}
${b} :is([data-code-block-banner],.AhNOcG_banner) {
  border-radius: var(--dsl-code-block-border-radius, var(--dsw-radius-lg))
    var(--dsl-code-block-border-radius, var(--dsw-radius-lg)) 0 0 !important;
}
${b} .n-Yh7q_gallery { background-color: transparent !important; }
${b} .n-Yh7q_frame { border-radius: var(--dsw-radius-xl) !important; }
${b} .n-Yh7q_frame[data-variant=tile] { border-radius: var(--dsw-radius-lg) !important; }
${b} :is(.GRgSLq_add) { border-radius: 999px !important; }
${b} .GRgSLq_select { border-radius: var(--dsw-radius-sm) !important; }
${b} .GRgSLq_card { border-radius: var(--dsw-radius-panel) !important; }
${b} .GRgSLq_primary:not(:disabled) { border-radius: 999px !important; }
${b} :is(.EEnIVa_card,.jrmgQW_modelRow,.m2i3Fa_card,.V7pFBG_approval,.Zf6DNq_card) {
  border-radius: var(--dsw-radius-lg) !important;
}
${b} :is(.m2i3Fa_search,.AnXs9G_options input[type=search]) {
  border-radius: var(--dsw-radius-md) !important;
}
${b} .AnXs9G_options :is(input:not([type]),input[type=text],input[type=number],select,textarea) {
  border-radius: var(--dsw-radius-md) !important;
}
${b} :is([role="menu"],[role="listbox"]) { border-radius: var(--dsw-radius-lg) !important; }
${b} :is([role="menuitem"],[role="option"]) { border-radius: var(--dsw-radius-md) !important; }
${b} :is(.eHXGia_bubble,[role=tooltip]) { border-radius: var(--dsw-radius-sm) !important; }
${b} .YND1Ca_dialog { border-radius: var(--dsw-radius-panel) !important; }
${b} :is(.KGxpjW_card,._4xPJAW_surface) { border-radius: var(--dsw-radius-lg) !important; }
${b} ._4xPJAW_compact { border-radius: var(--dsw-radius-md) !important; }
${b} .DONvYq_field { border-radius: 0 !important; }
${b} :is(.dqzJAG_wrap,.O0EOaW_button,.VgtyVW_control) { border-radius: var(--dsw-radius-md) !important; }
${b} .PoE2lq_switch { border-radius: 999px !important; }
${b} .PoE2lq_thumb { border-radius: 50% !important; }
${b} :is(.VgtyVW_indicator,.VgtyVW_tab) { border-radius: var(--dsw-radius-sm) !important; }
${b} .PbX5Va_key { border-radius: 4px !important; }
${b} .i9XceG_item { border-radius: var(--dsw-radius-md) !important; }
${b} .YktDMq_block { border-radius: var(--dsl-terminal-radius, var(--dsw-radius-lg)) !important; }
${b} .IeL-4W_toast { border-radius: var(--dsw-radius-lg) !important; }
${b} .Iwzhua_themeCube { border-radius: var(--dsw-radius-md) !important; }
`;
}
