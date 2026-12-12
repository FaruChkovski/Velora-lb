"use client";

import { useRouter } from "next/navigation";
import { buildHref } from "@/lib/pagination";

/**
 * Select that navigates via `router.replace`, preserving current listing
 * params and resetting the page. Receives params as props from the server
 * so it never needs `useSearchParams` (and therefore no Suspense bailout).
 */
export function AutoSelect({
  id,
  label,
  paramName,
  value,
  options,
  basePath,
  currentParams,
  defaults,
  className,
}: {
  id: string;
  label: string;
  paramName: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  basePath: string;
  currentParams: Record<string, string>;
  defaults?: Record<string, string>;
  className?: string;
}) {
  const router = useRouter();

  return (
    <span className={["inline-flex items-center gap-2", className ?? ""].join(" ")}>
      <label htmlFor={id} className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => {
          const href = buildHref(
            basePath,
            currentParams,
            { [paramName]: event.target.value },
            { defaults },
          );
          router.replace(href, { scroll: false });
        }}
        className="rounded-full border border-border bg-background px-3 py-2.5 text-xs font-medium text-ink outline-none transition-colors hover:border-ink/30 focus:border-ink/40"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </span>
  );
}
