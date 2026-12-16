"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { clearFirebaseClientSession } from "@/lib/firebase";
import {
  ChevronDownIcon,
  ExternalIcon,
  HamburgerIcon,
  LogoutIcon,
  PlusIcon,
} from "@/components/icons";
import { GlobalSearch } from "@/components/admin/GlobalSearch";

type AdminIdentity = { name: string | null; email: string | null; image: string | null };

function useClickOutside(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);
  return ref;
}

function AddProductMenu() {
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(() => setOpen(false));
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-surface transition-colors hover:bg-ink-strong"
      >
        <PlusIcon width={14} height={14} />
        <span className="hidden sm:inline">Add Product</span>
        <span className="sm:hidden">Add</span>
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-48 rounded-2xl border border-border bg-surface p-2 shadow-xl"
        >
          <Link
            href="/admin/products/frames?new=1"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block rounded-xl px-3 py-2.5 text-sm text-ink hover:bg-background-alt"
          >
            New frame
          </Link>
          <Link
            href="/admin/products/lens-care?new=1"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block rounded-xl px-3 py-2.5 text-sm text-ink hover:bg-background-alt"
          >
            New lens care
          </Link>
        </div>
      ) : null}
    </div>
  );
}

function ProfileMenu({ user }: { user: AdminIdentity }) {
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(() => setOpen(false));
  const router = useRouter();
  const label = user.name ?? user.email ?? "Admin";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${label}`}
        className="inline-flex items-center gap-2 rounded-full border border-border bg-surface py-1.5 pl-1.5 pr-3 text-sm font-medium text-ink transition-colors hover:bg-background-alt"
      >
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.image} alt="" width={28} height={28} className="h-7 w-7 rounded-full object-cover" />
        ) : (
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-ink text-xs font-semibold text-surface">
            {label.slice(0, 1).toUpperCase()}
          </span>
        )}
        <span className="hidden max-w-32 truncate md:inline">{label}</span>
        <ChevronDownIcon width={14} height={14} className="text-muted" />
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-border bg-surface p-2 shadow-xl"
        >
          <div className="px-3 py-2">
            <p className="truncate text-sm font-semibold text-ink">{label}</p>
            {user.email ? <p className="truncate text-xs text-muted">{user.email}</p> : null}
          </div>
          <Link
            href="/"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-ink hover:bg-background-alt"
          >
            <ExternalIcon width={15} height={15} /> View storefront
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() =>
              void clearFirebaseClientSession()
                .then(() => signOut({ callbackUrl: "/" }))
                .then(() => router.refresh())
            }
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-ink hover:bg-background-alt"
          >
            <LogoutIcon width={15} height={15} /> Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function AdminHeader({
  user,
  onOpenMobileNav,
}: {
  user: AdminIdentity;
  onOpenMobileNav: () => void;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/80 backdrop-blur">
      <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open admin navigation"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-ink lg:hidden"
        >
          <HamburgerIcon width={18} height={18} />
        </button>
        <GlobalSearch />
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <AddProductMenu />
          <ProfileMenu user={user} />
        </div>
      </div>
    </header>
  );
}
