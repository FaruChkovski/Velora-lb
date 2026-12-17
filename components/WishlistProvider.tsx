"use client";

import { useEffect, type ReactNode } from "react";
import { useSession } from "next-auth/react";
import { getUserWishlistIds } from "@/lib/wishlist-actions";
import { useWishlistStore } from "@/lib/wishlist-store";

/**
 * Keeps the client wishlist store in sync with the signed-in user so static
 * storefront pages (product cards, product detail) can show accurate hearts
 * without reading the session on the server.
 */
export function WishlistProvider({ children }: { children: ReactNode }) {
  const { status, data: session } = useSession();
  const userId = session?.user?.id ?? null;

  useEffect(() => {
    if (status === "unauthenticated") {
      useWishlistStore.getState().clear();
      return;
    }
    if (status !== "authenticated" || !userId) return;

    let cancelled = false;
    getUserWishlistIds()
      .then((result) => {
        if (cancelled || !result.ok) return;
        useWishlistStore.getState().setAll(result.ids);
      })
      .catch(() => {
        // Network/server action failure: keep whatever local state we have.
      });

    return () => {
      cancelled = true;
    };
  }, [status, userId]);

  return <>{children}</>;
}
