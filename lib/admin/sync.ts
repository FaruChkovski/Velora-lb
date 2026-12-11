import type { Prisma } from "@prisma/client";

/**
 * Denormalized Product.priceCents/stockQty are caches derived from variants.
 * Every mutation path (import, variant CRUD, stock edit, order create) must
 * call this single helper inside its transaction, or admin low-stock /
 * overview queries drift from variant reality.
 */
export type TxClient = Prisma.TransactionClient;

/** A variant is purchasable when active and (not stock-tracked or in stock). */
export function isPurchasableVariant(v: {
  isActive: boolean;
  trackStock: boolean;
  stockQty: number;
}): boolean {
  return v.isActive && (!v.trackStock || v.stockQty > 0);
}

export async function syncProductDerived(
  productId: string,
  tx: TxClient,
): Promise<void> {
  const variants = await tx.productVariant.findMany({
    where: { productId },
    select: { priceCents: true, stockQty: true, isActive: true, trackStock: true },
  });
  const active = variants.filter((v) => v.isActive);
  const purchasable = active.filter((v) => isPurchasableVariant(v));
  const pricePool = purchasable.length > 0 ? purchasable : active;
  const priceCents =
    pricePool.length > 0 ? Math.min(...pricePool.map((v) => v.priceCents)) : 0;
  const stockQty = active.reduce((sum, v) => sum + v.stockQty, 0);
  await tx.product.update({
    where: { id: productId },
    data: { priceCents, stockQty },
  });
}
