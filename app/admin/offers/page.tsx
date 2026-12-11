import { connection } from "next/server";
import type { Metadata } from "next";
import { getProducts, getSettings } from "@/lib/admin/queries";
import { StorefrontSettingsForm } from "@/components/admin/StorefrontSettingsForm";

export const instant = false;

export const metadata: Metadata = { title: "Offers & Storefront" };

export default async function AdminOffersPage() {
  await connection();
  const [settings, frames] = await Promise.all([getSettings(), getProducts("frames")]);
  const activeFrames = frames.filter((f) => f.isActive);

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">Storefront</p>
        <h1 className="mt-2 font-display text-4xl leading-none text-ink sm:text-5xl">Offers &amp; Storefront</h1>
        <p className="mt-2 text-sm text-muted">
          Edit the announcement bar, homepage offers copy and hero featured frames. Changes go live
          on save.
        </p>
      </header>

      <StorefrontSettingsForm settings={settings} frames={activeFrames} />
    </div>
  );
}
