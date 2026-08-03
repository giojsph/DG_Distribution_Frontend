import { useCallback, useEffect, useState } from "react";

/**
 * Theme state hook.
 *
 *   - Default: "dark" (the app's identity)
 *   - Persisted under localStorage key "theme"
 *   - Applied by toggling `<html class="light">` (presence = light)
 *   - Stays in sync across tabs via the `storage` event
 *
 * The actual class application is also done by a tiny inline script in
 * index.html so the correct theme is in place before React mounts (no
 * flash of wrong theme on first paint). This hook treats that script as
 * the source of truth on boot and reads back from the DOM.
 */

const STORAGE_KEY = "theme";

function readPersistedTheme() {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === "light" || v === "dark") return v;
  } catch {
    /* localStorage may be blocked (private mode / SSR) */
  }
  return "dark";
}

function applyTheme(theme) {
  const html = document.documentElement;
  if (theme === "light") html.classList.add("light");
  else html.classList.remove("light");
}

/**
 * Run once before React mounts — the inline script in index.html calls
 * the same logic, but we re-export it so we don't drift between the two.
 */
export function bootstrapTheme() {
  applyTheme(readPersistedTheme());
}

export default function useTheme() {
  const [theme, setThemeState] = useState(readPersistedTheme);

  useEffect(() => {
    applyTheme(theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      /* ignore — we still applied the class */
    }
  }, [theme]);

  // Sync across tabs.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== STORAGE_KEY) return;
      const next = e.newValue === "light" ? "light" : "dark";
      setThemeState(next);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setTheme = useCallback((next) => {
    if (next !== "light" && next !== "dark") return;
    setThemeState(next);
  }, []);

  const toggle = useCallback(() => {
    setThemeState((t) => (t === "light" ? "dark" : "light"));
  }, []);

  return { theme, setTheme, toggle, isDark: theme === "dark" };
}
