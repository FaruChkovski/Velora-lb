"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { AlertIcon, ArrowRightIcon } from "@/components/icons";
import { toast } from "@/lib/toast";

export function ResetLinkError({
  message,
  toastMessage,
}: {
  message: string;
  /** Fired once as an error toast when this state is reached. */
  toastMessage?: string;
}) {
  const notified = useRef(false);

  useEffect(() => {
    if (!toastMessage || notified.current) return;
    notified.current = true;
    toast.error(toastMessage);
  }, [toastMessage]);

  return (
    <div className="mt-6">
      <div
        role="alert"
        className="flex items-start gap-3 rounded-2xl bg-accent-soft px-4 py-4 text-accent"
      >
        <AlertIcon width={18} height={18} className="mt-0.5 shrink-0" />
        <p className="text-sm leading-relaxed">{message}</p>
      </div>

      <div className="mt-6 flex flex-col gap-3">
        <Link
          href="/forgot-password"
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-surface transition-colors hover:bg-ink-strong"
        >
          Request a new link
          <ArrowRightIcon width={14} height={14} />
        </Link>
        <Link
          href="/login"
          className="inline-flex w-full items-center justify-center rounded-full border border-border bg-background px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-ink transition-colors hover:border-ink/40"
        >
          Back to sign in
        </Link>
      </div>
    </div>
  );
}
