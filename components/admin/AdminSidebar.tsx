"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BoxIcon,
  DropletIcon,
  GridIcon,
  SunglassesGlyph,
  TagIcon,
  UsersIcon,
} from "@/components/icons";
import { LOGO_IMAGE } from "@/lib/assets";

export type NavItem = {
  href: string;
  label: string;
  icon: typeof GridIcon;
  badge?: number;
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Overview", icon: GridIcon },
  { href: "/admin/orders", label: "Orders", icon: BoxIcon },
  { href: "/admin/products/frames", label: "Catalog — Frames", icon: SunglassesGlyph },
  { href: "/admin/products/lens-care", label: "Catalog — Lens Care", icon: DropletIcon },
  { href: "/admin/customers", label: "Customers", icon: UsersIcon },
  { href: "/admin/offers", label: "Offers & Storefront", icon: TagIcon },
];

function isActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav({
  collapsed = false,
  badges = {},
  onNavigate,
}: {
  collapsed?: boolean;
  badges?: Record<string, number>;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="flex flex-col gap-1 px-3 py-4">
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        const badge = badges[item.href];
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            title={item.label}
            className={[
              "flex items-center gap-3 rounded-full px-3.5 py-2.5 text-sm font-medium transition-colors",
              collapsed ? "justify-center px-2.5" : "",
              active
                ? "bg-ink text-surface"
                : "text-muted hover:bg-background-alt hover:text-ink",
            ].join(" ")}
          >
            <Icon width={19} height={19} className="shrink-0" />
            {!collapsed ? <span className="truncate">{item.label}</span> : null}
            {!collapsed && badge ? (
              <span className="ml-auto rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold leading-none text-surface">
                {badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

export function SidebarBrand({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-3 border-b border-border px-4 py-4">
      <Image
        src={LOGO_IMAGE}
        alt=""
        width={64}
        height={64}
        className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-ink/10"
      />
      {!collapsed ? (
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold uppercase tracking-[0.22em] text-ink">
            Velora Admin
          </span>
          <span className="mt-1 inline-block rounded-full bg-background-alt px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-muted ring-1 ring-border">
            Tripoli Studio · SS26
          </span>
        </span>
      ) : null}
    </div>
  );
}
