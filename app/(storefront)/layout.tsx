import { CartDrawer } from "@/components/CartDrawer";
import { CartProvider } from "@/components/CartProvider";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { Snowfall } from "@/components/Snowfall";
import { WishlistProvider } from "@/components/WishlistProvider";
import { getStoreSettings } from "@/lib/catalog";

/** Storefront chrome only — /admin gets its own shell (see app/admin/layout). */
export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getStoreSettings();

  return (
    <CartProvider>
      <WishlistProvider>
        <Navbar announcementText={settings.announcementText} />
        <Snowfall />
        {children}
        <Footer />
        <CartDrawer />
      </WishlistProvider>
    </CartProvider>
  );
}
