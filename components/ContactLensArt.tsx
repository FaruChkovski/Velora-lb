const INK = "#262320";

/**
 * Centered placeholder artwork for contact lenses (inline SVG, no external
 * assets): a single-lens blister pack in the house palette.
 */
export function ContactLensArt({
  label = "Contact lenses",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="36 4 128 112"
      role="img"
      aria-label={label}
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <ellipse cx="100" cy="104" rx="44" ry="5" fill={INK} fillOpacity={0.08} />
      {/* blister card */}
      <rect
        x="46"
        y="14"
        width="108"
        height="88"
        rx="14"
        fill="#f3ecdf"
        stroke={INK}
        strokeWidth={3}
      />
      {/* foil rim */}
      <circle cx="100" cy="52" r="30" fill="#e4ddd0" stroke={INK} strokeWidth={2.5} />
      {/* lens */}
      <circle cx="100" cy="52" r="23" fill="#cfdcd7" />
      <circle cx="100" cy="52" r="17" fill="none" stroke="#ffffff" strokeOpacity={0.5} strokeWidth={2} />
      <path
        d="M85 42c4-6 10-9 17-9"
        stroke="#ffffff"
        strokeOpacity={0.75}
        strokeWidth={3}
        strokeLinecap="round"
      />
      {/* pack print */}
      <path d="M76 86h48" stroke={INK} strokeOpacity={0.25} strokeWidth={2} strokeLinecap="round" />
      <path d="M86 92h28" stroke={INK} strokeOpacity={0.15} strokeWidth={2} strokeLinecap="round" />
    </svg>
  );
}
