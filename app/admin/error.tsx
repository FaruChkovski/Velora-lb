"use client";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div role="alert" className="rounded-card bg-surface p-8 text-center ring-1 ring-ink/5">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="mt-2 font-display text-3xl text-ink">This page couldn’t load</h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">
        {error.message || "An unexpected error occurred. Please try again."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-5 inline-flex rounded-full bg-ink px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-surface transition-colors hover:bg-ink-strong"
      >
        Try again
      </button>
    </div>
  );
}
