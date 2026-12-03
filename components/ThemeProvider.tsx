"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  applyTheme,
  getActiveEventTheme,
  isThemePreference,
  resolveTheme,
  THEME_STORAGE_KEY,
  type ThemeName,
  type ThemePreference,
} from "@/lib/theme";

type ThemeContextValue = {
  /** What the visitor picked (or "system" when nothing is saved). */
  preference: ThemePreference;
  /** The theme actually applied to the page. */
  theme: ThemeName;
  /** What the OS reports, used to explain the "System" option. */
  systemTheme: "light" | "dark";
  /** True once the client has read storage; gate theme-dependent UI on this. */
  mounted: boolean;
  setTheme: (preference: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function systemPrefersDark(): boolean {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/**
 * Saved preference, or the event theme for first-time visitors, or "system".
 * A saved preference always wins so a manual choice is respected year-round.
 */
function readInitialPreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemePreference(stored)) return stored;
  } catch {
    /* storage unavailable (private mode) — fall through to the default */
  }

  return getActiveEventTheme(new Date()) ?? "system";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Server and first client render agree on these values; the effect below
  // reads storage and syncs with the class applied by the pre-paint script.
  const [preference, setPreference] = useState<ThemePreference>("system");
  const [theme, setThemeState] = useState<ThemeName>("light");
  const [systemTheme, setSystemTheme] = useState<"light" | "dark">("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Defer one frame so state syncs after paint rather than during the effect
    // body; the pre-paint script has already applied the correct class.
    const frame = requestAnimationFrame(() => {
      const initial = readInitialPreference();
      const prefersDark = systemPrefersDark();
      const resolved = resolveTheme(initial, prefersDark);

      setPreference(initial);
      setSystemTheme(prefersDark ? "dark" : "light");
      setThemeState(resolved);
      applyTheme(resolved);
      setMounted(true);
    });

    return () => cancelAnimationFrame(frame);
  }, []);

  // Track the OS preference (for the "System" label) and follow it whenever
  // the visitor is on "system".
  useEffect(() => {
    if (!mounted) return;

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      setSystemTheme(media.matches ? "dark" : "light");

      if (preference !== "system") return;
      const resolved = resolveTheme("system", media.matches);
      setThemeState(resolved);
      applyTheme(resolved);
    };

    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [mounted, preference]);

  const setTheme = useCallback((next: ThemePreference) => {
    const resolved = resolveTheme(next, systemPrefersDark());

    setPreference(next);
    setThemeState(resolved);
    applyTheme(resolved);

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      /* ignore storage failures (private mode) */
    }
  }, []);

  const value = useMemo(
    () => ({ preference, theme, systemTheme, mounted, setTheme }),
    [preference, theme, systemTheme, mounted, setTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
