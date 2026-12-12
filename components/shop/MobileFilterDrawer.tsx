"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { CloseIcon, FilterIcon } from "@/components/icons";
import { useFocusTrap, useScrollLock } from "@/components/useOverlay";

/**
 * Mobile filters drawer following the CartDrawer pattern (backdrop,
 * Escape-close via focus trap, scroll lock, focus restore). Children are
 * the server-rendered FilterPanel, mounted only while open.
 */
export function MobileFilterDrawer({
  activeCount,
  children,
}: {
  activeCount: number;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const close = useCallback(() => setOpen(false), []);

  useScrollLock(open);
  useFocusTrap(panelRef, open, close);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="relative inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-ink transition-colors hover:border-ink/30 lg:hidden"
      >
        <FilterIcon width={15} height={15} />
        Filters
        {activeCount > 0 ? (
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-semibold text-surface">
            {activeCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <>
          <div
            aria-hidden="true"
            onClick={close}
            className="fixed inset-0 z-[70] bg-ink/40 backdrop-blur-[3px] lg:hidden"
          />
          <aside
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="shop-filter-drawer-title"
            className="fixed inset-y-0 left-0 z-[80] flex w-[min(100vw,22rem)] flex-col border-r border-border bg-surface shadow-2xl lg:hidden"
          >
            <header className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2
                id="shop-filter-drawer-title"
                className="font-display text-2xl text-ink"
              >
                Filters
              </h2>
              <button
                type="button"
                onClick={close}
                aria-label="Close filters"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-ink transition-colors hover:bg-ink hover:text-surface"
              >
                <CloseIcon width={18} height={18} />
              </button>
            </header>
            <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
          </aside>
        </>
      ) : null}
    </>
  );
}
