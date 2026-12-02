"use client";

import { useState } from "react";
import { QuickViewModal } from "@/components/QuickViewModal";
import { ArrowUpRightIcon } from "@/components/icons";
import type { Product } from "@/lib/products";

export function ShowMoreButton({
  product,
  compact = false,
}: {
  product: Product;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={[
          "inline-flex w-full items-center justify-center gap-1.5 rounded-full",
          "border border-ink/15 bg-transparent font-semibold text-ink",
          "transition-all duration-200 hover:border-ink hover:bg-ink hover:text-surface active:scale-[0.98]",
          "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
          compact
            ? "px-3 py-2.5 text-[11px] uppercase tracking-[0.14em]"
            : "px-5 py-3.5 text-sm",
        ].join(" ")}
      >
        Quick view
        <ArrowUpRightIcon width={compact ? 13 : 16} height={compact ? 13 : 16} />
      </button>

      {open && <QuickViewModal product={product} onClose={() => setOpen(false)} />}
    </>
  );
}
