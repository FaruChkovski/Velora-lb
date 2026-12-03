"use client";

import { MoonIcon, SunIcon } from "@/components/icons";
import { useTheme } from "@/components/ThemeProvider";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={isDark}
      className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-hero-foreground/20 bg-hero-foreground/5 text-hero-foreground transition-colors hover:bg-hero-foreground hover:text-hero focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-foreground"
    >
      {isDark ? (
        <SunIcon width={21} height={21} />
      ) : (
        <MoonIcon width={21} height={21} />
      )}
    </button>
  );
}