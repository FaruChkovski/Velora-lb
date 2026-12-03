import { SantaHatIcon } from "@/components/icons";

/**
 * Decorative Santa hat perched on a button. Rendered in the markup but shown
 * only while the Christmas theme is active, so server components can include
 * it without a client-side theme check.
 */
export function SantaHat({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute hidden christmas:block ${className}`}
    >
      <SantaHatIcon className="h-full w-full drop-shadow-[0_2px_3px_rgba(28,42,35,0.3)]" />
    </span>
  );
}
