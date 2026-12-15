// Priority-shadowed sidebar.brand.mark & sidebar.brand.name (-10 over official 0)
// Replaces the DeepSeek whale/wordmark with authentic Endfield Industries branding.

export function makeBrandMark(React, controller) {
  const h = React.createElement;

  function EndfieldBrandMark({ size = 24 }) {
    const [cfg, setCfg] = React.useState(() => controller.getConfig());
    React.useEffect(() => controller.subscribe(setCfg), []);

    if (!cfg.enabled) {
      return h(
        "span",
        {
          style: {
            width: `${size}px`,
            height: `${size}px`,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "6px",
            background: "var(--dsw-alias-state-business-primary, #4D6BFE)",
            color: "#FFFFFF",
            fontWeight: 700,
            fontSize: `${Math.max(10, Math.round(size * 0.46))}px`,
          },
        },
        "DS",
      );
    }

    return h(
      "span",
      { className: "ef-brand-mark", style: { width: `${size}px`, height: `${size}px` } },
      h("img", {
        src: "/endfield-theme/assets/img/login_endfield_logo.png",
        alt: "ENDFIELD",
        className: "ef-brand-mark-img",
      }),
    );
  }

  EndfieldBrandMark.displayName = "EndfieldBrandMark";
  return EndfieldBrandMark;
}

export function makeBrandName(React, controller) {
  const h = React.createElement;

  function EndfieldBrandName() {
    const [cfg, setCfg] = React.useState(() => controller.getConfig());
    React.useEffect(() => controller.subscribe(setCfg), []);

    if (!cfg.enabled) {
      return h("span", { style: { fontWeight: 600, fontSize: "15px" } }, "DeepSeek");
    }

    return h(
      "span",
      { className: "ef-brand-name-wrap" },
      h("img", { className: "ef-brand-word", alt: "终末地工业", src: "/endfield-theme/assets/watch_sprites/ui_main_menu_logo_icon.png" }),
    );
  }

  EndfieldBrandName.displayName = "EndfieldBrandName";
  return EndfieldBrandName;
}
