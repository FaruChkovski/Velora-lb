"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import type {
  Destination,
  LensType,
  OrderStatus,
  ProductKind,
} from "@prisma/client";
import { requireAdmin } from "@/lib/admin/auth";
import { MAX_PRODUCT_IMAGES } from "@/lib/admin/imageUpload";
import {
  FREE_SHIPPING_THRESHOLD_CENTS,
  SHIPPING_FLAT_CENTS,
} from "@/lib/admin/constants";
import { syncProductDerived, type TxClient } from "@/lib/admin/sync";
import { prisma } from "@/lib/db";
import {
  buildVariantKey,
  parseDescription,
  variantLabel,
} from "@/lib/import/stockCsv";

export type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

function fail(error: string): ActionResult {
  return { ok: false, error };
}

async function guard(): Promise<ActionResult | null> {
  try {
    await requireAdmin();
    return null;
  } catch {
    return fail("You need admin access to do that.");
  }
}

// ---------- Orders ----------

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
): Promise<ActionResult> {
  const denied = await guard();
  if (denied) return denied;

  const valid: OrderStatus[] = [
    "PENDING",
    "CONFIRMED",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
  ];
  if (!valid.includes(status)) return fail("Unknown status.");

  try {
    const updated = await prisma.order.update({
      where: { id: orderId },
      data: { status },
      select: { id: true },
    });
    if (!updated) return fail("Order not found.");
  } catch {
    return fail("Order not found.");
  }

  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  return { ok: true };
}

/** Lines are variant-keyed; `productId` is accepted for back-compat. */
export type CreateOrderItemInput = {
  variantId?: string;
  productId?: string;
  quantity: number;
};

export type CreateOrderInput = {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  destination: Destination;
  notes?: string;
  items: CreateOrderItemInput[];
};

function variantSnapshotLabel(v: {
  size: string | null;
  colorHex: string | null;
  tintCode: string | null;
  colorLabel: string | null;
  sph: { toString(): string } | null;
  cyl: { toString(): string } | null;
  description: string | null;
}): string {
  return variantLabel({
    size: v.size,
    colorHex: v.colorHex,
    tintCode: v.tintCode,
    colorLabel: v.colorLabel,
    sph: v.sph ? v.sph.toString() : null,
    cyl: v.cyl ? v.cyl.toString() : null,
    description: v.description,
  });
}

/**
 * Manual admin order. All money is recomputed server-side from variant
 * prices; variant stock is decremented inside the transaction and each
 * touched product is re-synced via `syncProductDerived`.
 */
