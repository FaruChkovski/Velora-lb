export default function StorefrontLoading() {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface/80 backdrop-blur-sm"
      role="status"
      aria-live="polite"
      aria-label="Loading page"
    >
      <div className="flex flex-col items-center gap-4">
        <div
          className="h-12 w-12 animate-spin rounded-full border-4 border-ink/10 border-t-ink"
          aria-hidden="true"
        />
        <p className="text-sm font-medium text-muted uppercase tracking-[0.14em]">
          Loading…
        </p>
      </div>
    </div>
  );
}