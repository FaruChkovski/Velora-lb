"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { CloseIcon } from "@/components/icons";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { SidebarBrand, SidebarNav } from "@/components/admin/AdminSidebar";
import { useFocusTrap, useScrollLock } from "@/components/useOverlay";

type AdminIdentity = { name: string | null; email: string | null; image: string | null };

export function AdminShell({
  user,
  badges,
  children,
}: {
  user: AdminIdentity;
  badges: Record<string, number>;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);

  const closeMobile = useCallback(() => setMobileOpen(false), []);
  useScrollLock(mobileOpen);
  useFocusTrap(drawerRef, mobileOpen, closeMobile);

  return (
    <div className="flex min-h-full flex-1 bg-background">
      {/* Desktop sidebar */}
      <aside
        aria-label="Admin sidebar"
        className={[
          "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-300 lg:flex",
          collapsed ? "w-20" : "w-72",
        ].join(" ")}
      >
        <SidebarBrand collapsed={collapsed} />
        <div className="flex-1 overflow-y-auto">
          <SidebarNav collapsed={collapsed} badges={badges} />
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-expanded={!collapsed}
          className="border-t border-border px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-muted transition-colors hover:text-ink"
        >
          {collapsed ? "Expand" : "Collapse"}
        </button>
      </aside>

      {/* Mobile drawer */}
      <div
        aria-hidden="true"
        onClick={closeMobile}
        className={[
          "fixed inset-0 z-[60] bg-ink/40 backdrop-blur-[3px] transition-opacity duration-300 lg:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0",
        ].join(" ")}
      />
      <aside
        ref={drawerRef}
        id="admin-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Admin navigation"
        aria-hidden={!mobileOpen}
        inert={!mobileOpen}
        className={[
          "fixed inset-y-0 left-0 z-[65] flex w-[min(85vw,19rem)] flex-col bg-surface shadow-2xl",
          "transition-transform duration-300 ease-out lg:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        <div className="flex items-center justify-between">
          <SidebarBrand />
          <button
            type="button"
            aria-label="Close navigation"
            onClick={closeMobile}
            className="mr-3 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-background text-ink"
          >
            <CloseIcon width={16} height={16} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          <SidebarNav badges={badges} onNavigate={closeMobile} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <AdminHeader user={user} onOpenMobileNav={() => setMobileOpen(true)} />
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[80rem] flex-1 px-4 py-8 sm:px-6 lg:px-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
