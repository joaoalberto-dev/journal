import { useCallback, useSyncExternalStore } from "react";

export type ThemeName = "light" | "dark";

const STORAGE_KEY = "journal:theme";
const listeners = new Set<() => void>();
const media = window.matchMedia("(prefers-color-scheme: dark)");

function readStored(): ThemeName | null {
  const value = localStorage.getItem(STORAGE_KEY);
  return value === "light" || value === "dark" ? value : null;
}

function resolve(): ThemeName {
  return readStored() ?? (media.matches ? "dark" : "light");
}

const THEME_COLORS: Record<ThemeName, string> = { light: "#f8f6f1", dark: "#1c1b19" };

function apply() {
  const theme = resolve();
  document.documentElement.dataset.theme = theme;
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[theme]);
  listeners.forEach((l) => l());
}

// Follow the OS setting until the user picks a theme explicitly.
media.addEventListener("change", () => {
  if (!readStored()) apply();
});

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, resolve);
  const toggle = useCallback(() => {
    localStorage.setItem(STORAGE_KEY, resolve() === "dark" ? "light" : "dark");
    apply();
  }, []);
  return { theme, toggle };
}
