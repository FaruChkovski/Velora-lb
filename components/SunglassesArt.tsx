const FRAME = "#262320";

/**
 * Centered placeholder sunglasses artwork (inline SVG, no external assets).
 * `tint` colors the lenses; frame stays deep espresso to match the palette.
 */
export function SunglassesArt({
  tint = "#3b322b",
  label = "Sunglasses",
  className = "",
}: {
  tint?: string;
  label?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 200 120"
      role="img"
      aria-label={label}
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* temples */}
      <path d="M14 54H4M186 54h10" stroke={FRAME} strokeWidth={4} strokeLinecap="round" />
      {/* left lens */}
      <rect x="16" y="38" width="70" height="48" rx="22" fill={tint} stroke={FRAME} strokeWidth={4} />
      {/* right lens */}
      <rect x="114" y="38" width="70" height="48" rx="22" fill={tint} stroke={FRAME} strokeWidth={4} />
      {/* bridge */}
      <path d="M86 58h28" stroke={FRAME} strokeWidth={4} strokeLinecap="round" />
      {/* lens highlights */}
      <path d="M30 52c5-8 14-10 22-7" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={3} strokeLinecap="round" />
      <path d="M128 52c5-8 14-10 22-7" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={3} strokeLinecap="round" />
    </svg>
  );
}