export async function createOrder(
  input: CreateOrderInput,
): Promise<ActionResult<{ id: string; code: string }>> {
  const denied = await guard();
  if (denied) return denied as ActionResult<{ id: string; code: string }>;

  const name = input.customerName?.trim();
  const email = input.customerEmail?.trim().toLowerCase();
  const phone = input.customerPhone?.trim();
  if (!name || !email || !phone) {
    return fail("Customer name, email and phone are required.");
  }
  if (!["TRIPOLI", "WORLDWIDE"].includes(input.destination)) {
    return fail("Choose a destination.");
  }
  if (!input.items?.length) return fail("Add at least one item.");

  const variantIds = [
    ...new Set(input.items.map((i) => i.variantId).filter(Boolean) as string[]),
  ];
  const productIds = [
    ...new Set(input.items.map((i) => i.productId).filter(Boolean) as string[]),
  ];
  const [variants, products] = await Promise.all([
    prisma.productVariant.findMany({
      where: { id: { in: variantIds }, product: { isActive: true } },
      include: { product: true },
    }),
    prisma.product.findMany({ where: { id: { in: productIds } } }),
  ]);
  const variantById = new Map(variants.map((v) => [v.id, v]));
  const productById = new Map(products.map((p) => [p.id, p]));

  type ResolvedLine = {
    product: (typeof products)[number];
    variant: (typeof variants)[number] | null;
    qty: number;
  };
  const lines: ResolvedLine[] = [];
  let subtotalCents = 0;
  for (const item of input.items) {
    const qty = Math.max(1, Math.min(99, Math.floor(item.quantity) || 1));
    let variant: (typeof variants)[number] | null =
      (item.variantId ? variantById.get(item.variantId) : undefined) ?? null;
    const product = variant?.product ?? (item.productId ? productById.get(item.productId) : undefined);
    if (!product) return fail("Unknown product or option in order.");
    if (!variant) {
      // Back-compat productId-only line: resolve the default purchasable variant.
      variant =
        (await prisma.productVariant.findFirst({
          where: {
            productId: product.id,
            isActive: true,
            OR: [{ trackStock: false }, { stockQty: { gt: 0 } }],
          },
          orderBy: [{ sortOrder: "asc" }],
          include: { product: true },
        })) ?? null;
      if (!variant) return fail(`${product.name} has no purchasable option.`);
    }
    if (variant.trackStock && qty > variant.stockQty) {
      return fail(`Only ${variant.stockQty} in stock for ${product.name}.`);
    }
    subtotalCents += variant.priceCents * qty;
    lines.push({ product, variant, qty });
  }

  const shippingCents =
    subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS
      ? 0
      : SHIPPING_FLAT_CENTS[input.destination];

  try {
    const count = await prisma.order.count();
    let code = `VL-${1042 + count}`;
    let suffix = count;
    while (await prisma.order.findUnique({ where: { code }, select: { id: true } })) {
      suffix += 1;
      code = `VL-${1042 + suffix}`;
    }

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          code,
          customerName: name,
          customerEmail: email,
          customerPhone: phone,
          destination: input.destination,
          status: "PENDING",
          subtotalCents,
          shippingCents,
          totalCents: subtotalCents + shippingCents,
          notes: input.notes?.trim() || null,
          items: {
            create: lines.map(({ product, variant, qty }) => ({
              productId: product.id,
              variantId: variant!.id,
              variantSnapshot: variantSnapshotLabel(variant!),
              barcodeSnapshot: product.barcode,
              costCentsSnapshot: variant!.finalCostCents,
              nameSnapshot: product.name,
              skuSnapshot: variant!.csvId ?? product.barcode ?? product.id,
              kindSnapshot: product.kind,
              lensType: product.lensType,
              quantity: qty,
              unitPriceCents: variant!.priceCents,
            })),
          },
        },
      });
      const touched = new Set<string>();
      for (const { product, variant, qty } of lines) {
        if (variant!.trackStock) {
          await tx.productVariant.update({
            where: { id: variant!.id },
            data: { stockQty: Math.max(0, variant!.stockQty - qty) },
          });
        }
        touched.add(product.id);
      }
      for (const productId of touched) {
        await syncProductDerived(productId, tx);
      }
      return created;
    });

    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    revalidateTag("catalog", "max");
    return { ok: true, data: { id: order.id, code: order.code } };
  } catch (error) {
    console.error("[admin] createOrder failed", error);
    return fail("Could not create the order. Please try again.");
  }
}

// ---------- Products ----------

export type VariantInput = {
  id?: string;
  csvId?: string | null;
  supplierRef?: string | null;
  description?: string | null;
  audience?: string | null;
  colorLabel?: string | null;
  size?: string | null;
  colorHex?: string | null;
  tintCode?: string | null;
  /** Decimal string or number; validated to -15..+15. */
  sph?: string | number | null;
  cyl?: string | number | null;
  finalCostCents: number;
  priceCents: number;
  stockQty: number;
  trackStock?: boolean;
  isActive?: boolean;
  sortOrder?: number;
};

export type ProductInput = {
  id?: string;
  barcode?: string | null;
  name: string;
  kind: ProductKind;
  priceDollars: number;
  compareAtDollars?: number | null;
  description?: string;
  material?: string | null;
  lensSpec?: string | null;
  lensType?: LensType | null;
  packSize?: string | null;
  expiresAt?: string | null;
  stockQty: number;
  isActive: boolean;
  isFeatured: boolean;
  isNew: boolean;
  sortOrder: number;
  images: string[];
  specs: string[];
  variants?: VariantInput[];
};

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

