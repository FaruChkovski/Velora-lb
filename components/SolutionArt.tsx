const INK = "#262320";

/**
 * Centered placeholder artwork for lens solutions (inline SVG, no external
 * assets): a labelled dropper bottle in the house palette.
 */
export function SolutionArt({
  label = "Lens solution",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="58 4 84 112"
      role="img"
      aria-label={label}
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <ellipse cx="100" cy="108" rx="28" ry="5" fill={INK} fillOpacity={0.08} />
      {/* cap */}
      <rect x="88" y="10" width="24" height="16" rx="4" fill={INK} />
      <path d="M92 14h16" stroke="#ffffff" strokeOpacity={0.18} strokeWidth={2} strokeLinecap="round" />
      {/* neck */}
      <rect x="92" y="26" width="16" height="8" fill="#e6dccb" stroke={INK} strokeWidth={2.5} />
      {/* body */}
      <path
        d="M80 40c0-4 3-7 7-7h26c4 0 7 3 7 7v48c0 7-5 12-12 12H92c-7 0-12-5-12-12V40Z"
        fill="#f1e9db"
        stroke={INK}
        strokeWidth={3}
      />
      {/* liquid level */}
      <path d="M82 48h36" stroke="#cfc3ae" strokeWidth={2} />
      {/* label */}
      <rect x="86" y="56" width="28" height="32" rx="3" fill="#fffaf3" stroke={INK} strokeWidth={2} />
      {/* droplet */}
      <path
        d="M100 62c3.5 4.5 6 7 6 10a6 6 0 0 1-12 0c0-3 2.5-5.5 6-10Z"
        fill="#8f4c2c"
      />
      <path d="M91 96h18" stroke={INK} strokeOpacity={0.2} strokeWidth={2} strokeLinecap="round" />
    </svg>
  );
}
