import Link from "next/link";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/icons";
import {
  buildHref,
  pageWindow,
  type PageWindowItem,
} from "@/lib/pagination";

/** Server-rendered windowed pager. Hidden when there is at most one page. */
export function Pagination({
  page,
  totalPages,
  basePath,
  params,
  anchorId,
  defaults,
}: {
  page: number;
  totalPages: number;
  basePath: string;
  params: Record<string, string | string[] | undefined>;
  anchorId?: string;
  defaults?: Record<string, string>;
}) {
  if (totalPages <= 1) return null;

  const hrefFor = (target: number) => {
    const href = buildHref(basePath, params, { page: target }, { defaults });
    return anchorId ? `${href}#${anchorId}` : href;
  };

  const linkClass = (active: boolean) =>
    [
      "inline-flex h-10 min-w-10 items-center justify-center rounded-full px-3 text-xs font-semibold transition-colors",
      active
        ? "bg-ink text-surface christmas:bg-white christmas:text-[#b3122a]"
        : "border border-border bg-surface text-ink hover:border-ink/30",
    ].join(" ");

  const disabledClass =
    "inline-flex h-10 min-w-10 items-center justify-center rounded-full border border-border bg-surface px-3 text-xs font-semibold text-muted opacity-50";

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-1.5">
      {page > 1 ? (
        <Link
          href={hrefFor(page - 1)}
          aria-label="Previous page"
          className={linkClass(false)}
        >
          <ArrowLeftIcon width={14} height={14} />
          <span className="ml-1 hidden sm:inline">Prev</span>
        </Link>
      ) : (
        <span aria-disabled="true" className={disabledClass}>
          <ArrowLeftIcon width={14} height={14} />
          <span className="ml-1 hidden sm:inline">Prev</span>
        </span>
      )}

      {pageWindow(page, totalPages).map((item: PageWindowItem, index) => {
        if (item === "ellipsis") {
          return (
            <span
              key={`ellipsis-${index}`}
              aria-hidden="true"
              className="inline-flex h-10 min-w-8 items-center justify-center text-xs text-muted"
            >
              …
            </span>
          );
        }
        const active = item === page;
        return (
          <Link
            key={item}
            href={hrefFor(item)}
            aria-current={active ? "page" : undefined}
            aria-label={active ? `Page ${item}, current page` : `Go to page ${item}`}
            className={linkClass(active)}
          >
            {item}
          </Link>
        );
      })}

      {page < totalPages ? (
        <Link
          href={hrefFor(page + 1)}
          aria-label="Next page"
          className={linkClass(false)}
        >
          <span className="mr-1 hidden sm:inline">Next</span>
          <ArrowRightIcon width={14} height={14} />
        </Link>
      ) : (
        <span aria-disabled="true" className={disabledClass}>
          <span className="mr-1 hidden sm:inline">Next</span>
          <ArrowRightIcon width={14} height={14} />
        </span>
      )}
    </nav>
  );
}
