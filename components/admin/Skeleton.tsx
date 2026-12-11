function Block({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-xl bg-background-alt ${className}`} />;
}

export function KpiSkeleton() {
  return (
    <div aria-busy="true" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="rounded-card bg-surface p-5 ring-1 ring-ink/5">
          <Block className="h-3 w-24" />
          <Block className="mt-4 h-9 w-32" />
          <Block className="mt-3 h-3 w-40" />
        </div>
      ))}
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div aria-busy="true" className="rounded-card bg-surface p-5 ring-1 ring-ink/5">
      <Block className="h-4 w-40" />
      <Block className="mt-5 h-48 w-full" />
    </div>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div aria-busy="true" className="overflow-hidden rounded-card bg-surface ring-1 ring-ink/5">
      <div className="border-b border-border px-5 py-4">
        <Block className="h-4 w-44" />
      </div>
      <div className="divide-y divide-border px-5">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 py-4">
            <Block className="h-10 w-10 shrink-0 rounded-full" />
            <Block className="h-4 flex-1" />
            <Block className="hidden h-4 w-24 sm:block" />
            <Block className="h-4 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div aria-busy="true" className="space-y-6">
      <div>
        <Block className="h-3 w-28" />
        <Block className="mt-3 h-10 w-64" />
      </div>
      <KpiSkeleton />
      <ChartSkeleton />
      <TableSkeleton />
    </div>
  );
}
