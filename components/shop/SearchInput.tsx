"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CloseIcon, SearchIcon } from "@/components/icons";
import { buildHref } from "@/lib/pagination";

/**
 * Debounced (300ms) server search. Local state mirrors the URL `q` prop;
 * external changes (clear-all links, chips) sync in when the input is not
 * focused so typing never loses focus or caret position.
 */
export function SearchInput({
  basePath,
  initialQ,
  currentParams,
  defaults,
}: {
  basePath: string;
  initialQ: string;
  currentParams: Record<string, string>;
  defaults?: Record<string, string>;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initialQ);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (
      initialQ !== value &&
      document.activeElement !== inputRef.current
    ) {
      setValue(initialQ);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQ]);

  useEffect(() => {
    if (value === initialQ) return;
    const timer = setTimeout(() => {
      const href = buildHref(
        basePath,
        currentParams,
        { q: value.trim() || null },
        { defaults },
      );
      router.replace(href, { scroll: false });
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className="relative flex-1">
      <SearchIcon
        width={17}
        height={17}
        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
      />
      <label htmlFor="product-search" className="sr-only">
        Search products
      </label>
      <input
        ref={inputRef}
        id="product-search"
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Search products by name…"
        className="w-full rounded-full border border-transparent bg-background py-3 pl-11 pr-10 text-sm text-ink outline-none transition-colors placeholder:text-muted/80 focus:border-ink/20 focus:bg-surface [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          onClick={() => setValue("")}
          aria-label="Clear search"
          className="absolute right-3 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-background-alt hover:text-ink"
        >
          <CloseIcon width={14} height={14} />
        </button>
      ) : null}
    </div>
  );
}