function normalizeBarcode(v?: string | null): string | null {
  const t = (v ?? "").trim().toUpperCase();
  return t || null;
}

function decimalString(v: string | number | null | undefined): string | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return null;
  return n.toFixed(2);
}

function variantData(v: VariantInput, index: number) {
  const description = v.description?.trim() || null;
  const parsed = parseDescription(description);
  const sph = decimalString(v.sph);
  const cyl = decimalString(v.cyl);
  const size = v.size?.trim() || null;
  const colorHex = v.colorHex?.trim().toLowerCase() || null;
  const tintCode = v.tintCode?.trim() || null;
  return {
    csvId: v.csvId?.trim() || null,
    supplierRef: v.supplierRef?.trim() || null,
    variantKey: buildVariantKey({ size, colorHex, tintCode, sph, cyl, description }),
    description,
    audience: v.audience?.trim() || parsed.audience,
    colorLabel: v.colorLabel?.trim() || parsed.colorLabel,
    size,
    colorHex,
    tintCode,
    sph,
    cyl,
    finalCostCents: Math.max(0, Math.floor(v.finalCostCents) || 0),
    priceCents: Math.max(0, Math.floor(v.priceCents) || 0),
    stockQty: Math.max(0, Math.floor(v.stockQty) || 0),
    trackStock: v.trackStock ?? true,
    isActive: v.isActive ?? true,
    sortOrder: Math.floor(v.sortOrder ?? index) || 0,
  };
}

/** Effective variants: explicit list, else one default from product fields. */
function effectiveVariants(input: ProductInput): VariantInput[] {
  if (input.variants && input.variants.length > 0) return input.variants;
  const isLensCare = input.kind !== "FRAMES";
  return [
    {
      finalCostCents: 0,
      priceCents: Math.round(input.priceDollars * 100),
      stockQty: Math.max(0, Math.floor(input.stockQty) || 0),
      trackStock: isLensCare ? false : true,
      isActive: true,
      sortOrder: 0,
    } as VariantInput,
  ];
}

function validateProduct(input: ProductInput): string | null {
  if (!input.name?.trim()) return "Name is required.";
  if (!["FRAMES", "LENSES", "SOLUTIONS"].includes(input.kind)) {
    return "Choose a product type.";
  }
  if (!Number.isFinite(input.priceDollars) || input.priceDollars < 0) {
    return "Price must be zero or more.";
  }
  if (!Number.isFinite(input.stockQty) || input.stockQty < 0) {
    return "Stock must be zero or more.";
  }
  for (const image of input.images ?? []) {
    const value = image.trim();
    if (!value) continue;
    const isLocalPath = /^\/(?!\/)/.test(value);
    const isBlobUrl = /^https:\/\/[^/]+\.public\.blob\.vercel-storage\.com\//i.test(value);
    if (!isLocalPath && !isBlobUrl) {
      return "Product images must be local paths or Vercel Blob URLs.";
    }
  }
  if (
    (input.images ?? []).map((s) => s.trim()).filter(Boolean).length > MAX_PRODUCT_IMAGES
  ) {
    return `A product can have at most ${MAX_PRODUCT_IMAGES} images.`;
  }
  const variants = effectiveVariants(input);
  if (variants.length === 0) return "Add at least one variant.";
  const keys = new Set<string>();
  let minPriceCents = Number.POSITIVE_INFINITY;
  for (const v of variants) {
    if (!Number.isFinite(v.priceCents) || v.priceCents < 0) return "Variant price must be zero or more.";
    if (!Number.isFinite(v.finalCostCents) || v.finalCostCents < 0) return "Variant cost must be zero or more.";
    if (!Number.isFinite(v.stockQty) || v.stockQty < 0) return "Variant stock must be zero or more.";
    minPriceCents = Math.min(minPriceCents, v.priceCents);
    if (v.colorHex?.trim() && !/^#[0-9a-f]{6}$/i.test(v.colorHex.trim())) {
      return "Variant color must be a #rrggbb hex value.";
    }
    for (const [label, val] of [["Sphere", v.sph], ["Cylinder", v.cyl]] as const) {
      if (val !== null && val !== undefined && val !== "") {
        const n = typeof val === "number" ? val : Number(val);
        if (!Number.isFinite(n) || n < -15 || n > 15) return `${label} must be between -15 and +15.`;
      }
    }
    const key = buildVariantKey({
      size: v.size?.trim() || null,
      colorHex: v.colorHex?.trim().toLowerCase() || null,
      tintCode: v.tintCode?.trim() || null,
      sph: decimalString(v.sph),
      cyl: decimalString(v.cyl),
      description: v.description?.trim() || null,
    });
    if (keys.has(key)) return "Duplicate variant options — two rows describe the same variant.";
    keys.add(key);
  }
  const compare = input.compareAtDollars ?? null;
  if (compare !== null && compare !== undefined && compare > 0) {
    const floorCents = Number.isFinite(minPriceCents)
      ? minPriceCents
      : Math.round(input.priceDollars * 100);
    if (Math.round(compare * 100) <= floorCents) {
      return "Compare-at price must be higher than the price.";
    }
  }
  if (input.kind !== "FRAMES" && !input.expiresAt) {
    return "Expiry date is required for lens care.";
  }
  if (input.expiresAt && Number.isNaN(Date.parse(input.expiresAt))) {
    return "Expiry date is not valid.";
  }
  return null;
}

