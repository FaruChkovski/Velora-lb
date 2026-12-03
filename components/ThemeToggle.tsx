"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  CheckIcon,
  MoonIcon,
  SnowflakeIcon,
  SunIcon,
  SystemIcon,
} from "@/components/icons";
import { useTheme } from "@/components/ThemeProvider";
import { SantaHat } from "@/components/SantaHat";
import { THEME_OPTIONS, type ThemePreference } from "@/lib/theme";

const THEME_ICONS: Record<ThemePreference, typeof SunIcon> = {
  system: SystemIcon,
  light: SunIcon,
  dark: MoonIcon,
  christmas: SnowflakeIcon,
};

export function ThemeToggle() {
  const { preference, systemTheme, mounted, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const CurrentIcon = THEME_ICONS[preference];
  const currentLabel =
    THEME_OPTIONS.find((option) => option.value === preference)?.label ?? "Theme";

  // Close the menu on Escape or a click outside the trigger + menu.
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [open]);

  const choose = (next: ThemePreference) => {
    setTheme(next);
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={mounted ? `Change theme, currently ${currentLabel}` : "Change theme"}
        aria-expanded={open}
        aria-controls={menuId}
        title={mounted ? `Theme: ${currentLabel}` : "Theme"}
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-hero-foreground/20 bg-hero-foreground/5 text-hero-foreground transition-colors hover:bg-hero-foreground hover:text-hero focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-foreground christmas:border-[#d8b56a]/50 christmas:bg-[#d8b56a]/10"
      >
        {/* The theme is unknown during the server render, so mount-gate it. */}
        {mounted ? (
          <CurrentIcon width={21} height={21} />
        ) : (
          <span aria-hidden="true" className="h-[21px] w-[21px]" />
        )}
        <SantaHat className="-right-2.5 -top-3.5 h-7 w-7 rotate-12" />
      </button>

      {mounted && open ? (
        <div
          id={menuId}
          role="radiogroup"
          aria-label="Theme"
          className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-52 rounded-2xl border border-border bg-surface p-1.5 text-ink shadow-xl shadow-ink/10"
        >
          <p className="px-3 pb-1.5 pt-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
            Theme
          </p>

          {THEME_OPTIONS.map((option) => {
            const Icon = THEME_ICONS[option.value];
            const active = preference === option.value;
            const label =
              option.value === "system"
                ? `System · ${systemTheme === "dark" ? "Dark" : "Light"}`
                : option.label;

            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => choose(option.value)}
                className={[
                  "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-accent-soft text-accent"
                    : "text-ink hover:bg-background-alt",
                ].join(" ")}
              >
                <Icon width={17} height={17} className="shrink-0" />
                <span className="flex-1 text-left">{label}</span>
                {active ? <CheckIcon width={15} height={15} className="shrink-0" /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
