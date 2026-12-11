import type { ReactNode } from "react";

export function StatCard({
  label,
  value,
  subtext,
  children,
}: {
  label: string;
  value: string;
  subtext?: string;
  children?: ReactNode;
}) {
  return (
    <article className="rounded-card bg-surface p-5 ring-1 ring-ink/5">
      <p className="eyebrow">{label}</p>
      <p className="mt-3 font-display text-4xl leading-none text-ink">{value}</p>
      {subtext ? <p className="mt-2 text-xs leading-relaxed text-muted">{subtext}</p> : null}
      {children}
    </article>
  );
}
