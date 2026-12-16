
function SkeletonBox({ className = "" }: { className?: string }) {
  return (
    <div
      className={[
        "animate-pulse bg-background-alt rounded-lg",
        className,
      ].join(" ")}
      aria-hidden="true"
    />
  );
}

function SkeletonText({
  className = "",
  lines = 1,
}: { className?: string; lines?: number }) {
  return (
    <div className={className} aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className={[
            "animate-pulse bg-background-alt rounded h-3 w-full",
            i === lines - 1 && "w-3/4",
          ].join(" ")}
        />
      ))}
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <article className="group flex flex-col overflow-hidden rounded-[1.5rem] bg-surface ring-1 ring-ink/5" aria-busy="true" aria-label="Loading product">
      <div
        className="relative block aspect-square overflow-hidden bg-surface"
        aria-hidden="true"
      >
        <SkeletonBox className="absolute inset-0" />
        <SkeletonBox className="absolute left-4 top-4 z-10 rounded-full px-3 py-1 h-5 w-16" />
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <SkeletonText className="text-sm font-semibold leading-snug tracking-wide h-5 w-3/4" />
            <SkeletonText className="mt-1 text-[11px] uppercase tracking-[0.14em] h-3 w-1/2" />
            <SkeletonText className="mt-1 text-[11px] h-3 w-1/3" />
          </div>
          <div className="shrink-0 text-right">
            <SkeletonText className="text-sm font-semibold h-5 w-20" />
            <SkeletonText className="text-[11px] h-3 w-16 line-through" />
          </div>
        </div>

        <div className="mt-auto grid grid-cols-2 gap-2 pt-5">
          <SkeletonBox className="col-span-2 h-10 rounded-full" />
        </div>
      </div>
    </article>
  );
}

export function ProductListCardSkeleton() {
  return (
    <article
      className="group flex flex-col overflow-hidden rounded-[1.5rem] bg-surface ring-1 ring-ink/5 sm:flex-row"
      aria-busy="true"
      aria-label="Loading product"
    >
      <div
        className="relative block aspect-square w-full shrink-0 overflow-hidden bg-surface sm:w-56"
        aria-hidden="true"
      >
        <SkeletonBox className="absolute inset-0" />
        <SkeletonBox className="absolute left-4 top-4 z-10 rounded-full px-3 py-1 h-5 w-16" />
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <SkeletonText className="text-base font-semibold leading-snug tracking-wide h-6 w-3/4" />
            <SkeletonText className="mt-1 text-[11px] uppercase tracking-[0.14em] h-3 w-1/2" />
            <SkeletonText className="mt-0.5 text-[11px] uppercase tracking-[0.14em] h-3 w-1/3" />
            <SkeletonText className="mt-1 text-[11px] h-3 w-1/3" />
          </div>
          <div className="shrink-0 text-right">
            <SkeletonText className="text-base font-semibold h-6 w-24" />
            <SkeletonText className="text-[11px] h-3 w-20 line-through" />
          </div>
        </div>

        <SkeletonText className="mt-3 line-clamp-2 max-w-2xl text-sm leading-relaxed h-10 w-full" />

        <div className="mt-auto flex flex-col gap-2 pt-5 sm:flex-row sm:justify-end">
          <div className="sm:w-44">
            <SkeletonBox className="w-full h-10 rounded-full" />
          </div>
          <div className="sm:w-44">
            <SkeletonBox className="w-full h-10 rounded-full" />
          </div>
        </div>
      </div>
    </article>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number } = {}) {
  return (
    <div
      className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      aria-busy="true"
      aria-label="Loading products"
    >
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={`grid-skeleton-${i}`} />
      ))}
    </div>
  );
}

export function ProductListSkeleton({ count = 6 }: { count?: number } = {}) {
  return (
    <div className="mt-8 flex flex-col gap-4" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: count }).map((_, i) => (
        <ProductListCardSkeleton key={`list-skeleton-${i}`} />
      ))}
    </div>
  );
}