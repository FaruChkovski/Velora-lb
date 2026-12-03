import Link from "next/link";
import {
  ArrowUpRightIcon,
  FacebookIcon,
  InstagramIcon,
  TikTokIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { LOGO_IMAGE } from "@/lib/assets";
import { SOCIAL_LINKS, LOCATION_URL, type SocialIcon } from "@/lib/social";
import Image from "next/image";

const SOCIAL_ICONS: Record<SocialIcon, typeof InstagramIcon> = {
  instagram: InstagramIcon,
  facebook: FacebookIcon,
  tiktok: TikTokIcon,
  whatsapp: WhatsAppIcon,
};

const SHOP_LINKS = [
  { href: "/products", label: "All frames" },
  { href: "/new-arrivals", label: "New arrivals" },
  { href: "/products/p1", label: "Featured: No. 01" },
];

const COMPANY_LINKS = [
  { href: "/about", label: "Our story" },
  { href: "/contact", label: "Contact" },
];

export function Footer() {
  return (
    <footer className="border-t border-border bg-background-alt">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.1fr] lg:px-8">
        <div>
          <Link href="/" className="inline-flex items-center gap-3" aria-label="Velora home">
            <Image
              src={LOGO_IMAGE}
              alt=""
              width={64}
              height={64}
              className="h-10 w-10 rounded-full object-cover ring-1 ring-ink/10"
            />
            <span className="text-xs font-semibold uppercase tracking-[0.3em] text-ink">
              Velora
            </span>
          </Link>
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted">
            Considered acetate eyewear, finished by hand in small batches. Made
            for the long light.
          </p>
          <div className="mt-5 flex items-center gap-2">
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
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-strong/60 bg-[color:var(--brand)] text-white transition-colors hover:bg-transparent hover:text-[color:var(--brand)]"
                >
                  <Icon width={16} height={16} />
                </a>
              );
            })}
          </div>
        </div>

        <nav aria-label="Shop">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.22em] text-ink">
            Shop
          </h2>
          <ul className="mt-4 space-y-2.5">
            {SHOP_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm text-muted transition-colors hover:text-ink"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Company">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.22em] text-ink">
            House
          </h2>
          <ul className="mt-4 space-y-2.5">
            {COMPANY_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm text-muted transition-colors hover:text-ink"
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <a
                href="mailto:hello@velora-lb.com"
                className="inline-flex items-center gap-1 text-sm text-muted transition-colors hover:text-ink"
              >
                Email us
                <ArrowUpRightIcon width={13} height={13} />
              </a>
            </li>
          </ul>
        </nav>

        <div>
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.22em] text-ink">
            Visit
          </h2>
          <address className="mt-4 space-y-1 text-sm not-italic leading-relaxed text-muted">
            <p>Studio &amp; showroom</p>
            <a
              href={LOCATION_URL}
              target="_blank"
              rel="noreferrer noopener"
              className="block underline decoration-border-strong decoration-2 underline-offset-4 transition-colors hover:text-accent"
            >
              Tripoli, Lebanon
            </a>
            <p>Mon–Sat · 10:00–19:00</p>
          </address>
          <a
            href="mailto:hello@velora-lb.com"
            className="mt-4 inline-block text-sm font-medium text-ink underline decoration-border-strong decoration-2 underline-offset-4 transition-colors hover:text-accent"
          >
            hello@velora-lb.com
          </a>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-[11px] text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>© Velora Eyewear. All rights reserved.</p>
          <p className="uppercase tracking-[0.18em]">Where style meets the sun</p>
        </div>
      </div>
    </footer>
  );
}
