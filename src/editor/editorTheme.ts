import type { Theme } from "@blocknote/mantine";

/**
 * A single BlockNote theme expressed with the app's CSS variables,
 * so light/dark switching is driven by `data-theme` on <html>.
 */
export const editorTheme: Theme = {
  textColor: {
    primary: "var(--text)",
    menu: "var(--text)",
    tooltip: "var(--text)",
    hovered: "var(--text)",
    selected: "var(--text)",
    placeholder: "var(--text-faint)",
    muted: "var(--text-muted)",
    secondary: "var(--text-muted)",
    disabled: "var(--text-faint)",
  },
  backgroundColor: {
    editor: "transparent",
    menu: "var(--bg-raised)",
    tooltip: "var(--bg-raised)",
    hovered: "var(--bg-hover)",
    selected: "var(--border)",
    muted: "var(--bg-hover)",
    disabled: "var(--bg-hover)",
  },
  border: {
    color: "var(--border)",
    colorStrong: "var(--border-strong)",
  },
  focusRing: { color: "var(--accent)" },
  accent: { color: "var(--accent)" },
  fontFamily: { default: "var(--font-serif)" },
  radius: { small: "4px", medium: "var(--radius)", large: "10px" },
  shadow: { default: "var(--shadow)", subtle: "var(--shadow)" },
};
