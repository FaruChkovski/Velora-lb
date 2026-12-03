"use client";

import type { CSSProperties } from "react";
import { SnowflakeIcon } from "@/components/icons";
import { useTheme } from "@/components/ThemeProvider";

const FLAKE_COUNT = 26;

/*
 * Deterministic flake layout so the layer is stable across renders and only
 * ever mounts on the client (the theme is unknown during the server render).
 */
const FLAKES = Array.from({ length: FLAKE_COUNT }, (_, index) => {
  const seed = (index * 73 + 19) % 101;
  return {
    left: (index * 37 + seed) % 100,
    size: 6 + (seed % 7),
    duration: 9 + (seed % 9),
    delay: -((index * 11 + seed) % 16),
    drift: ((seed % 9) - 4) * 9,
    opacity: 0.35 + (seed % 5) * 0.11,
  };
});

/** Falling snow, rendered only in the Christmas theme. */
export function Snowfall() {
  const { mounted, theme } = useTheme();

  if (!mounted || theme !== "christmas") return null;

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="snow-drift" />
      </div>
      <div
        aria-hidden="true"
        className="snow-layer pointer-events-none fixed inset-0 z-30 overflow-hidden"
      >
        {FLAKES.map((flake, index) => (
        <span
          key={index}
          className="snowflake"
          style={
            {
              left: `${flake.left}%`,
              width: flake.size,
              height: flake.size,
              opacity: flake.opacity,
              animationDuration: `${flake.duration}s`,
              animationDelay: `${flake.delay}s`,
              "--drift": `${flake.drift}px`,
            } as CSSProperties
          }
        >
          <SnowflakeIcon
            width={flake.size}
            height={flake.size}
            strokeWidth={2.2}
          />
        </span>
        ))}
      </div>
    </>
  );
}
