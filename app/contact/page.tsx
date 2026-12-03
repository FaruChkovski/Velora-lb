import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { ClockIcon, MailIcon, MapPinIcon, WhatsAppIcon } from "@/components/icons";
import { WHATSAPP_URL, LOCATION_URL } from "@/lib/social";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Questions about a frame, sizing or an order? Reach the Velora team in Tripoli — we answer every message within one business day.",
};

const DETAILS = [
  {
    icon: MailIcon,
    label: "Email",
    value: "hello@velora-lb.com",
    href: "mailto:hello@velora-lb.com",
  },
  {
    icon: MapPinIcon,
    label: "Studio",
    value: "Tripoli, Lebanon",
    href: LOCATION_URL,
  },
  {
    icon: WhatsAppIcon,
    label: "WhatsApp",
    value: "+961 3 263 495",
    href: WHATSAPP_URL,
  },
  {
    icon: ClockIcon,
    label: "Hours",
    value: "Mon–Sat · 10:00–19:00",
  },
];

export default function ContactPage() {
  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      <section className="mx-auto max-w-7xl px-4 pb-12 pt-12 sm:px-6 lg:px-8 lg:pb-16 lg:pt-16">
        <p className="eyebrow">Contact</p>
        <h1 className="mt-4 max-w-2xl font-display text-5xl leading-[0.94] text-ink sm:text-6xl">
          Let&apos;s find your <em className="text-accent">pair.</em>
        </h1>
        <p className="mt-6 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
          Questions about sizing, lens tints or an order? Send us a note — a
          real person on the Velora team will get back to you.
        </p>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-4 pb-20 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12 lg:px-8">
        <div className="space-y-4">
          {DETAILS.map(({ icon: Icon, label, value, href }) => (
            <div
              key={label}
              className="flex items-start gap-4 rounded-2xl border border-border bg-surface p-5"
            >
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-background-alt text-ink">
                <Icon width={19} height={19} />
              </span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
                  {label}
                </p>
                {href ? (
                  <a
                    href={href}
                    className="mt-1 block text-sm font-medium text-ink underline decoration-border-strong decoration-2 underline-offset-4 transition-colors hover:text-accent"
                  >
                    {value}
                  </a>
                ) : (
                  <p className="mt-1 text-sm font-medium text-ink">{value}</p>
                )}
              </div>
            </div>
          ))}

          <div className="rounded-2xl bg-hero p-6 text-hero-foreground">
            <p className="font-display text-2xl">Ordering for a group?</p>
            <p className="mt-2 text-sm leading-relaxed text-hero-foreground/70">
              We offer small-batch gifting and studio collaborations. Mention
              &ldquo;wholesale&rdquo; in your note and we&apos;ll send the details.
            </p>
          </div>
        </div>

        <ContactForm />
      </section>
    </main>
  );
}
