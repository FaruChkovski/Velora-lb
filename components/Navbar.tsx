"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { useCart } from "@/components/CartProvider";
import {
  ArrowUpRightIcon,
  CartIcon,
  CloseIcon,
  FacebookIcon,
  HamburgerIcon,
  HeartIcon,
  InstagramIcon,
  TikTokIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { useFocusTrap, useScrollLock } from "@/components/useOverlay";
import { SignInButton } from "@/components/SignInButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LOGO_IMAGE } from "@/lib/assets";
import { SOCIAL_LINKS, type SocialIcon } from "@/lib/social";
import { useWishlistCount } from "@/lib/wishlist-store";

const SOCIAL_ICONS: Record<SocialIcon, typeof InstagramIcon> = {
  instagram: InstagramIcon,
  facebook: FacebookIcon,
  tiktok: TikTokIcon,
  whatsapp: WhatsAppIcon,
};

type NavLink = { href: string; label: string };

const NAV_LINKS: NavLink[] = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Shop" },
  { href: "/new-arrivals", label: "New Arrivals" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function Navbar({
  announcementText = "Complimentary shipping over $75 · 30-day returns",
}: {
  announcementText?: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { count, openCart } = useCart();
  const savedCount = useWishlistCount();
  const pathname = usePathname();
  const drawerRef = useRef<HTMLElement>(null);

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useScrollLock(menuOpen);
  useFocusTrap(drawerRef, menuOpen, closeMenu);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <>
      <div className="bg-ribbon px-4 py-2.5 text-center text-[11px] font-medium uppercase tracking-[0.2em] text-hero-foreground/85 sm:text-xs">
        {announcementText}
      </div>

      <header className="sticky top-0 z-50 border-b border-hero-foreground/10 bg-hero christmas:border-[#d4a24c]/30">
        <nav
          aria-label="Primary"
          className="mx-auto flex h-24 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8"
        >
          <Link
            href="/"
            aria-label="Velora home"
            className="group inline-flex items-center gap-3 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-hero-foreground"
          >
            <Image
              src={LOGO_IMAGE}
              alt=""
              width={80}
              height={80}
              loading="eager"
              className="h-12 w-12 rounded-full object-cover ring-1 ring-hero-foreground/20 transition-transform duration-300 group-hover:-rotate-6 christmas:ring-[#d4a24c]/50"
            />
            <span className="flex flex-col">
              <span className="text-[15px] font-semibold uppercase leading-none tracking-[0.32em] text-hero-foreground">
                Velora
              </span>
              <span className="mt-1 hidden text-[10px] uppercase leading-none tracking-[0.34em] text-hero-foreground/60 sm:block">
                Eyewear
              </span>
            </span>
          </Link>

          <ul className="hidden items-center gap-8 lg:flex">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={[
                      "relative py-2 text-xs font-semibold uppercase tracking-[0.18em] transition-colors",
                      active ? "text-hero-foreground" : "text-hero-foreground/60 hover:text-hero-foreground",
                      "after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-hero-foreground after:transition-transform after:duration-300 hover:after:scale-x-100 christmas:after:bg-[#e8c37a]",
                      active ? "after:scale-x-100" : "",
                    ].join(" ")}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <SignInButton />
            <Link
              href="/wishlist"
              aria-label={
                savedCount > 0
                  ? `Wishlist, ${savedCount} ${savedCount === 1 ? "item" : "items"} saved`
                  : "Wishlist"
              }
              className="relative hidden h-11 w-11 items-center justify-center rounded-full border border-hero-foreground/20 bg-hero-foreground/5 text-hero-foreground transition-colors hover:bg-hero-foreground hover:text-hero focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-foreground sm:inline-flex"
            >
              <HeartIcon width={20} height={20} />
              {savedCount > 0 ? (
                <span
                  key={savedCount}
                  aria-hidden="true"
                  className="animate-count-pop absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-hero"
                >
                  {savedCount}
                </span>
              ) : null}
            </Link>
            <button
              type="button"
              onClick={openCart}
              aria-label={
                count === 0
                  ? "Open cart, empty"
                  : `Open cart, ${count} ${count === 1 ? "item" : "items"}`
              }
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-hero-foreground/20 bg-hero-foreground/5 text-hero-foreground transition-colors hover:bg-hero-foreground hover:text-hero focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-foreground"
            >
              <CartIcon width={21} height={21} />
              {count > 0 ? (
                <span
                  key={count}
                  aria-hidden="true"
                  className="animate-count-pop absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-hero"
                >
                  {count}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              onClick={() => setMenuOpen(true)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-hero-foreground/20 bg-hero-foreground/5 text-hero-foreground transition-colors hover:bg-hero-foreground hover:text-hero focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-foreground lg:hidden"
            >
              <HamburgerIcon width={21} height={21} />
            </button>
          </div>
        </nav>
      </header>

      <div
        aria-hidden="true"
        onClick={closeMenu}
        className={[
          "fixed inset-0 z-[60] bg-ink/40 backdrop-blur-[3px] transition-opacity duration-300 lg:hidden",
          menuOpen ? "opacity-100" : "pointer-events-none opacity-0",
        ].join(" ")}
      />

      <aside
        ref={drawerRef}
        id="site-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Site navigation"
        aria-hidden={!menuOpen}
        inert={!menuOpen}
        className={[
          "fixed inset-y-0 right-0 z-[65] flex w-[min(88vw,24rem)] flex-col bg-background shadow-2xl",
          "transition-transform duration-300 ease-out lg:hidden",
          menuOpen ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <span className="flex items-center gap-3">
            <Image
              src={LOGO_IMAGE}
              alt=""
              width={64}
              height={64}
              className="h-9 w-9 rounded-full object-cover ring-1 ring-ink/10"
            />
            <span className="text-xs font-semibold uppercase tracking-[0.3em] text-ink">
              Velora
            </span>
          </span>
          <button
            type="button"
            aria-label="Close menu"
            onClick={closeMenu}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-ink transition-colors hover:bg-ink hover:text-surface"
          >
            <CloseIcon width={18} height={18} />
          </button>
        </div>

        <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-5 py-6">
          <ul className="flex flex-col">
            {NAV_LINKS.map((link, index) => (
              <li key={link.href} className="border-b border-border/70">
                <Link
                  href={link.href}
                  onClick={closeMenu}
                  aria-current={isActive(link.href) ? "page" : undefined}
                  className="group flex items-baseline justify-between py-4"
                >
                  <span className="font-display text-3xl leading-none text-ink transition-colors group-hover:text-accent">
                    {link.label}
                  </span>
                  <span className="text-[10px] font-medium tracking-[0.2em] text-muted">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <Link
            href="/wishlist"
            onClick={closeMenu}
            aria-current={isActive("/wishlist") ? "page" : undefined}
            className="mt-6 inline-flex w-full items-center justify-between rounded-full border border-border bg-surface px-5 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:border-ink/40"
          >
            <span className="inline-flex items-center gap-2">
              <HeartIcon width={16} height={16} />
              Wishlist
            </span>
            {savedCount > 0 ? (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold leading-none text-white">
                {savedCount}
              </span>
            ) : null}
          </Link>

          <Link
            href="/products"
            onClick={closeMenu}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-surface christmas:bg-white christmas:text-[#b3122a] christmas:hover:bg-[#f3e8da] christmas:hover:text-[#8f0d1e]"
          >
            Shop all frames
            <ArrowUpRightIcon width={15} height={15} />
          </Link>
        </nav>

        <div className="border-t border-border px-5 py-5">
          <p className="text-[10px] uppercase tracking-[0.2em] text-muted">Say hello</p>
          <a
            href="mailto:hello@velora-lb.com"
            className="mt-1 block text-sm font-medium text-ink hover:text-accent"
          >
            hello@velora-lb.com
          </a>
          <div className="mt-4 flex items-center gap-2">
            {SOCIAL_LINKS.map(({ label, href, icon, color }) => {
              const Icon = SOCIAL_ICONS[icon];
              return (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={`Velora on ${label}`}
                  style={{ ["--brand" as string]: color }}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-[color:var(--brand)] text-white transition-colors hover:bg-transparent hover:text-[color:var(--brand)]"
                >
                  <Icon width={16} height={16} />
                </a>
              );
            })}
          </div>
          <span className="mt-3 block text-[11px] text-muted">Tripoli · Worldwide shipping</span>
        </div>
      </aside>
    </>
  );
}