function productData(input: ProductInput) {
  const isLensCare = input.kind !== "FRAMES";
  const variants = effectiveVariants(input).map((v, i) => variantData(v, i));
  const purchasable = variants.filter(
    (v) => v.isActive && (!v.trackStock || v.stockQty > 0),
  );
  const pool = purchasable.length > 0 ? purchasable : variants.filter((v) => v.isActive);
  return {
    barcode: normalizeBarcode(input.barcode),
    name: input.name.trim(),
    kind: input.kind,
    // Placeholder only — syncProductDerived recomputes inside the same tx.
    priceCents:
      pool.length > 0
        ? Math.min(...pool.map((v) => v.priceCents))
        : Math.round(input.priceDollars * 100),
    compareAtPriceCents:
      input.compareAtDollars && input.compareAtDollars > 0
        ? Math.round(input.compareAtDollars * 100)
        : null,
    description: input.description?.trim() || null,
    material: isLensCare ? null : input.material?.trim() || null,
    lensSpec: isLensCare ? null : input.lensSpec?.trim() || null,
    lensType: isLensCare ? (input.lensType ?? null) : null,
    packSize: isLensCare ? input.packSize?.trim() || null : null,
    expiresAt: isLensCare && input.expiresAt
      ? new Date(`${input.expiresAt.slice(0, 10)}T00:00:00Z`)
      : null,
    stockQty: variants.reduce((s, v) => s + (v.isActive ? v.stockQty : 0), 0),
    isActive: input.isActive,
    isFeatured: input.isFeatured,
    isNew: input.isNew,
    sortOrder: Math.floor(input.sortOrder) || 0,
    images: [...new Set((input.images ?? []).map((s) => s.trim()).filter(Boolean))],
    specs: (input.specs ?? []).map((s) => s.trim()).filter(Boolean),
  };
}

async function writeVariants(
  tx: TxClient,
  productId: string,
  input: ProductInput,
  replaceExisting: boolean,
): Promise<void> {
  const variants = effectiveVariants(input);
  const keptIds: string[] = [];
  for (const [index, v] of variants.entries()) {
    const data = variantData(v, index);
    if (replaceExisting && v.id) {
      await tx.productVariant.upsert({
        where: { id: v.id },
        update: data,
        create: { id: v.id, productId, ...data },
      });
      keptIds.push(v.id);
    } else {
      const created = await tx.productVariant.create({
        data: { productId, ...data },
      });
      keptIds.push(created.id);
    }
  }
  if (replaceExisting) {
    await tx.productVariant.deleteMany({
      where: { productId, id: { notIn: keptIds } },
    });
  }
  await syncProductDerived(productId, tx);
}

