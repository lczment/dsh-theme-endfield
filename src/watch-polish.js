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
  object-fit: cover;
  object-position: center;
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
  transition: none;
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
.ef-ugui-tile-label .ef-ugui-text { letter-spacing: -.02em; }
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
.ef-ugui-center-map {
  width: 732px;
  height: 732px;
  background: radial-gradient(circle, rgba(12,17,21,.77) 0%, rgba(12,17,21,.61) 38%, rgba(12,17,21,.15) 67%);
}
.ef-ugui-map-bg {
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: .17;
  filter: none;
}
.ef-ugui-map-ring {
  opacity: .34;
  inset: 64px;
  width: calc(100% - 128px);
  height: calc(100% - 128px);
}
.ef-ugui-map-center {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translateX(-50%);
  margin: 0;
  width: 410px;
  text-shadow: 0 2px 8px #000;
}
.ef-ugui-map-badge {
  display: block;
  font-size: 21px;
  letter-spacing: .1em;
  color: #f6df27;
  line-height: 26px;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  font-weight: 700;
}
.ef-ugui-map-title {
  margin: 67px auto 8px;
  max-width: 380px;
  font-size: 28px;
  line-height: 1.25;
  letter-spacing: .03em;
}
.ef-ugui-banner-clock {
  font-variant-numeric: tabular-nums;
  font-size: 17px;
  color: rgba(247,247,245,.86);
  letter-spacing: .14em;
}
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
.ef-ugui-op-portrait { width: 100%; height: 100%; object-fit: cover; }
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
.ef-ugui-banner-art { border-radius: 5px; opacity: 0.34; }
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
  background-image: url('/endfield-theme/assets/watch_sprites/ui_main_menu_prgs_nml_29329.png');
  background-blend-mode: luminosity;
  background-position: center bottom;
  background-size: 100% 3px;
  background-repeat: no-repeat;
}
.ef-ugui-btab:is(:hover,:focus-visible) { color: white; }
.ef-ugui-next { flex: 0 0 74px; }
@media (max-width: 1040px), (max-height: 660px) {
  .ef-ugui-op-uid { display: none; }
  .ef-ugui-op-name { font-size: 30px; }
  .ef-ugui-op-status, .ef-ugui-banner-clock { font-size: 21px; }
  .ef-ugui-btab, .ef-ugui-btab.active { font-size: 22px; }
  .ef-ugui-map-title { font-size: 33px; }
  .ef-ugui-map-badge { font-size: 23px; }
}
`;
}
