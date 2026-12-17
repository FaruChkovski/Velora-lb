"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { mapDbProduct } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { isExpired, isExpiringSoon } from "@/lib/products";
import {
  toggleWishlistSchema,
} from "@/lib/validation/wishlist";
import type {
  WishlistIdsResult,
  WishlistItem,
  WishlistResult,
  WishlistToggleResult,
} from "@/lib/wishlist";

const UNAUTHENTICATED_MESSAGE = "Please sign in to save items to your wishlist.";
const GENERIC_ERROR_MESSAGE =
  "We couldn't update your wishlist right now. Please try again.";

async function getSessionUserId(): Promise<string | null> {
  try {
    const session = await auth();
    const id = session?.user?.id;
    return typeof id === "string" && id.length > 0 ? id : null;
  } catch {
    return null;
  }
}

function prismaErrorCode(error: unknown): string | null {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : null;
  }
  return null;
}

/**
 * Toggle a product in the signed-in user's wishlist. Adds it when absent,
 * removes it when present. The unique `(userId, productId)` constraint keeps
 * concurrent adds idempotent.
 */
export async function toggleWishlist(
  itemId: string,
): Promise<WishlistToggleResult> {
  const userId = await getSessionUserId();
  if (!userId) {
    return { ok: false, code: "UNAUTHENTICATED", error: UNAUTHENTICATED_MESSAGE };
  }

  const parsed = toggleWishlistSchema.safeParse({ itemId });
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION",
      error: parsed.error.issues[0]?.message ?? "Invalid product.",
    };
  }
  const productId = parsed.data.itemId;

  try {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, isActive: true },
    });
    if (!product || !product.isActive) {
      return {
        ok: false,
        code: "NOT_FOUND",
        error: "This item is no longer available.",
      };
    }

    const existing = await prisma.wishlist.findUnique({
      where: { userId_productId: { userId, productId } },
      select: { id: true },
    });

    if (existing) {
      await prisma.wishlist.deleteMany({ where: { id: existing.id } });
      revalidatePath("/wishlist");
      return { ok: true, wishlisted: false };
    }

    try {
      await prisma.wishlist.create({ data: { userId, productId } });
    } catch (error) {
      const code = prismaErrorCode(error);
      if (code === "P2002") {
        // A concurrent request already added it — idempotent success.
        revalidatePath("/wishlist");
        return { ok: true, wishlisted: true };
      }
      if (code === "P2003") {
        // User or product was deleted between the checks and the insert.
        return {
          ok: false,
          code: "NOT_FOUND",
          error: "This item is no longer available.",
        };
      }
      throw error;
    }

    revalidatePath("/wishlist");
    return { ok: true, wishlisted: true };
  } catch (error) {
    console.error("[wishlist] toggleWishlist failed:", error);
    return { ok: false, code: "ERROR", error: GENERIC_ERROR_MESSAGE };
  }
}

/** Wishlisted product ids for the current user (used to hydrate heart icons). */
export async function getUserWishlistIds(): Promise<WishlistIdsResult> {
  const userId = await getSessionUserId();
  if (!userId) {
    return { ok: false, code: "UNAUTHENTICATED", error: UNAUTHENTICATED_MESSAGE };
  }

  try {
    const rows = await prisma.wishlist.findMany({
      where: { userId, product: { isActive: true } },
      select: { productId: true },
    });
    return { ok: true, ids: rows.map((row) => row.productId) };
  } catch (error) {
    console.error("[wishlist] getUserWishlistIds failed:", error);
    return { ok: false, code: "ERROR", error: GENERIC_ERROR_MESSAGE };
  }
}

/**
 * All wishlisted products for the current user, newest first, mapped to the
 * storefront `Product` DTO. Inactive and expired items are hidden so the page
 * only links to products that still resolve.
 */
export async function getUserWishlist(): Promise<WishlistResult> {
  const userId = await getSessionUserId();
  if (!userId) {
    return { ok: false, code: "UNAUTHENTICATED", error: UNAUTHENTICATED_MESSAGE };
  }

  try {
    const rows = await prisma.wishlist.findMany({
      where: { userId, product: { isActive: true } },
      orderBy: { createdAt: "desc" },
      include: {
        product: {
          include: {
            variants: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] },
          },
        },
      },
    });

    const now = new Date();
    const items: WishlistItem[] = [];
    for (const row of rows) {
      const product = mapDbProduct(row.product);
      if (isExpired(product, now)) continue;
      items.push({
        id: row.id,
        productId: row.productId,
        createdAt: row.createdAt.toISOString(),
        product: {
          ...product,
          expiringSoon: isExpiringSoon(product, now),
        },
      });
    }

    return { ok: true, items };
  } catch (error) {
    console.error("[wishlist] getUserWishlist failed:", error);
    return { ok: false, code: "ERROR", error: GENERIC_ERROR_MESSAGE };
  }
}
