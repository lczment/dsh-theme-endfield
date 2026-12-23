import { useOperatorProfile } from "./radial-settings.js";
import { WATCH_ACTIONS, watchCardArt } from "./terminal.js";
// Native settings.section and sidebar.footer.action. All controls remain usable with the skin disabled.
export const LOCALES = {
  zh: {
    conversationLoading: "正在载入对话",
    landingOverlay:"自定义前景", landingOverlayDesc:"叠放在自定义欢迎背景上，建议透明 PNG。",
    landingMusic:"自定义场景音乐", landingMusicDesc:"仅在自定义欢迎页播放，跟随界面音效开关与音量。MP3，最大 12 MB。",
    invalidMusic:"无法播放此 MP3，已保留原音乐", chooseMusic:"选择音乐", sceneMotion:"场景动态效果",
    settingsPlate:"设置背景", settingsPlateIndustrial:"工业", settingsPlateScene:"场景", settingsPlatePlain:"纯净",
    operatorName:"管理员名称", operatorNameDesc:"留空跟随账号昵称", cardArt:"名片背景", cardArtStandard:"默认", cardArtRidge:"样式 02", cardArtRelay:"样式 03",
    hotkeys:"WATCH 快捷入口", hotkey:"按键", operator:"管理员",
    navTitle: "终末地主题", quickLabel: "终末地", quickOn: "关闭终末地主题", quickOff: "开启终末地主题",
    appearance: "界面", interaction: "交互与动效", sound: "声音",
    enabled: "启用终末地主题", enabledDesc: "关闭后恢复原生界面，保留当前偏好。",
    unavailable: "资源服务暂时不可用。请检查主题插件是否已加载。",
    preset: "界面配色", presetFollow: "跟随 DSH", presetDark: "深色", presetLight: "浅色",
    chamfer: "边角样式", chamferFull: "切角", chamferSubtle: "小切角", chamferOff: "直角",
    nativeRadius: "恢复原生圆角", nativeRadiusDesc: "仅常规 DSH 控件使用宿主默认圆角，保留终末地配色、字体与动效。",
    fonts: "界面字体", fontsFull: "终末地", fontsSystem: "系统默认",
    radialSettings: "使用 Watch 设置首页", radialSettingsDesc: "打开设置时先进入 Watch，选择分区后调整选项。",
    heroStage: "新会话欢迎页", hudChrome: "状态栏", gridCanvas: "PRTS 背景点阵", gridOpacity: "点阵不透明度",
    motion: "动态效果", motionExtreme: "完整", motionStandard: "标准", motionReduced: "精简",
    clickRipple: "点击特效", bootIntro: "启动动画", replayBoot: "重播动画",
    sfxEnabled: "界面音效", sfxVolume: "音效音量", testSfx: "试听",
    mediaGroup: "自定义图片与背景",
    customWatchBg: "Watch 菜单背景", customWatchBgDesc: "替换 Watch 终端界面的全屏背景图（PNG / JPG / WebP）。",
    customLandingBg: "新会话欢迎背景", customLandingBgDesc: "添加自定义场景图到新会话欢迎页背景。",
    customLandingTitle: "自定义场景名称", customLandingTitleDesc: "显示在自定义欢迎背景左下角主标题，留空恢复默认。",
    customLandingLabel: "自定义场景副标", customLandingLabelDesc: "显示在主标题上方（输入含 / 的文本可替换整行 TALOS-II / ...）。",
    assistantName: "助手名称", assistantNameDesc: "显示在每条回复上方，留空恢复 PRTS。", resetAssistant: "恢复默认",
    customAssistantAvatar: "助手头像", customAssistantAvatarDesc: "仅用于聊天回复，建议使用方形图片。",
    customAvatar: "聊天与 WATCH 头像", customAvatarDesc: "留空则自动同步当前账号头像与昵称。",
    chooseImage: "选择图片", clearImage: "恢复默认", uploading: "上传中…", uploadFailed: "上传失败",
    on: "开", off: "关", reset: "恢复默认设置",
  },
  en: {
    conversationLoading: "Loading conversation",
    landingOverlay:"Custom foreground", landingOverlayDesc:"Overlays your custom scene. Use a transparent PNG.",
    landingMusic:"Custom soundtrack", landingMusicDesc:"Plays on the custom welcome scene with UI audio enabled. MP3 up to 12 MB.",
    invalidMusic:"Could not play this MP3. Previous track kept.", chooseMusic:"Choose MP3", sceneMotion:"Scene motion",
    settingsPlate:"Settings backdrop", settingsPlateIndustrial:"Industrial", settingsPlateScene:"Scene", settingsPlatePlain:"Plain",
    operatorName:"Operator name", operatorNameDesc:"Leave blank to use your account name", cardArt:"ID background", cardArtStandard:"Default", cardArtRidge:"Style 02", cardArtRelay:"Style 03",
    hotkeys:"WATCH shortcuts", hotkey:"Key", operator:"Operator",
    navTitle: "Endfield Theme", quickLabel: "Endfield", quickOn: "Disable Endfield theme", quickOff: "Enable Endfield theme",
    appearance: "Appearance", interaction: "Interaction and motion", sound: "Audio",
    enabled: "Enable Endfield theme", enabledDesc: "Switch back to the original interface without losing your preferences.",
    unavailable: "Theme resources are unavailable. Check that the plugin is loaded.",
    preset: "Color scheme", presetFollow: "Follow DSH", presetDark: "Dark", presetLight: "Light",
    chamfer: "Corners", chamferFull: "Cut", chamferSubtle: "Subtle", chamferOff: "Square",
    nativeRadius: "Native control radii", nativeRadiusDesc: "Restore host corner radii on regular DSH controls while keeping the Endfield palette, fonts and motion.",
    fonts: "Typeface", fontsFull: "Endfield", fontsSystem: "System",
    radialSettings: "Use Watch as settings home", radialSettingsDesc: "Open Watch first when opening Settings, then pick a section.",
    heroStage: "Welcome screen", hudChrome: "Status bar", gridCanvas: "PRTS dot pattern", gridOpacity: "Pattern opacity",
    motion: "Motion", motionExtreme: "Full", motionStandard: "Standard", motionReduced: "Reduced",
    clickRipple: "Click effects", bootIntro: "Startup animation", replayBoot: "Replay",
    sfxEnabled: "Interface sounds", sfxVolume: "Volume", testSfx: "Preview",
    mediaGroup: "Custom media & backgrounds",
    customWatchBg: "Watch background", customWatchBgDesc: "Replace the Watch overlay backdrop image (PNG / JPG / WebP).",
    customLandingBg: "Welcome background", customLandingBgDesc: "Add a custom scene image to the new-session welcome stage.",
    customLandingTitle: "Custom scene title", customLandingTitleDesc: "Main title shown on your custom welcome scene. Clear to reset.",
    customLandingLabel: "Custom scene subtitle", customLandingLabelDesc: "Tag above the title (include '/' to replace the full TALOS-II / ... line).",
    assistantName: "Assistant name", assistantNameDesc: "Shown above replies. Clear to restore PRTS.", resetAssistant: "Reset",
    customAssistantAvatar: "Assistant avatar", customAssistantAvatarDesc: "Used only for replies. A square image works best.",
    customAvatar: "Chat and WATCH avatar", customAvatarDesc: "Leave empty to sync your DSH account avatar automatically.",
    chooseImage: "Choose image", clearImage: "Reset", uploading: "Uploading…", uploadFailed: "Upload failed",
    on: "On", off: "Off", reset: "Restore defaults",
  },
};

