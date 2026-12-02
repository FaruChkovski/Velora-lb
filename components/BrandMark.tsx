import { SunglassesGlyph } from "@/components/icons";

/** Circular Velora emblem badge. Decorative; label lives on the wrapping link. */
export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-surface ring-1 ring-inset ring-white/10 ${className}`}
    >
      <SunglassesGlyph width={18} height={18} />
    </span>
  );
}
