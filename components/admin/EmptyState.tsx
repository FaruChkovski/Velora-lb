import type { ReactNode } from "react";

export function EmptyState({
  title,
  copy,
  children,
}: {
  title: string;
  copy?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-card bg-surface px-6 py-12 text-center ring-1 ring-ink/5">
      <span
        aria-hidden="true"
        className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-background-alt font-display text-2xl text-ink"
      >
        —
      </span>
      <div>
        <p className="font-display text-2xl text-ink">{title}</p>
        {copy ? <p className="mt-1 text-sm text-muted">{copy}</p> : null}
      </div>
      {children}
    </div>
  );
}
