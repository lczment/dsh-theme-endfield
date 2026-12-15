// The host owns the workspace picker, input bar and focus. The artwork is a
// sibling behind the native scroll area, scoped to this conversation pane.
const EF_SCENES = [
  { id: "dijiang", title: "帝江号", label: "DIJIANG", image: "/endfield-theme/assets/img/bg_loading_dijiang_1.png" },
  { id: "valley", title: "四号谷地", label: "VALLEY IV", image: "/endfield-theme/assets/img/bg_loading_map01_lv001_1.png" },
  { id: "wuling", title: "武陵", label: "WULING", image: "/endfield-theme/assets/img/bg_loading_map02_lv005_1.png" },
];

export function makeLanding(React, ReactDOM, controller) {
  const h = React.createElement;
  const useLayout = React.useLayoutEffect || React.useEffect;
  return function Landing() {
    const [cfg, setCfg] = React.useState(() => controller.getConfig());
    const [pane, setPane] = React.useState(null);
    const [sceneId, select] = React.useState(() => {
      try { return localStorage.getItem("ef-landing-scene"); } catch { return null; }
    });
    const [scheme, setScheme] = React.useState(() => document.body.getAttribute("data-ef-scheme"));
    const anchor = React.useRef(null);
    const scenery = React.useRef(null);
    const imgRef = React.useRef(null);
    const pending = React.useRef(null);
    const live = cfg.enabled && cfg.heroStage && !!ReactDOM?.createPortal;
    const scenes = React.useMemo(() => (
      cfg.customLandingBg
        ? [{ id: "custom", title: "自定义场景", label: "CUSTOM", image: cfg.customLandingBg }, ...EF_SCENES]
        : EF_SCENES
    ), [cfg.customLandingBg]);
    const prevCustomBgRef = React.useRef(cfg.customLandingBg);
    React.useEffect(() => {
      if (cfg.customLandingBg && cfg.customLandingBg !== prevCustomBgRef.current) {
        select("custom");
        try { localStorage.setItem("ef-landing-scene", "custom"); } catch {}
      }
      prevCustomBgRef.current = cfg.customLandingBg;
    }, [cfg.customLandingBg]);
    const foundIdx = sceneId ? scenes.findIndex((s) => s.id === sceneId) : -1;
    const index = foundIdx >= 0 ? foundIdx : (cfg.customLandingBg ? 0 : (scheme === "light" ? 1 : 0));
    const scene = scenes[index];
    const nextScene = scenes[(index + 1) % scenes.length];
    const [prevImage, setPrevImage] = React.useState("");
    const fadeTimerRef = React.useRef(null);
    React.useEffect(() => controller.subscribe(setCfg), []);
    useLayout(() => {
      if (!live) { setPane(null); return; }
      setPane(anchor.current?.closest("[data-conversation-content],.an3WzG_body") || null);
      const sync = () => setScheme(document.body.getAttribute("data-ef-scheme"));
      sync();
      const observer = new MutationObserver(sync);
      observer.observe(document.body, { attributes: true, attributeFilter: ["data-ef-scheme"] });
      return () => observer.disconnect();
    }, [live]);
    React.useEffect(() => {
      if (!live || !pane || cfg.motion === "reduced" || !anchor.current) return;
      const stop = controller.anim.playClip(anchor.current, "prtsdocument_in", { baseline: "end" });
      return stop;
    }, [pane, live, cfg.motion]);

    React.useEffect(() => {
      if (!live || !pane || cfg.motion === "reduced" || !scenery.current) return;
      return controller.anim.playClip(scenery.current, "prts_in", { baseline: "end" });
    }, [live, pane, cfg.motion]);
    useLayout(() => {
      if (!live || !pane || cfg.motion === "reduced" || !imgRef.current?.animate) return;
      const anim = imgRef.current.animate(
        [{ opacity: 0, transform: "scale(1.035) translateZ(0)" }, { opacity: 1, transform: "scale(1) translateZ(0)" }],
        { duration: 580, easing: "cubic-bezier(0.16, 0.88, 0.24, 1)", fill: "both" },
      );
      return () => anim.cancel();
    }, [scene.image, live, pane, cfg.motion]);
    React.useEffect(() => () => {
      pending.current = null;
      if (fadeTimerRef.current !== null) window.clearTimeout(fadeTimerRef.current);
    }, [live, index]);

    // Keep the visible plate until the *requested* replacement has decoded.
    // A rapid double-click cannot enqueue a second multi-megabyte decode.
    const switchScene = async () => {
      if (pending.current) return;
      const img = new Image();
      pending.current = img;
      img.decoding = "async";
      img.src = nextScene.image;
      try { await img.decode(); } catch {
        if (pending.current === img) pending.current = null;
        return;
      }
      if (pending.current !== img) return;
      pending.current = null;
      if (fadeTimerRef.current !== null) window.clearTimeout(fadeTimerRef.current);
      setPrevImage(scene.image);
      select(nextScene.id);
      try { localStorage.setItem("ef-landing-scene", nextScene.id); } catch {}
      fadeTimerRef.current = window.setTimeout(() => {
        fadeTimerRef.current = null;
        setPrevImage("");
      }, 600);
    };

    if (!live) return null;
    return h(React.Fragment, null,
      pane && ReactDOM.createPortal(
        h("div", { className: "ef-scenery", ref: scenery, "data-scene": scene.id, "aria-hidden": true },
          prevImage && h("img", { className: "ef-landscape ef-landscape-prev", alt: "", src: prevImage, decoding: "async" }),
          h("img", { key: scene.image, ref: imgRef, className: "ef-landscape", alt: "", src: scene.image,
            decoding: "async", onLoad: (e) => e.currentTarget.setAttribute("data-ready", "1") }),
          h("img", { className: "ef-title-art", "data-ef-node": "Main/PRTSBase/Top", alt: "", src: "/endfield-theme/assets/img/login_logo01.png" })
        ), pane),
      h("span", { className: "ef-hero-emblem", ref: anchor },
        h("button", { type: "button", className: "ef-place", "data-ef-node": "Main/GameObject/Left",
          onClick: switchScene, title: "切换场景 · " + nextScene.title,
          "aria-label": "当前场景 " + scene.title + "，切换到" + nextScene.title },
          h("img", { src: "/endfield-theme/assets/img/login_cross_deco.png", alt: "" }),
          h("span", { className: "ef-place-copy" },
            h("span", { className: "ef-place-en" }, "TALOS-II　/　" + scene.label),
            h("strong", null, scene.title)),
          h("span", { className: "ef-page-no", "aria-hidden": true }, "0" + (index + 1), h("span", null, " / 0" + scenes.length))),
        h("button", { type: "button", "data-ef-node": "Main/GameObject/Right", className: "ef-enter-watch",
          "data-ef-watch": "", onClick: () => controller.toggleWatchHub(true), title: "打开 Watch 菜单 · Alt + W" },
          h("img", { src: "/endfield-theme/assets/watch_sprites/icon_explore.png", alt: "" }),
          "终端菜单", h("kbd", null, "Alt + W"))));
  };
}

