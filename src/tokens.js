// Dual official Endfield palettes (Protocol Light & Tactical Dark)
// Every entry strictly supplies { light, dark } string pairs for ctx.theme.overrideTokens.

export const ENDFIELD_TOKENS = {
  "--dsw-alias-bg-base": { light: "#EDEDED", dark: "#141414" },
  "--dsw-alias-bg-layer-1": { light: "#F5F5F5", dark: "#1E1E1E" },
  "--dsw-alias-bg-layer-2": { light: "#FFFFFF", dark: "#262626" },
  "--dsw-alias-bg-layer-3": { light: "#FFFFFF", dark: "#313131" },
  "--dsw-alias-bg-module-platform": { light: "#ECEBE6", dark: "#181818" },
  "--dsw-alias-bg-multi-select": { light: "#EAE9E4", dark: "#262626" },
  "--dsw-alias-bg-overlay": { light: "#F5F5F5", dark: "#242424" },
  "--dsw-alias-bg-skeleton": { light: "rgba(20, 20, 20, 0.08)", dark: "rgba(255, 236, 31, 0.08)" },
  "--dsw-alias-bg-mask-1": { light: "rgba(13, 15, 18, 0.56)", dark: "rgba(6, 8, 10, 0.78)" },
  "--dsw-alias-bg-mask-2": { light: "rgba(13, 15, 18, 0.28)", dark: "rgba(6, 8, 10, 0.42)" },
  "--dsw-alias-bg-mask-3": { light: "rgba(13, 15, 18, 0.72)", dark: "rgba(6, 8, 10, 0.84)" },

  "--dsw-alias-border-l1": { light: "rgba(20, 20, 20, 0.16)", dark: "rgba(237, 237, 237, 0.12)" },
  "--dsw-alias-border-l2": { light: "rgba(20, 20, 20, 0.26)", dark: "rgba(237, 237, 237, 0.20)" },
  "--dsw-alias-border-l2-darkmode-thin": { light: "rgba(20, 20, 20, 0.22)", dark: "rgba(237, 237, 237, 0.16)" },
  "--dsw-alias-border-l3": { light: "rgba(20, 20, 20, 0.40)", dark: "rgba(237, 237, 237, 0.28)" },
  "--dsw-alias-border-l4": { light: "rgba(20, 20, 20, 0.58)", dark: "rgba(255, 236, 31, 0.44)" },

  "--dsw-alias-brand-primary": { light: "#16171A", dark: "#EDEDED" },
  "--dsw-alias-brand-primary-invert": { light: "#EDEDED", dark: "#141414" },
  "--dsw-alias-brand-primary-new-colorprimary-new-color": { light: "#16171A", dark: "#EDEDED" },
  "--dsw-alias-brand-text": { light: "#16171A", dark: "#FFEC1F" },

  "--dsw-alias-button-primary-fill": { light: "#16171A", dark: "#EDEDED" },
  "--dsw-alias-button-primary-hover": { light: "#2E333B", dark: "#FFFFFF" },
  "--dsw-alias-button-primary-dimmed": { light: "#D2D2D0", dark: "#272B33" },
  "--dsw-alias-button-contrast-fill": { light: "#141414", dark: "#EDEDED" },
  "--dsw-alias-button-elevated-fill": { light: "#16171A", dark: "#EDEDED" },
  "--dsw-alias-button-floating-fill": { light: "#FAFAFA", dark: "#262626" },
  "--dsw-alias-button-floating-hover": { light: "#EFECE4", dark: "#2A2F39" },
  "--dsw-alias-button-ghost-active-fill": { light: "rgba(28, 32, 38, 0.12)", dark: "rgba(242, 223, 34, 0.14)" },
  "--dsw-alias-button-ghost-active-border": { light: "#16171A", dark: "#FFEC1F" },
  "--dsw-alias-button-ghost-active-hover": { light: "rgba(28, 32, 38, 0.20)", dark: "rgba(242, 223, 34, 0.22)" },
  "--dsw-alias-button-info-fill": { light: "#16171A", dark: "#EDEDED" },
  "--dsw-alias-button-info-hover": { light: "#2E333B", dark: "#FFFFFF" },

  "--dsw-alias-interactive-bg-hover": { light: "rgba(20, 20, 20, 0.07)", dark: "rgba(255, 236, 31, 0.09)" },
  "--dsw-alias-interactive-bg-active": { light: "rgba(255, 236, 31, 0.34)", dark: "rgba(255, 236, 31, 0.18)" },
  "--dsw-alias-interactive-bg-hover-accent": { light: "rgba(255, 236, 31, 0.42)", dark: "rgba(255, 236, 31, 0.26)" },
  "--dsw-alias-interactive-bg-hover-solid": { light: "#DAD8D0", dark: "#303030" },
  "--dsw-alias-interactive-bg-hover-danger": { light: "rgba(217, 38, 38, 0.12)", dark: "rgba(255, 84, 88, 0.18)" },

  "--dsw-alias-label-primary": { light: "#141414", dark: "#EDEDED" },
  "--dsw-alias-label-primary-foreground": { light: "#F4F4F0", dark: "#141414" },
  "--dsw-alias-label-primary-inverted": { light: "#FAFAFA", dark: "#141414" },
  "--dsw-alias-label-primary-bluish": { light: "#141414", dark: "#FFEC1F" },
  "--dsw-alias-label-primary-dimmed": { light: "#2B2B2B", dark: "#D8DCE2" },
  "--dsw-alias-label-secondary": { light: "#44464B", dark: "#BCBDBF" },
  "--dsw-alias-label-tertiary": { light: "#6A6D73", dark: "#989B9D" },
  "--dsw-alias-label-caption": { light: "#67696C", dark: "#909394" },
  "--dsw-alias-label-deep-diving": { light: "#5A5D63", dark: "#ADB0B1" },
  "--dsw-alias-label-deep-diving-shimmer": { light: "#141414", dark: "#FFEC1F" },
  "--dsw-alias-label-dimmed": { light: "#B8B7B0", dark: "#3A3E47" },

  "--dsw-alias-markdown-citation": { light: "#DAD8D0", dark: "#303030" },
  "--dsw-alias-markdown-code-block-banner": { light: "#181A1E", dark: "#1E1E1E" },
  "--dsw-alias-markdown-code-block": { light: "#F2F1EF", dark: "#111317" },
  "--dsw-alias-markdown-code-segment-selected": { light: "#FFEC1F", dark: "#303030" },
  "--dsw-alias-markdown-code-segment-unselected": { light: "#EDEDED", dark: "#1E1E1E" },
  "--dsw-alias-markdown-inline-code": { light: "rgba(20, 20, 20, 0.09)", dark: "rgba(255, 236, 31, 0.11)" },
  "--dsw-alias-markdown-placeholder": { light: "#DCDAD3", dark: "#22252B" },
  "--dsw-alias-markdown-tag": { light: "#DAD8D0", dark: "#23272F" },

  "--dsw-alias-scrollbar-bg-l1": { light: "rgba(20, 20, 20, 0.24)", dark: "rgba(237, 237, 237, 0.18)" },
  "--dsw-alias-scrollbar-bg-l2": { light: "rgba(20, 20, 20, 0.30)", dark: "rgba(237, 237, 237, 0.24)" },
  "--dsw-alias-scrollbar-hover-l1": { light: "#141414", dark: "#FFEC1F" },
  "--dsw-alias-scrollbar-hover-l2": { light: "#141414", dark: "#FFEC1F" },

  "--dsw-alias-state-business-primary": { light: "#16171A", dark: "#EDEDED" },
  "--dsw-alias-state-business-tertiary": { light: "rgba(255, 236, 31, 0.28)", dark: "rgba(255, 236, 31, 0.14)" },
  "--dsw-alias-state-error-primary": { light: "#D92626", dark: "#FF5458" },
  "--dsw-alias-state-error-secondary": { light: "#E54545", dark: "#FF7D7D" },
  "--dsw-alias-state-success-primary": { light: "#4D8800", dark: "#B3FF00" },
  "--dsw-alias-state-success-secondary": { light: "#65A30D", dark: "#D0F170" },
  "--dsw-alias-state-success-tertiary": { light: "rgba(179, 255, 0, 0.18)", dark: "rgba(179, 255, 0, 0.14)" },
  "--dsw-alias-state-warn-label": { light: "#92400E", dark: "#FFEC1F" },
  "--dsw-alias-state-warn-primary": { light: "#D97706", dark: "#FFAF49" },
  "--dsw-alias-state-warn-secondary": { light: "#F59E0B", dark: "#FFEC1F" },
  "--dsw-alias-state-warn-tertiary": { light: "rgba(255, 236, 31, 0.26)", dark: "rgba(255, 236, 31, 0.16)" },

  "--dsw-alias-toast-bg": { light: "#141414", dark: "#262626" },
  "--dsw-alias-tooltip-bg": { light: "#141414", dark: "#262626" },

  "--dsw-focus-ring-color": { light: "#141414", dark: "#FFEC1F" },
  "--dsw-radius-sm": { light: "2px", dark: "2px" },
  "--dsw-radius-md": { light: "2px", dark: "2px" },
  "--dsw-radius-lg": { light: "2px", dark: "2px" },
  "--dsw-radius-xl": { light: "2px", dark: "2px" },
  "--dsw-radius-panel": { light: "2px", dark: "2px" },

  "--dsw-specific-bubble": { light: "#FAFAFA", dark: "#262626" },
  "--dsw-specific-bubble-highlight": { light: "#FFF699", dark: "#2A2E38" },
  "--dsw-specific-input-major": { light: "#FAFAFA", dark: "#1E1E1E" },
  "--dsw-specific-login-input": { light: "#F2F1EF", dark: "#13161B" },
  "--dsw-specific-menu": { light: "#F5F5F5", dark: "#262626" },
  "--dsw-specific-selector": { light: "#EDEDED", dark: "#252525" },
  "--dsw-specific-sidebar-fill": { light: "#E4E4E4", dark: "#1C1C1C" },
  "--dsw-specific-sidebar-nav-item-hover": { light: "rgba(20, 20, 20, 0.06)", dark: "rgba(255, 236, 31, 0.08)" },
  "--dsw-specific-sidebar-nav-item-active": { light: "#FFEC1F", dark: "rgba(255, 236, 31, 0.16)" },
  "--dsw-specific-sidebar-nav-item-active-accent": { light: "rgba(255, 236, 31, 0.45)", dark: "rgba(255, 236, 31, 0.22)" },
  "--dsw-specific-tip": { light: "#EAE9E4", dark: "#262626" },
};

const RADIUS_TOKENS = new Set([
  "--dsw-radius-sm",
  "--dsw-radius-md",
  "--dsw-radius-lg",
  "--dsw-radius-xl",
  "--dsw-radius-panel",
]);

export function buildTokensForPreset(preset, nativeRadius = false) {
  let tokens = ENDFIELD_TOKENS;
  if (preset === "light" || preset === "dark") {
    const out = {};
    for (const [key, pair] of Object.entries(ENDFIELD_TOKENS)) {
      const val = pair[preset];
      out[key] = { light: val, dark: val };
    }
    tokens = out;
  }
  if (!nativeRadius) return tokens;
  const out = {};
  for (const [key, pair] of Object.entries(tokens)) {
    if (!RADIUS_TOKENS.has(key)) out[key] = pair;
  }
  return out;
}
