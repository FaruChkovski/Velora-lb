"use client";

import { AlertIcon, CheckIcon, CloseIcon } from "@/components/icons";
import { useToastStore, type ToastVariant } from "@/lib/toast";

const VARIANT_STYLES: Record<ToastVariant, string> = {
  success:
    "border-ink/10 bg-ink text-surface christmas:border-white/20 christmas:bg-white christmas:text-[#b3122a]",
  error:
    "border-accent/30 bg-accent text-white christmas:border-[#ffd9cf]/40 christmas:bg-[#ff5a45] christmas:text-[#2b0810]",
  info: "border-border bg-surface text-ink",
};

export function Toaster() {
  const toasts = useToastStore((state) => state.toasts);
  const dismiss = useToastStore((state) => state.dismiss);

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-[120] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:items-end sm:px-6"
    >
      {toasts.map((item) => (
        <div
          key={item.id}
          role={item.variant === "error" ? "alert" : "status"}
          className={[
            "animate-toast-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-xl shadow-ink/15",
            VARIANT_STYLES[item.variant],
          ].join(" ")}
        >
          <span className="mt-0.5 shrink-0" aria-hidden="true">
            {item.variant === "success" ? (
              <CheckIcon width={16} height={16} />
            ) : item.variant === "error" ? (
              <AlertIcon width={16} height={16} />
            ) : (
              <span className="block h-2 w-2 rounded-full bg-current" />
            )}
          </span>
          <p className="flex-1 text-sm font-medium leading-snug">{item.message}</p>
          <button
            type="button"
            onClick={() => dismiss(item.id)}
            aria-label="Dismiss notification"
            className="shrink-0 rounded-full p-0.5 opacity-70 transition-opacity hover:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
          >
            <CloseIcon width={15} height={15} />
          </button>
        </div>
      ))}
    </div>
  );
}
