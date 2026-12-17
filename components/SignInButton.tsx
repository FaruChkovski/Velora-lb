"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { signOut, useSession } from "next-auth/react";
import { AuthPanel } from "@/components/AuthPanel";
import { CloseIcon, UserIcon } from "@/components/icons";
import { clearFirebaseClientSession } from "@/lib/firebase";
import { useFocusTrap, useScrollLock } from "@/components/useOverlay";

export function SignInButton() {
  const { data: session, status } = useSession();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);
  useScrollLock(open);
  useFocusTrap(panelRef, open, close);

  async function handleSignOut() {
    await clearFirebaseClientSession();
    await signOut({ callbackUrl: "/" });
  }

  if (status !== "loading" && session?.user) {
    const isAdmin = session.user.role === "ADMIN";
    return (
      <span className="inline-flex items-center gap-2">
        {isAdmin ? (
          <Link
            href="/admin"
            className="hidden h-11 items-center rounded-full border border-hero-foreground/20 bg-hero-foreground/5 px-4 text-xs font-semibold uppercase tracking-[0.12em] text-hero-foreground transition-colors hover:bg-hero-foreground hover:text-hero lg:inline-flex"
          >
            Admin
          </Link>
        ) : null}
        <button
          type="button"
          onClick={() => void handleSignOut()}
          aria-label={`Sign out ${session.user.name ?? session.user.email ?? ""}`}
          className="inline-flex h-11 items-center gap-2 rounded-full border border-hero-foreground/20 bg-hero-foreground/5 px-4 text-xs font-semibold uppercase tracking-[0.12em] text-hero-foreground transition-colors hover:bg-hero-foreground hover:text-hero focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-foreground"
        >
          <UserIcon width={18} height={18} />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Sign in or create account"
        className="inline-flex h-11 items-center gap-2 rounded-full border border-hero-foreground/20 bg-hero-foreground/5 px-4 text-xs font-semibold uppercase tracking-[0.12em] text-hero-foreground transition-colors hover:bg-hero-foreground hover:text-hero focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-foreground"
      >
        <UserIcon width={18} height={18} />
        <span className="hidden sm:inline">Sign in</span>
      </button>

      <div
        aria-hidden="true"
        onClick={close}
        className={[
          "fixed inset-0 z-[80] bg-ink/40 backdrop-blur-[3px] transition-opacity duration-300",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        ].join(" ")}
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Sign in to Velora"
        aria-hidden={!open}
        inert={!open}
        className={[
          "fixed inset-0 z-[85] flex items-center justify-center p-4 transition-opacity duration-300",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        ].join(" ")}
      >
        <div className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-[1.75rem] border border-border bg-surface p-6 shadow-2xl sm:p-8">
          <button
            type="button"
            aria-label="Close"
            onClick={close}
            className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-ink transition-colors hover:bg-ink hover:text-surface"
          >
            <CloseIcon width={18} height={18} />
          </button>
          <AuthPanel
            headingLevel="h2"
            onSuccess={close}
            onNavigate={close}
          />
        </div>
      </div>
    </>
  );
}