export function makeSettingsPanel(React, controller, t) {
  const h = React.createElement;
  const save = (field, value) => {
    if (controller.getConfig()[field] !== value) controller.updateConfig({ [field]: value });
  };

  // Keep pointer-rate updates local. Commit once on release, or after a very short idle
  // interval when a keyboard / accessibility input doesn't emit a pointer event.
  function Level({ field, value, disabled }) {
    const [draft, setDraft] = React.useState(null);
    const pending = React.useRef(null);
    const timer = React.useRef(null);
    const commit = () => {
      clearTimeout(timer.current);
      const next = pending.current;
      if (next === null) return;
      pending.current = null;
      setDraft(null);
      save(field, next);
    };
    React.useEffect(() => () => clearTimeout(timer.current), []);
    const level = draft ?? value;
    const pct = Math.round(level * 100) + "%";
    return h("div", { className: "ef-pref-level" },
      h("input", {
        type: "range", min: 0, max: 1, step: 0.05, value: level, disabled,
        "aria-label": t(field), "aria-valuetext": pct,
        onChange: (e) => {
          const v = Number(e.target.value);
          pending.current = v;
          setDraft(v);
          clearTimeout(timer.current);
          timer.current = setTimeout(commit, 160);
        },
        onBlur: commit, onKeyUp: commit, onPointerUp: commit, onPointerCancel: commit,
      }),
      h("output", null, pct),
    );
  }

  // Retain the last painted preview until the newly requested file is ready.
  // Image nodes are keyed by URL so rapid replacements discard stale loads.
  function MediaPreview({ src, fallback, avatar }) {
    const [shown, setShown] = React.useState(fallback);
    const slotRef = React.useRef(null);
    const [onscreen, setOnscreen] = React.useState(typeof IntersectionObserver !== "function");
    React.useEffect(() => {
      if (onscreen || !slotRef.current) return;
      const io = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        io.disconnect();
        setOnscreen(true);
      }, { rootMargin: "96px" });
      io.observe(slotRef.current);
      return () => io.disconnect();
    }, [onscreen]);
    const [failed, setFailed] = React.useState(null);
    const next = failed === src ? fallback : src;
    const reveal = event => {
      const img = event.currentTarget;
      const ready = () => {
        if (!img.isConnected) return;
        if (!img.animate || controller.getConfig().motion === "reduced") {
          setShown(next);
          return;
        }
        const fade = img.animate([{ opacity: 0 }, { opacity: 1 }],
          { duration: 200, easing: "ease-out", fill: "both" });
        fade.onfinish = () => {
          if (img.isConnected) setShown(next);
          img.style.opacity = "1";
          fade.cancel();
        };
      };
      if (img.decode) img.decode().then(ready, ready);
      else ready();
    };
    return h("span", { ref:slotRef, className: "ef-pref-thumb" + (avatar ? " ef-pref-thumb-avatar" : "") },
      onscreen && shown && h("img", { key: shown, src: shown, alt: "", decoding: "async", loading:"lazy", fetchPriority:"low" }),
      onscreen && next !== shown && h("img", { key: next, src: next, alt: "", decoding: "async",
        style: { opacity: 0 }, onLoad: reveal, onError: () => setFailed(src) }));
  }

  function playableMusic(file) {
    return new Promise(resolve => {
      const test = new Audio();
      const url = URL.createObjectURL(file);
      const finish = ok => {
        clearTimeout(timer);
        test.onloadedmetadata = test.onerror = null;
        test.removeAttribute("src");
        test.load();
        URL.revokeObjectURL(url);
        resolve(ok);
      };
      const timer = setTimeout(() => finish(false), 5000);
      test.preload = "metadata";
      test.onloadedmetadata = () => finish(test.duration > 0 && Number.isFinite(test.duration));
      test.onerror = () => finish(false);
      test.src = url;
    });
  }

  function MediaPicker({ slot, field, value, defaultPreview, isAvatar }) {
    const inputRef = React.useRef(null);
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState("");

    const onFile = async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      if (file.size > 12 * 1024 * 1024) {
        setErr("文件超过 12 MB");
        return;
      }
      setBusy(true);
      setErr("");
      if (music && !(await playableMusic(file).catch(() => false))) {
        setBusy(false);
        setErr(t("invalidMusic"));
        return;
      }
      const res = await controller.uploadMedia(slot, file);
      setBusy(false);
      if (!res?.ok) setErr(res?.error || t("uploadFailed"));
    };

    const music = slot === "music";
    const previewSrc = value || defaultPreview;
    return h("div", { className: "ef-pref-row", key: field },
      h("div", { className: "ef-pref-copy" },
        h("span", null, t(field)),
        h("small", null, err ? `${t("uploadFailed")}: ${err}` : t(field + "Desc"))),
      h("div", { className: "ef-pref-controls" },
        music ? (value && h("span",null,"MP3 ✓")) : previewSrc && h(MediaPreview, { src: previewSrc, fallback: defaultPreview, avatar: isAvatar }),
        h("input", {
          ref: inputRef,
          type: "file",
          accept: music ? "audio/mpeg,.mp3" : "image/png,image/jpeg,image/webp,image/gif",
          style: { display: "none" },
          onChange: onFile,
        }),
        h("button", {
          type: "button",
          className: "ef-pref-action",
          disabled: busy,
          onClick: () => inputRef.current?.click(),
        }, busy ? t("uploading") : t(music ? "chooseMusic" : "chooseImage")),
        h("button", {
          type: "button",
          className: "ef-pref-action",
          disabled: busy || !value,
          onClick: () => controller.clearMedia(slot),
        }, t("clearImage"))));
  }

  function TextField({ field, value, fallback, maxLength = 24 }) {
    const [draft, setDraft] = React.useState(null);
    return h(React.Fragment, null,
      h("input", {
        type: "text", maxLength, placeholder: fallback, value: draft ?? value,
        className: "ef-pref-action", style: { width: "min(15em, 36vw)", cursor: "text", textTransform: "none" },
        "aria-label": t(field),
        onChange: e => setDraft(e.target.value),
        onBlur: e => { save(field, e.target.value.trim() || fallback); setDraft(null); },
        onKeyDown: e => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.blur(); }
        },
      }),
      h("button", { type: "button", className: "ef-pref-action", onClick: () => { setDraft(null); save(field, fallback); } }, t("resetAssistant")));
  }

  function SettingsPanel() {
    const profile = useOperatorProfile(React);
    const [cfg, setCfg] = React.useState(() => controller.getConfig());
    const [unavailable, setUnavailable] = React.useState(false);
    React.useEffect(() => controller.subscribe(setCfg), []);
    React.useEffect(() => {
      if (typeof fetch !== "function") return;
      const abort = new AbortController();
      fetch("/endfield-theme/health", { cache: "no-store", signal: abort.signal })
        .then((r) => r.ok ? r.json() : null)
        .then((d) => { if (!abort.signal.aborted) setUnavailable(!d?.ok); })
        .catch(() => { if (!abort.signal.aborted) setUnavailable(true); });
      return () => abort.abort();
    }, []);

    const row = (field, control, description, extra) =>
      h("div", { className: "ef-pref-row", key: field },
        h("div", { className: "ef-pref-copy" },
          h("span", null, t(field)),
          description && h("small", null, t(description))),
        h("div", { className: "ef-pref-controls" }, extra, control));
    const group = (name, ...rows) =>
      h("section", { className: "ef-pref-group", "data-pref-group":name, "aria-label": t(name) },
        h("h3", null, t(name)), ...rows);
    const action = (name, onClick, disabled = false) =>
      h("button", { type: "button", className: "ef-pref-action", onClick, disabled }, t(name));
    const toggle = (field, description, extra) =>
      row(field, h("div", { className: "ef-pref-switch", role: "group", "aria-label": t(field),
        style: { "--ef-pick": cfg[field] ? 1 : 0, "--ef-n": 2 } },
        ...[false, true].map((state) => h("button", {
          type: "button", key: String(state), "aria-pressed": Boolean(cfg[field]) === state,
          onClick: () => save(field, state),
        }, t(state ? "on" : "off")))), description, extra);
    const choices = (field, options) =>
      row(field, h("div", { className: "ef-pref-options", role: "group", "aria-label": t(field),
        style: { "--ef-pick": Math.max(0, options.indexOf(cfg[field])), "--ef-n": options.length } },
        ...options.map((option) => h("button", {
          type: "button", key: option, "aria-pressed": cfg[field] === option,
          onClick: () => save(field, option),
        }, t(field + option[0].toUpperCase() + option.slice(1))))));
    const slider = (field, enabled) =>
      row(field, h(Level, { field, value: cfg[field], disabled: !enabled }));

    return h("div", { className: "ef-preferences" },
      unavailable && h("div", { className: "ef-pref-warning", role: "status" }, t("unavailable")),
      group("appearance",
        toggle("enabled", "enabledDesc"),
        choices("preset", ["follow", "dark", "light"]),
        choices("settingsPlate", ["industrial","scene","plain"]),
        choices("fonts", ["full", "system"]),
        choices("chamfer", ["full", "subtle", "off"]),
        toggle("nativeRadius", "nativeRadiusDesc"),
        toggle("radialSettings", "radialSettingsDesc"),
        toggle("heroStage"),
        toggle("hudChrome")),
      group("interaction",
        choices("motion", ["extreme", "standard", "reduced"]),
        toggle("bootIntro", null, action("replayBoot", () => controller.replayBoot(), !cfg.enabled || cfg.motion === "reduced")),
        toggle("clickRipple"),
        toggle("gridCanvas"),
        slider("gridOpacity", cfg.gridCanvas)),
      group("sound",
        toggle("sfxEnabled", null, action("testSfx", () => controller.audio.play("complete"), !cfg.enabled || !cfg.sfxEnabled)),
        slider("sfxVolume", cfg.sfxEnabled)),
      group("hotkeys", ...cfg.watchKeys.map((key, index) =>
        h("div", { className: "ef-pref-row", key: index },
          h("label", { htmlFor: "ef-key-" + index }, t("hotkey") + " 0" + (index+1)),
          h("select", { id:"ef-key-" + index, value:key, onChange:e => {
            const keys = [...cfg.watchKeys];
            const other = keys.indexOf(e.target.value);
            if (other >= 0) keys[other] = keys[index];
            keys[index] = e.target.value;
            save("watchKeys", keys);
          } }, ...Object.entries(WATCH_ACTIONS).map(([id, names]) =>
              h("option", {value:id, key:id}, names[t("operator") === "Operator" ? 1 : 0])))))),
      group("mediaGroup",
        row("operatorName", h(TextField, {field:"operatorName", value:cfg.operatorName, fallback:""}), "operatorNameDesc"),
        choices("cardArt", ["standard","ridge","relay"]),
        h("div", {className:"ef-id-preview", key:cfg.cardArt, style:{ backgroundImage: "linear-gradient(90deg,#111e,#1114),url(" + watchCardArt(cfg.cardArt) + ")" }},
          h("img",{ src:cfg.customAvatar || profile.avatarUrl || "/endfield-theme/assets/img/avatar_operator.png", alt:"" }),
          h("div",null,h("small", null, "ENDFIELD INDUSTRIES"),h("strong", null,cfg.operatorName || profile.name || t("operator"))),
          h("span",null, "ID")) ,
        row("assistantName", h(TextField, { field: "assistantName", value: cfg.assistantName, fallback: "PRTS" }), "assistantNameDesc"),
        h(MediaPicker, {
          slot: "assistantAvatar", field: "customAssistantAvatar", value: cfg.customAssistantAvatar,
          defaultPreview: "/endfield-theme/assets/img/avatar_prts.png", isAvatar: true,
        }),
        h(MediaPicker, {
          slot: "watchBg", field: "customWatchBg", value: cfg.customWatchBg,
          defaultPreview: "/endfield-theme/assets/img/bg_loading_dijiang_1.png",
        }),
        h(MediaPicker, {
          slot: "landingBg", field: "customLandingBg", value: cfg.customLandingBg,
          defaultPreview: "/endfield-theme/assets/img/bg_loading_map01_lv001_1.png",
        }),
        h(MediaPicker, {slot:"overlay", field:"landingOverlay", value:cfg.landingOverlay}),
        h(MediaPicker, {slot:"music", field:"landingMusic", value:cfg.landingMusic}),
        toggle("sceneMotion"),
        row("customLandingTitle", h(TextField, { field: "customLandingTitle", value: cfg.customLandingTitle, fallback: "自定义场景" }), "customLandingTitleDesc"),
        row("customLandingLabel", h(TextField, { field: "customLandingLabel", value: cfg.customLandingLabel, fallback: "CUSTOM", maxLength: 28 }), "customLandingLabelDesc"),
        h(MediaPicker, {
          slot: "avatar", field: "customAvatar", value: cfg.customAvatar,
          defaultPreview: profile.avatarUrl || "/endfield-theme/assets/img/avatar_operator.png",
          isAvatar: true,
        })),
      h("div", { className: "ef-pref-footer" }, action("reset", () => controller.resetConfig())));
  }

  SettingsPanel.displayName = "EndfieldSettingsPanel";
  return SettingsPanel;
}

export function makeQuickToggle(React, controller, t) {
  const h = React.createElement;

  function QuickToggle({ wide }) {
    const [enabled, setEnabled] = React.useState(() => controller.getConfig().enabled);
    React.useEffect(() => controller.subscribe((cfg) => setEnabled(cfg.enabled)), []);
    const title = t(enabled ? "quickOn" : "quickOff");
    return h("button", {
      type: "button", className: "ef-quick-toggle", "data-active": enabled ? "1" : "0",
      "data-wide": wide ? "1" : "0",
      title, "aria-label": title, "aria-pressed": enabled,
      onClick: () => controller.updateConfig({ enabled: !enabled }),
    }, h("span", { className: "ef-quick-dot" }), wide && h("span", null, t("quickLabel")));
  }

  QuickToggle.displayName = "EndfieldQuickToggle";
  return QuickToggle;
}
