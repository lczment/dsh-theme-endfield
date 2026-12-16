// Zero-Lag Unity UGUI -> DOM 1:1 Renderer
// Direct GPU-composited official sprites (zero CPU canvas readback),
// automatic pruning of RedDot/ForbidIcon/LockIcon/KeyHint/shader-quad noise,
// exact Unity RectTransform coordinate math, 9-slice, LayoutGroups, and data-ef-node targeting.

export function computeUnityRect(rect, parentW, parentH, opts = {}) {
  if (!rect) {
    return {
      left: 0,
      top: 0,
      width: parentW,
      height: parentH,
      transformOrigin: "50% 50%",
      transform: "",
      scaleX: 1,
      scaleY: 1,
      rotZ: 0,
    };
  }
  const ancMin = opts.isWorldChild ? [0.5, 0.5] : (rect.anchorMin || [0.5, 0.5]);
  const ancMax = opts.isWorldChild ? [0.5, 0.5] : (rect.anchorMax || [0.5, 0.5]);
  const pos = rect.anchoredPos || [0, 0];
  const sd = rect.sizeDelta || [0, 0];
  const piv = rect.pivot || [0.5, 0.5];
  let sc = rect.scale || [1, 1];
  if (Math.abs(sc[0]) < 0.001 && Math.abs(sc[1]) < 0.001) {
    sc = [1, 1];
  }
  const rotZ = rect.rotZ || 0;

  const xMin = ancMin[0] * parentW + pos[0] - piv[0] * sd[0];
  const xMax = ancMax[0] * parentW + pos[0] + (1 - piv[0]) * sd[0];
  const width = Math.max(0, xMax - xMin);

  const yMinBottom = ancMin[1] * parentH + pos[1] - piv[1] * sd[1];
  const yMaxBottom = ancMax[1] * parentH + pos[1] + (1 - piv[1]) * sd[1];
  const height = Math.max(0, yMaxBottom - yMinBottom);

  const left = xMin;
  const top = parentH - yMaxBottom;

  const originX = (piv[0] * 100).toFixed(2);
  const originY = ((1 - piv[1]) * 100).toFixed(2);

  const tParts = [];
  if (Math.abs(sc[0] - 1) > 0.001 || Math.abs(sc[1] - 1) > 0.001) {
    tParts.push(`scale(${sc[0]}, ${sc[1]})`);
  }
  if (Math.abs(rotZ) > 0.01) {
    tParts.push(`rotate(${-rotZ}deg)`);
  }

  return {
    left,
    top,
    width,
    height,
    transformOrigin: `${originX}% ${originY}%`,
    transform: tParts.join(" "),
    scaleX: sc[0],
    scaleY: sc[1],
    rotZ,
  };
}

function spriteRawUrl(png) {
  return `/endfield-theme/assets/watch_sprites/${encodeURIComponent(png)}`;
}

function rgbaCss(color, extraAlpha = 1) {
  if (!color) return `rgba(255, 255, 255, ${extraAlpha})`;
  const r = Math.round(Math.max(0, Math.min(1, color[0])) * 255);
  const g = Math.round(Math.max(0, Math.min(1, color[1])) * 255);
  const b = Math.round(Math.max(0, Math.min(1, color[2])) * 255);
  const a = Math.max(0, Math.min(1, (color[3] ?? 1) * extraAlpha));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
}

function mapHAlign(hAlign) {
  if (hAlign === 4) return "flex-end";
  if (hAlign === 2) return "center";
  return "flex-start";
}

function mapVAlign(vAlign) {
  if (vAlign === 256) return "flex-start";
  if (vAlign === 1024) return "flex-end";
  return "center";
}


const PRUNE_NODE_RX = /RedDot|ForbidIcon|LockIcon|KeyHint|VirtualReportBtn/i;

// Unity's static geometry is independent of the viewport size and the current
// DSH bindings. Keep one immutable layout per source node and parent rectangle.
const uguiRects = new WeakMap();

function getUguiRect(node, parentW, parentH, isRoot, parentHasRect) {
  const saved = uguiRects.get(node);
  if (saved && saved.w === parentW && saved.h === parentH &&
      saved.root === isRoot && saved.hasParent === parentHasRect) return saved.box;
  const box = isRoot
    ? computeUnityRect(null, parentW, parentH)
    : computeUnityRect(node.rect, parentW, parentH, { isWorldChild: !parentHasRect && !!node.rect });
  uguiRects.set(node, { w: parentW, h: parentH, root: isRoot, hasParent: parentHasRect, box });
  return box;
}