export async function createProduct(
  input: ProductInput,
): Promise<ActionResult<{ id: string }>> {
  const denied = await guard();
  if (denied) return denied as ActionResult<{ id: string }>;
  const error = validateProduct(input);
  if (error) return fail(error);

  const id =
    input.id?.trim() ||
    `${slugify(input.name) || "product"}-${Math.random().toString(36).slice(2, 6)}`;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.product.create({ data: { id, ...productData(input) } });
      await writeVariants(tx, id, input, false);
    });
  } catch {
    return fail("A product with that ID, barcode or variant ID already exists.");
  }

  revalidateTag("catalog", "max");
  revalidatePath("/admin/products/frames");
  revalidatePath("/admin/products/lens-care");
  return { ok: true, data: { id } };
}

export async function updateProduct(
  id: string,
  input: ProductInput,
): Promise<ActionResult> {
  const denied = await guard();
  if (denied) return denied;
  const error = validateProduct(input);
  if (error) return fail(error);

  try {
    await prisma.$transaction(async (tx) => {
      await tx.product.update({ where: { id }, data: productData(input) });
      await writeVariants(tx, id, input, true);
    });
  } catch {
    return fail("Product not found, or the barcode/variant ID is already in use.");
  }

  revalidateTag("catalog", "max");
  revalidatePath("/admin/products/frames");
  revalidatePath("/admin/products/lens-care");
  revalidatePath(`/products/${id}`);
  return { ok: true };
}

export async function toggleProductActive(
  id: string,
  isActive: boolean,
): Promise<ActionResult> {
  const denied = await guard();
  if (denied) return denied;

  try {
    await prisma.product.update({ where: { id }, data: { isActive } });
  } catch {
    return fail("Product not found.");
  }

  revalidateTag("catalog", "max");
  revalidatePath("/admin/products/frames");
  revalidatePath("/admin/products/lens-care");
  return { ok: true };
}

/** Stock edit operates on a single variant, then re-syncs the product cache. */
export async function updateProductStock(
  variantId: string,
  stockQty: number,
): Promise<ActionResult> {
  const denied = await guard();
  if (denied) return denied;
  if (!Number.isFinite(stockQty) || stockQty < 0) {
    return fail("Stock must be zero or more.");
  }

  try {
    await prisma.$transaction(async (tx) => {
      const variant = await tx.productVariant.update({
        where: { id: variantId },
        data: { stockQty: Math.floor(stockQty) },
      });
      await syncProductDerived(variant.productId, tx);
    });
  } catch {
    return fail("Variant not found.");
  }

  revalidateTag("catalog", "max");
  revalidatePath("/admin/products/frames");
  revalidatePath("/admin/products/lens-care");
  return { ok: true };
}

// ---------- Store settings ----------

export type SettingsInput = {
  announcementText: string;
  offerTitle?: string | null;
  offerText?: string | null;
  heroFeaturedIds: string[];
};

export async function saveStoreSettings(
  input: SettingsInput,
): Promise<ActionResult> {
  const denied = await guard();
  if (denied) return denied;

  const announcementText =
    input.announcementText?.trim() ||
    "Complimentary shipping over $75 · 30-day returns";

  let heroFeaturedIds = [...new Set(input.heroFeaturedIds ?? [])].slice(0, 8);
  if (heroFeaturedIds.length > 0) {
    const frames = await prisma.product.findMany({
      where: { id: { in: heroFeaturedIds }, kind: "FRAMES", isActive: true },
      select: { id: true },
    });
    const valid = new Set(frames.map((f) => f.id));
    heroFeaturedIds = heroFeaturedIds.filter((id) => valid.has(id));
  }

  await prisma.storeSettings.upsert({
    where: { id: "singleton" },
    update: {
      announcementText,
      offerTitle: input.offerTitle?.trim() || null,
      offerText: input.offerText?.trim() || null,
      heroFeaturedIds,
    },
    create: {
      id: "singleton",
      announcementText,
      offerTitle: input.offerTitle?.trim() || null,
      offerText: input.offerText?.trim() || null,
      heroFeaturedIds,
    },
  });

  revalidateTag("catalog", "max");
  revalidatePath("/admin/offers");
  revalidatePath("/");
  return { ok: true };
}
