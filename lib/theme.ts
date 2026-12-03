/**
 * Theme configuration.
 *
 * A theme can be chosen by the visitor (persisted in `localStorage`), or an
 * event theme can be active by default. Priority:
 *
 *   1. Event theme  — `NEXT_PUBLIC_EVENT_THEME=christmas` forces one year-round;
 *      with no override, the seasonal window (December) turns Christmas on.
 *      `NEXT_PUBLIC_EVENT_THEME=none` disables both.
 *   2. System       — otherwise first-time visitors follow their OS preference.
 *   3. Override     — a saved preference always wins over 1 and 2.
 *
 * Keep clock reads in the client (provider / pre-paint script): this module is
 * also imported by the server layout, and `new Date()` during a prerender is
 * rejected by Next's cache-components validation.
 */

export type ThemeName = "light" | "dark" | "christmas";

export type ThemePreference = ThemeName | "system";

export const THEME_STORAGE_KEY = "velora-theme";

/** Month (0-based) that switches the seasonal theme on automatically. */
const SEASONAL_MONTH = 11; // December

/** Raw `NEXT_PUBLIC_EVENT_THEME` override, normalised once. */
const EVENT_THEME_ENV = (process.env.NEXT_PUBLIC_EVENT_THEME ?? "")
  .trim()
  .toLowerCase();

export const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "christmas", label: "Christmas" },
];

export function isThemePreference(value: string | null): value is ThemePreference {
  return (
    value === "system" ||
    value === "light" ||
    value === "dark" ||
    value === "christmas"
  );
}

/**
 * The event theme that should be the default right now, or null.
 *
 * - `NEXT_PUBLIC_EVENT_THEME=christmas` → Christmas, any time of year.
 * - `NEXT_PUBLIC_EVENT_THEME=none` (or off/disabled/false) → never.
 * - unset → Christmas through December only.
 * - any other value → ignored, so an unfinished experiment cannot leak a
 *   broken theme to visitors.
 */
export function getActiveEventTheme(now: Date): ThemeName | null {
  if (EVENT_THEME_ENV === "christmas") return "christmas";
  if (EVENT_THEME_ENV) return null;
  return now.getMonth() === SEASONAL_MONTH ? "christmas" : null;
}

/** Whether the automatic seasonal window is enabled (no explicit override). */
export function isSeasonalThemeEnabled(): boolean {
  return EVENT_THEME_ENV === "";
}

export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): ThemeName {
  if (preference === "system") return systemPrefersDark ? "dark" : "light";
  return preference;
}

/**
 * Applies a concrete theme to `<html>`, keeping the class list and the
 * `data-theme` attribute in sync.
 */
export function applyTheme(theme: ThemeName): void {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.classList.toggle("christmas", theme === "christmas");
  root.dataset.theme = theme;
}

/**
 * Pre-paint script inlined in `<head>`: reads the saved preference, falls back
 * to the event theme or the OS, and applies the class before first paint so
 * there is no flash of the wrong theme.
 */
export function themeInitScript(): string {
  const forced = EVENT_THEME_ENV === "christmas" ? "christmas" : "";
  const seasonal = isSeasonalThemeEnabled();

  return [
    "(function(){try{",
    `var k="${THEME_STORAGE_KEY}",f="${forced}",s=${seasonal},`,
    "stored=localStorage.getItem(k),",
    "p=(stored==='light'||stored==='dark'||stored==='christmas'||stored==='system')?stored:'';",
    "if(!p){p=f||(s&&new Date().getMonth()===11?'christmas':'system');}",
    "var d=p==='system'?(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):p,",
    "r=document.documentElement;",
    "r.classList.toggle('dark',d==='dark');",
    "r.classList.toggle('christmas',d==='christmas');",
    "r.dataset.theme=d;",
    "}catch(e){}})();",
  ].join("");
}