// The original images are often white-on-alpha. Unity multiplies RGB by
// Image.color. Preserve texture detail on grayscale panels, use the sprite's
// alpha for colored glyphs, and leave full-color artwork untouched.
function uguiImage(h, img, binding, box) {
  if (!img || img.enabled === false || binding?.hideSelfImage) return null;
  const sp = binding?.spriteOverride || img.sprite;
  const col = binding?.colorOverride || img.color || [1, 1, 1, 1];
  const alpha = col[3] ?? 1;
  if (alpha <= 0.004 && !binding?.animateAlpha) return null;
  if (!sp) {
    if (binding?.animateAlpha && box.width <= 2) {
      return h("div", { className: "ef-ugui-solid", style: {
        backgroundColor: rgbaCss([col[0], col[1], col[2], 1]), opacity: alpha,
      } });
    }
    if (box.width >= 200 || box.height >= 200) return null;
    return h("div", { className: "ef-ugui-solid", style: { backgroundColor: rgbaCss(col) } });
  }

  const url = binding?.spriteUrl || spriteRawUrl(sp);
  const source = 'url("' + url + '")';
  const border = img.border;
  const style = { opacity: alpha < 0.999 ? alpha : undefined };
  const isGray = col[0] === col[1] && col[1] === col[2];
  const tinted = col[0] < 0.999 || col[1] < 0.999 || col[2] < 0.999;
  const sliced = img.type === 1 && border && border.some((side) => side > 0);
  const keepAspect = binding?.preserveAspect ?? img.preserveAspect;
  // On the factory panels the upper Light layer supplies the printed texture.
  const mask = !binding?.noMaskTint && tinted && !sliced && img.type !== 2 && (!isGray || col[0] <= 0.5);
  if (mask) {
    const size = keepAspect ? "contain" : "100% 100%";
    style.backgroundColor = rgbaCss([col[0], col[1], col[2], 1]);
    const layer = source + " center / " + size + " no-repeat";
    // Factory strips use low-alpha body art intended for a bright backing.
    // Reuse its silhouette to keep the label legible over the orbital image.
    style.mask = binding?.reinforceMask ? [layer, layer, layer].join(", ") : layer;
    style.WebkitMask = style.mask;
  } else if (isGray && tinted) {
    style.filter = "brightness(" + col[0] + ")";
  }
  if (binding?.imgFilter) style.filter = binding.imgFilter;

  if (sliced) {
    const [l, b, r, t] = border;
    style.borderStyle = "solid";
    style.borderColor = "transparent";
    style.borderWidth = [t, r, b, l].map((v) => v + "px").join(" ");
    style.borderImageSource = source;
    style.borderImageSlice = [t, r, b, l].join(" ") + " fill";
    style.borderImageWidth = style.borderWidth;
    return h("div", { className: "ef-ugui-sliced", style });
  }
  if (img.type === 2) {
    style.backgroundImage = source;
    style.backgroundRepeat = "repeat";
    return h("div", { className: "ef-ugui-tiled", style });
  }
  if (img.type === 3 && typeof img.fillAmount === "number" && img.fillAmount < 0.999) {
    const cut = Math.max(0, Math.min(100, (1 - img.fillAmount) * 100)).toFixed(1) + "%";
    if (img.fillMethod === 0) style.clipPath = img.fillOrigin ? "inset(0 0 0 " + cut + ")" : "inset(0 " + cut + " 0 0)";
    if (img.fillMethod === 1) style.clipPath = img.fillOrigin ? "inset(0 0 " + cut + " 0)" : "inset(" + cut + " 0 0 0)";
  }
  if (mask) return h("div", { className: "ef-ugui-img ef-ugui-tinted", style });
  style.objectFit = keepAspect ? "contain" : "fill";
  return h("img", { src: url, alt: "", decoding: "async", draggable: false, className: "ef-ugui-img", style });
}

