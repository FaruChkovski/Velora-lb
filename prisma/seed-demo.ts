/**
 * Opt-in demo orders (~20 across all statuses/destinations, last 60 days).
 * Refuses in production unless ALLOW_DEMO_SEED=1. Run: pnpm db:seed:demo
 * Lines go through a product's default purchasable variant; products with no
 * purchasable variant are skipped.
 */
import { PrismaClient, type Destination, type OrderStatus } from "@prisma/client";
import { variantLabel } from "../lib/import/stockCsv";

const prisma = new PrismaClient();

const CUSTOMERS: Array<[string, string, string]> = [
  ["Maya Khoury", "maya@example.com", "+961 3 111 222"],
  ["Karim Haddad", "karim@example.com", "+961 71 222 333"],
  ["Lara Nasr", "lara@example.com", "+961 3 333 444"],
  ["Omar Sleiman", "omar@example.com", "+961 76 444 555"],
  ["Nour Abi Saab", "nour@example.com", "+961 3 555 666"],
  ["Elie Rahal", "elie@example.com", "+961 70 666 777"],
];

const STATUSES: OrderStatus[] = [
  "PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "DELIVERED", "CANCELLED",
];

function pickVariant(product: {
  variants: Array<{
    id: string; priceCents: number; finalCostCents: number; stockQty: number;
    trackStock: boolean; isActive: boolean; csvId: string | null;
    size: string | null; colorHex: string | null; tintCode: string | null;
    colorLabel: string | null; sph: unknown; cyl: unknown; description: string | null;
  }>;
}) {
  const active = product.variants.filter((v) => v.isActive);
  return (
    active.find((v) => !v.trackStock || v.stockQty > 0) ?? null
  );
}

async function main() {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_SEED !== "1") {
    throw new Error("Demo seed refused in production (set ALLOW_DEMO_SEED=1 to override).");
  }
  const products = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: { variants: { orderBy: { sortOrder: "asc" } } },
  });
  const usable = products
    .map((p) => ({ product: p, variant: pickVariant(p) }))
    .filter((x): x is { product: (typeof products)[number]; variant: NonNullable<ReturnType<typeof pickVariant>> } => x.variant !== null);
  if (usable.length === 0) throw new Error("No purchasable products — run `pnpm db:seed` first.");

  await prisma.order.deleteMany({ where: { code: { startsWith: "VL-9" } } });

  let created = 0;
  for (let i = 0; i < 20; i++) {
    const customer = CUSTOMERS[i % CUSTOMERS.length];
    const status = STATUSES[i % STATUSES.length];
    const destination: Destination = i % 3 === 0 ? "WORLDWIDE" : "TRIPOLI";
    const daysAgo = (i * 3) % 60;
    const createdAt = new Date(Date.now() - daysAgo * 86_400_000 - i * 3_600_000);

    const frame = usable[i % Math.min(30, usable.length)];
    const lens = usable.find((x) => x.product.kind !== "FRAMES");
    const wanted = [{ ...frame, qty: i % 3 === 2 ? 2 : 1 }];
    if (i % 2 === 1 && lens) wanted.push({ ...lens, qty: 1 });

    const lines = wanted.map((l) => ({
      ...l,
      qty: l.variant.trackStock ? Math.max(1, Math.min(l.qty, l.variant.stockQty)) : l.qty,
    }));

    const subtotal = lines.reduce((s, l) => s + l.variant.priceCents * l.qty, 0);
    const shipping = subtotal >= 7500 ? 0 : destination === "TRIPOLI" ? 500 : 1500;

    await prisma.order.create({
      data: {
        code: `VL-9${String(100 + i)}`,
        customerName: customer[0],
        customerEmail: customer[1],
        customerPhone: customer[2],
        destination,
        status,
        subtotalCents: subtotal,
        shippingCents: shipping,
        totalCents: subtotal + shipping,
        notes: i % 5 === 0 ? "Demo order — gift wrap please." : null,
        createdAt,
        items: {
          create: lines.map((l) => ({
            productId: l.product.id,
            variantId: l.variant.id,
            variantSnapshot: variantLabel({
              size: l.variant.size,
              colorHex: l.variant.colorHex,
              tintCode: l.variant.tintCode,
              colorLabel: l.variant.colorLabel,
              sph: l.variant.sph != null ? String(l.variant.sph) : null,
              cyl: l.variant.cyl != null ? String(l.variant.cyl) : null,
              description: l.variant.description,
            }),
            barcodeSnapshot: l.product.barcode,
            costCentsSnapshot: l.variant.finalCostCents,
            nameSnapshot: l.product.name,
            skuSnapshot: l.variant.csvId ?? l.product.barcode ?? l.product.id,
            kindSnapshot: l.product.kind,
            lensType: l.product.lensType,
            quantity: l.qty,
            unitPriceCents: l.variant.priceCents,
          })),
        },
      },
    });
    created += 1;
  }
  console.log(`Demo orders created: ${created}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