export function makeUguiRenderer(React) {
  const h = React.createElement;
  const wrapMemo = typeof React.memo === "function" ? React.memo : (c) => c;
  const useViewportLayout = React.useLayoutEffect || React.useEffect;

  function WatchLabel({ value }) {
    const previous = React.useRef(value);
    const old = previous.current;
    useViewportLayout(() => { previous.current = value; }, [value]);
    return h("span", { key:value, className:"ef-watch-label", "data-before":old === value ? undefined : old },
      h("span", null, value));
  }

  // A pure walk produces native elements directly. Hundreds of non-interactive
  // nodes no longer allocate state/effects or re-render on pointer movement.
  function UguiNode({ node, rootName, parentW, parentH, bindings, forceActiveSet, hideSet,
                      audio, inLayoutGroup, isRoot, parentHasRect, interactive, reactKey }) {
    if (!node || PRUNE_NODE_RX.test(node.name || "")) return null;

    const fullPath = node.path || node.name || "";
    const relPath = rootName && fullPath.startsWith(rootName + "/")
      ? fullPath.slice(rootName.length + 1) : fullPath;
    if (hideSet?.has(fullPath) || hideSet?.has(relPath)) return null;
    const hint = node.name === "HoverHint" && interactive;
    if (node.active === false && !hint && !forceActiveSet?.has(fullPath) && !forceActiveSet?.has(relPath)) return null;
    const binding = bindings?.[relPath] || bindings?.[fullPath];
    const clickable = !!binding?.onClick;
    let layoutBox = getUguiRect(node, parentW, parentH, isRoot, parentHasRect);
    if (typeof binding?.rotZOverride === "number") {
      const tParts = [];
      if (Math.abs(layoutBox.scaleX - 1) > 0.001 || Math.abs(layoutBox.scaleY - 1) > 0.001) {
        tParts.push(`scale(${layoutBox.scaleX}, ${layoutBox.scaleY})`);
      }
      if (Math.abs(binding.rotZOverride) > 0.01) {
        tParts.push(`rotate(${-binding.rotZOverride}deg)`);
      }
      layoutBox = { ...layoutBox, rotZ: binding.rotZOverride, transform: tParts.join(" ") };
    }
    const lay = node.layout;
    const row = binding?.layoutOverride === "row";

    const children = [];
    if (node.children?.length) {
      const nextParentHasRect = isRoot || !!node.rect;
      const nextW = nextParentHasRect ? layoutBox.width : parentW;
      const nextH = nextParentHasRect ? layoutBox.height : parentH;
      for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i];
        const el = UguiNode({
          node: child, rootName, parentW: nextW, parentH: nextH, bindings, forceActiveSet, hideSet,
          audio, inLayoutGroup: !!lay || row, isRoot: false, parentHasRect: nextParentHasRect,
          interactive: interactive || clickable, reactKey: i,
        });
        if (el) children.push(el);
      }
    }

    const sprite = uguiImage(h, node.image, binding, layoutBox);
    const imageEl = binding?.alternateSprite
      ? h("div", {className:"ef-watch-dual", "data-alternate":binding.alternateActive},
          sprite, uguiImage(h, node.image, {...binding, spriteUrl:binding.alternateSprite}, layoutBox))
      : sprite;
    const txt = node.text;
    const value = binding?.textOverride ?? (txt?.enabled !== false ? txt?.value : null);
    // Remove empty Unity world objects (including enormous particle-system
    // transforms) while preserving every ancestor of visible/interactive UI.
    if (!isRoot && !children.length && !imageEl && !value && !clickable && !binding?.customOverlay) return null;

    const nodeStyle = {
      position: inLayoutGroup ? "relative" : "absolute",
      width: layoutBox.width + "px",
      height: layoutBox.height + "px",
      transformOrigin: layoutBox.transformOrigin,
      transform: layoutBox.transform || undefined,
    };
    if (inLayoutGroup) nodeStyle.flex = "none";
    else {
      nodeStyle.left = layoutBox.left + "px";
      nodeStyle.top = layoutBox.top + "px";
    }
    if (node.canvasGroup?.alpha < 0.999) nodeStyle.opacity = node.canvasGroup.alpha;
    if (typeof binding?.zIndex === "number") nodeStyle.zIndex = binding.zIndex;
    if (node.mask?.rectMask2D || node.mask?.rectMask) nodeStyle.overflow = "hidden";
    if (binding?.scrollable) {
      nodeStyle.overflowY = "auto";
      nodeStyle.overflowX = "hidden";
      nodeStyle.pointerEvents = "auto";
    }
    if (clickable) nodeStyle.pointerEvents = "auto";
    if (row) {
      Object.assign(nodeStyle, { display: "flex", flexDirection: "row", alignItems: "center" });
    } else if (lay) {
      const pad = lay.pad || [0, 0, 0, 0];
      const sp = lay.spacing || [0, 0];
      Object.assign(nodeStyle, {
        display: lay.kind === "grid" ? "grid" : "flex",
        flexDirection: lay.kind === "v" ? "column" : "row",
        padding: [pad[2], pad[1], pad[3], pad[0]].map((v) => v + "px").join(" "),
        gap: (sp[1] || sp[0] || 0) + "px " + (sp[0] || 0) + "px",
      });
      if (lay.kind === "grid" && lay.constraintCount > 0) {
        nodeStyle.gridTemplateColumns = "repeat(" + lay.constraintCount + ", " + (lay.cell?.[0] || 143) + "px)";
      }
    }
    if (binding?.styleOverride) Object.assign(nodeStyle, binding.styleOverride);

    const nodeProps = {
      key: reactKey,
      className: "ef-ugui-node" + (clickable ? " ef-ugui-clickable" : "") +
        (hint ? " ef-ugui-hint" : "") + (binding?.scrollable ? " ef-ugui-scroll" : "") +
        (binding?.className ? " " + binding.className : ""),
      "data-ef-node": relPath || node.name,
      style: nodeStyle,
    };
    if (Math.abs(layoutBox.scaleX - 1) > 0.001 || Math.abs(layoutBox.scaleY - 1) > 0.001) {
      nodeProps["data-ef-base-sx"] = String(layoutBox.scaleX);
      nodeProps["data-ef-base-sy"] = String(layoutBox.scaleY);
    }
    if (Math.abs(layoutBox.rotZ) > 0.01) nodeProps["data-ef-base-rot"] = String(layoutBox.rotZ);

    if (binding?.onScroll) nodeProps.onScroll = binding.onScroll;
    if (clickable) {
      nodeProps.onClick = (e) => {
        e.stopPropagation();
        if (!binding.quiet) audio?.play("click");
        binding.onClick(node, e);
      };
      if (!binding.quiet) {
        nodeProps.role = "button";
        nodeProps.tabIndex = 0;
        if (binding.label) nodeProps["aria-label"] = nodeProps.title = binding.label;
        nodeProps.onMouseEnter = () => audio?.play("hover");
        nodeProps.onKeyDown = (e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          e.stopPropagation();
          if (!e.repeat) e.currentTarget.click();
        };
      }
    }
    const textEl = value ? h("div", {
      className: "ef-ugui-text",
      style: {
        fontSize: (binding?.fontSizeOverride || txt?.fontSize || 22) + "px",
        color: rgbaCss(binding?.textColorOverride || txt?.color),
        justifyContent: mapHAlign(txt?.hAlign),
        alignItems: mapVAlign(txt?.vAlign),
        textAlign: txt?.hAlign === 4 ? "right" : txt?.hAlign === 2 ? "center" : "left",
      },
    }, binding?.animateLabel ? h(WatchLabel, {value}) : h("span", null, value)) : null;
    if (binding?.mirrorPlane) {
      // Unity Y=180° projects to a reflection. The exported Z rotation
      // contains 180°, so apply the missing local Y inversion after it.
      return h("div", nodeProps, h("div", { className: "ef-ugui-mirrored-plane" }, ...children));
    }
    return h("div", nodeProps, imageEl, textEl, binding?.customOverlay || null, ...children);
  }

  const UguiSceneViewport = wrapMemo(function UguiSceneViewport({
    scene, bindings, forceActivePaths, hidePaths, audio, stageRef,
  }) {
    const vpRef = React.useRef(null);
    const designW = scene?.designSize?.[0] || 1920;
    const designH = scene?.designSize?.[1] || 1080;

    // A resize changes exactly one transform on the design canvas. No React
    // state, no relayout of the scene, and no initial frame at an arbitrary scale.
    useViewportLayout(() => {
      const el = vpRef.current;
      const stage = stageRef.current;
      if (!el || !stage) return undefined;
      let lastScale = 0, resizeEffect = null;
      const update = (rect) => {
        const scale = Math.min(rect.width / designW, rect.height / designH);
        if (scale <= 0 || scale === lastScale) return;
        // During a drag the browser already interpolates viewport dimensions.
        // Only ease discontinuous jumps (maximize, restore, display changes).
        const jump = lastScale && Math.abs(scale / lastScale - 1) > .12;
        const previous = jump && stage.animate && document.body.dataset.efMotion !== "reduced"
          ? getComputedStyle(stage).transform : null;
        resizeEffect?.cancel();
        resizeEffect = null;
        lastScale = scale;
        stage.style.transform = "translate(-50%, -50%) scale(" + scale.toFixed(6) + ")";
        if (previous && previous !== "none") {
          resizeEffect = stage.animate([{transform:previous}, {transform:stage.style.transform}],
            {duration:175, easing:"cubic-bezier(.18,.78,.3,1)"});
        }
      };
      const measure = () => update(el.getBoundingClientRect());
      measure();
      if (typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(([entry]) => { if (entry) update(entry.contentRect); });
        ro.observe(el);
        return () => { ro.disconnect(); resizeEffect?.cancel(); };
      }
      window.addEventListener("resize", measure);
      return () => { window.removeEventListener("resize", measure); resizeEffect?.cancel(); };
    }, [designW, designH, stageRef]);

    if (!scene?.root) return null;
    return h("div", { ref: vpRef, className: "ef-ugui-viewport" },
      h("div", {
        ref: stageRef, className: "ef-ugui-canvas",
        style: { width: designW + "px", height: designH + "px" },
      }, h(UguiNode, {
        node: scene.root, rootName: scene.rootName || scene.root.name,
        parentW: designW, parentH: designH, bindings,
        forceActiveSet: new Set(forceActivePaths || []), hideSet: new Set(hidePaths || []),
        audio, inLayoutGroup: false, isRoot: true, parentHasRect: false,
      })),
    );
  });

  return { UguiSceneViewport, UguiNode, WatchLabel };
}
