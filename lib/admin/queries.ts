import type {
  Destination,
  LensType,
  OrderStatus,
  Prisma,
  ProductKind,
} from "@prisma/client";
import {
  EXPIRY_WARNING_DAYS,
  FREE_SHIPPING_THRESHOLD_CENTS,
  LOW_STOCK_THRESHOLD,
} from "@/lib/admin/constants";
import { expiryState, type ExpiryState } from "@/lib/admin/labels";
import { prisma } from "@/lib/db";
import { DEFAULT_SETTINGS, type StoreSettingsData } from "@/lib/catalog";
import { variantLabel } from "@/lib/import/stockCsv";
import {
  clampPage,
  totalPagesFor,
  type AdminProductParams,
} from "@/lib/pagination";
import {
  LENS_TYPE_VALUES,
  normalizeMaterialValue,
  type LensTypeValue,
} from "@/lib/products";

export type VariantDto = {
  id: string;
  csvId: string | null;
  supplierRef: string | null;
  description: string | null;
  audience: string | null;
  colorLabel: string | null;
  size: string | null;
  colorHex: string | null;
  tintCode: string | null;
  sph: string | null;
  cyl: string | null;
  label: string;
  finalCostCents: number;
  priceCents: number;
  /** Computed server-side; never stored. */
  profitCents: number;
  marginPct: number | null;
  stockQty: number;
  trackStock: boolean;
  isActive: boolean;
  sortOrder: number;
};

export type ProductDto = {
  id: string;
  barcode: string | null;
  name: string;
  kind: ProductKind;
  priceCents: number;
  minPriceCents: number;
  compareAtPriceCents: number | null;
  description: string | null;
  material: string | null;
  lensSpec: string | null;
  lensType: LensType | null;
  packSize: string | null;
  expiresAt: string | null;
  expiry: ExpiryState | null;
  stockQty: number;
  totalStock: number;
  variantCount: number;
  variants: VariantDto[];
  isActive: boolean;
  isFeatured: boolean;
  isNew: boolean;
  sortOrder: number;
  images: string[];
  specs: string[];
};

export type OrderItemDto = {
  id: string;
  productId: string | null;
  variantId: string | null;
  variantSnapshot: string | null;
  barcodeSnapshot: string | null;
  costCentsSnapshot: number | null;
  nameSnapshot: string;
  skuSnapshot: string;
  kindSnapshot: ProductKind;
  lensType: LensType | null;
  quantity: number;
  unitPriceCents: number;
  image: string | null;
};

export type OrderDto = {
  id: string;
  code: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  destination: Destination;
  status: OrderStatus;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  notes: string | null;
  createdAt: string;
  items: OrderItemDto[];
  itemSummary: string;
  freeShipping: boolean;
};

export type CustomerDto = {
  key: string;
  name: string;
  email: string;
  phone: string | null;
  provider: "Google" | "Email" | "—";
  orderCount: number;
  lifetimeCents: number;
  lastActiveAt: string | null;
  isRegistered: boolean;
};

export type ChartDay = { date: string; framesCents: number; lensCents: number };

export type OverviewDto = {
  revenue30Cents: number;
  revenueDeltaPct: number | null;
  activeCounts: Record<"PENDING" | "CONFIRMED" | "SHIPPED", number>;
  activeByDestination: Record<Destination, number>;
  lowStockCount: number;
  expiringCount: number;
  expiredCount: number;
  freeShippingPct: number | null;
  chart: ChartDay[];
  recentOrders: OrderDto[];
  lowStockFrames: ProductDto[];
  expiringLensCare: ProductDto[];
};

const DAY_MS = 86_400_000;

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function itemSummary(items: OrderItemDto[]): string {
  if (items.length === 0) return "—";
  const first = items[0];
  const more = items.length - 1;
  return `${first.quantity}× ${first.nameSnapshot}${more > 0 ? ` +${more} more` : ""}`;
}

type OrderWithItems = Awaited<
  ReturnType<typeof loadOrders>
>[number];

async function loadOrders(where: object, take?: number) {
  return prisma.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
    ...(take ? { take } : {}),
    include: {
      items: {
        include: { product: { select: { images: true } } },
      },
    },
  });
}

function toOrderDto(order: OrderWithItems, now: Date): OrderDto {
  void now;
  const items: OrderItemDto[] = order.items.map((it) => ({
    id: it.id,
    productId: it.productId,
    variantId: it.variantId,
    variantSnapshot: it.variantSnapshot,
    barcodeSnapshot: it.barcodeSnapshot,
    costCentsSnapshot: it.costCentsSnapshot,
    nameSnapshot: it.nameSnapshot,
    skuSnapshot: it.skuSnapshot,
    kindSnapshot: it.kindSnapshot,
    lensType: it.lensType,
    quantity: it.quantity,
    unitPriceCents: it.unitPriceCents,
    image: it.product?.images[0] ?? null,
  }));
  return {
    id: order.id,
    code: order.code,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    destination: order.destination,
    status: order.status,
    subtotalCents: order.subtotalCents,
    shippingCents: order.shippingCents,
    totalCents: order.totalCents,
    notes: order.notes,
    createdAt: order.createdAt.toISOString(),
    items,
    itemSummary: itemSummary(items),
    freeShipping: order.subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS,
  };
}

function toVariantDto(
  v: Awaited<ReturnType<typeof loadProducts>>[number]["variants"][number],
): VariantDto {
  const sph = v.sph ? v.sph.toString() : null;
  const cyl = v.cyl ? v.cyl.toString() : null;
  const profitCents = v.priceCents - v.finalCostCents;
  return {
    id: v.id,
    csvId: v.csvId,
    supplierRef: v.supplierRef,
    description: v.description,
    audience: v.audience,
    colorLabel: v.colorLabel,
    size: v.size,
    colorHex: v.colorHex,
    tintCode: v.tintCode,
    sph,
    cyl,
    label: variantLabel({
      size: v.size,
      colorHex: v.colorHex,
      tintCode: v.tintCode,
      colorLabel: v.colorLabel,
      sph,
      cyl,
      description: v.description,
    }),
    finalCostCents: v.finalCostCents,
    priceCents: v.priceCents,
    profitCents,
    marginPct: v.priceCents > 0 ? (profitCents / v.priceCents) * 100 : null,
    stockQty: v.stockQty,
    trackStock: v.trackStock,
    isActive: v.isActive,
    sortOrder: v.sortOrder,
  };
}

function toProductDto(
  p: Awaited<ReturnType<typeof loadProducts>>[number],
  now: Date,
): ProductDto {
  const expiresAt = p.expiresAt ? isoDate(p.expiresAt) : null;
  const variants = (p.variants ?? []).map(toVariantDto);
  return {
    id: p.id,
    barcode: p.barcode,
    name: p.name,
    kind: p.kind,
    priceCents: p.priceCents,
    minPriceCents: p.priceCents,
    compareAtPriceCents: p.compareAtPriceCents,
    description: p.description,
    material: p.material,
    lensSpec: p.lensSpec,
    lensType: p.lensType,
    packSize: p.packSize,
    expiresAt,
    expiry: p.kind === "FRAMES" ? null : expiryState(expiresAt, now),
    stockQty: p.stockQty,
    totalStock: p.stockQty,
    variantCount: variants.length,
    variants,
    isActive: p.isActive,
    isFeatured: p.isFeatured,
    isNew: p.isNew,
    sortOrder: p.sortOrder,
    images: p.images,
    specs: p.specs,
  };
}

async function loadProducts(where: object) {
  return prisma.product.findMany({
    where,
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    include: { variants: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] } },
  });
}

export async function getOverview(): Promise<OverviewDto> {
  const now = new Date();
  const windowStart = new Date(now.getTime() - 30 * DAY_MS);
  const priorStart = new Date(now.getTime() - 60 * DAY_MS);

  const [revenue30, revenuePrior, activeOrders, lowStockFramesRaw, expiringRaw, recentRaw, chartOrders, fsOrders] =
    await Promise.all([
      prisma.order.aggregate({
        _sum: { totalCents: true },
        where: { status: { not: "CANCELLED" }, createdAt: { gte: windowStart } },
      }),
      prisma.order.aggregate({
        _sum: { totalCents: true },
        where: {
          status: { not: "CANCELLED" },
          createdAt: { gte: priorStart, lt: windowStart },
        },
      }),
      prisma.order.findMany({
        where: { status: { in: ["PENDING", "CONFIRMED", "SHIPPED"] } },
        select: { status: true, destination: true },
      }),
      loadProducts({
        kind: "FRAMES",
        isActive: true,
        stockQty: { lte: LOW_STOCK_THRESHOLD },
      }),
      loadProducts({
        kind: { in: ["LENSES", "SOLUTIONS"] },
        isActive: true,
        expiresAt: { lt: new Date(now.getTime() + EXPIRY_WARNING_DAYS * DAY_MS) },
      }),
      loadOrders({}, 8),
      prisma.order.findMany({
        where: { status: { not: "CANCELLED" }, createdAt: { gte: windowStart } },
        select: {
          createdAt: true,
          items: { select: { kindSnapshot: true, quantity: true, unitPriceCents: true } },
        },
      }),
      prisma.order.findMany({
        where: { status: { not: "CANCELLED" }, createdAt: { gte: windowStart } },
        select: { subtotalCents: true },
      }),
    ]);

  const revenue30Cents = revenue30._sum.totalCents ?? 0;
  const priorCents = revenuePrior._sum.totalCents ?? 0;
  const revenueDeltaPct =
    priorCents > 0 ? ((revenue30Cents - priorCents) / priorCents) * 100 : null;

  const activeCounts: OverviewDto["activeCounts"] = {
    PENDING: 0,
    CONFIRMED: 0,
    SHIPPED: 0,
  };
  const activeByDestination: Record<Destination, number> = {
    TRIPOLI: 0,
    WORLDWIDE: 0,
  };
  for (const o of activeOrders) {
    activeCounts[o.status as keyof typeof activeCounts] += 1;
    activeByDestination[o.destination] += 1;
  }

  const chart: ChartDay[] = Array.from({ length: 30 }, (_, i) => ({
    date: isoDate(new Date(now.getTime() - (29 - i) * DAY_MS)),
    framesCents: 0,
    lensCents: 0,
  }));
  const chartByDate = new Map(chart.map((d) => [d.date, d]));
  for (const order of chartOrders) {
    const day = chartByDate.get(isoDate(order.createdAt));
    if (!day) continue;
    for (const item of order.items) {
      const line = item.quantity * item.unitPriceCents;
      if (item.kindSnapshot === "FRAMES") day.framesCents += line;
      else day.lensCents += line;
    }
  }

  const expiringLensCare = expiringRaw
    .map((p) => toProductDto(p, now))
    .sort((a, b) => (a.expiresAt ?? "").localeCompare(b.expiresAt ?? ""));

  return {
    revenue30Cents,
    revenueDeltaPct,
    activeCounts,
    activeByDestination,
    lowStockCount: lowStockFramesRaw.length,
    expiringCount: expiringLensCare.filter((p) => p.expiry === "expiring").length,
    expiredCount: expiringLensCare.filter((p) => p.expiry === "expired").length,
    freeShippingPct:
      fsOrders.length > 0
        ? (fsOrders.filter((o) => o.subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS)
            .length /
            fsOrders.length) *
          100
        : null,
    chart,
    recentOrders: recentRaw.map((o) => toOrderDto(o, now)),
    lowStockFrames: lowStockFramesRaw.map((p) => toProductDto(p, now)),
    expiringLensCare,
  };
}

export async function getOrders(opts: {
  status?: OrderStatus | null;
  q?: string;
}): Promise<OrderDto[]> {
  const now = new Date();
  const q = opts.q?.trim();
  const where: Record<string, unknown> = {};
  if (opts.status) where.status = opts.status;
  if (q) {
    where.OR = [
      { code: { contains: q, mode: "insensitive" } },
      { customerName: { contains: q, mode: "insensitive" } },
      { customerEmail: { contains: q, mode: "insensitive" } },
      { customerPhone: { contains: q, mode: "insensitive" } },
    ];
  }
  const rows = await loadOrders(where);
  return rows.map((o) => toOrderDto(o, now));
}

export async function getOrderById(id: string): Promise<OrderDto | null> {
  const row = await prisma.order.findUnique({
    where: { id },
    include: { items: { include: { product: { select: { images: true } } } } },
  });
  if (!row) return null;
  return toOrderDto(row, new Date());
}

export type ProductGroup = "frames" | "lensCare";

export async function getProducts(
  group: ProductGroup,
  opts: { q?: string; expiry?: ExpiryState | "all" } = {},
): Promise<ProductDto[]> {
  const now = new Date();
  const q = opts.q?.trim();
  const where: Record<string, unknown> = {
    kind: group === "frames" ? "FRAMES" : { in: ["LENSES", "SOLUTIONS"] },
  };
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { id: { contains: q, mode: "insensitive" } },
      { barcode: { contains: q, mode: "insensitive" } },
      { variants: { some: { csvId: { contains: q, mode: "insensitive" } } } },
      { variants: { some: { description: { contains: q, mode: "insensitive" } } } },
    ];
  }
  const rows = await loadProducts(where);
  let dtos = rows.map((p) => toProductDto(p, now));

  if (group === "lensCare" && opts.expiry && opts.expiry !== "all") {
    dtos = dtos.filter((p) => p.expiry === opts.expiry);
  }
  return dtos;
}

type AdminProductExclude = "material" | "lensType" | null;

function startOfUtcDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function buildAdminProductWhere(
  group: ProductGroup,
  params: AdminProductParams,
  opts: {
    now: Date;
    exclude?: AdminProductExclude;
    onSaleIds?: string[] | null;
    onSaleLookup?: boolean;
  },
): Prisma.ProductWhereInput {
  const { now, exclude = null } = opts;
  const clauses: Prisma.ProductWhereInput[] = [
    group === "frames"
      ? { kind: "FRAMES" }
      : { kind: { in: ["LENSES", "SOLUTIONS"] } },
  ];
  const q = params.q.trim();
  if (q) {
    const contains = { contains: q, mode: "insensitive" as const };
    clauses.push({
      OR: [
        { name: contains },
        { id: contains },
        { barcode: contains },
        { variants: { some: { csvId: contains } } },
        { variants: { some: { description: contains } } },
      ],
    });
  }
  if (params.status === "active") clauses.push({ isActive: true });
  else if (params.status === "inactive") clauses.push({ isActive: false });

  // Stock buckets follow the displayed product `stockQty` (same column the
  // table shows as total stock).
  if (params.stock === "in") clauses.push({ stockQty: { gt: 0 } });
  else if (params.stock === "low") {
    clauses.push({ stockQty: { gt: 0, lte: LOW_STOCK_THRESHOLD } });
  } else if (params.stock === "out") clauses.push({ stockQty: 0 });

  if (opts.onSaleLookup) {
    clauses.push({ compareAtPriceCents: { not: null } });
  } else if (params.onSale) {
    clauses.push({ id: { in: opts.onSaleIds ?? [] } });
  }

  if (group === "frames" && exclude !== "material" && params.material.length > 0) {
    clauses.push({ material: { in: params.material } });
  }
  if (
    group === "lensCare" &&
    exclude !== "lensType" &&
    params.lensType.length > 0
  ) {
    clauses.push({ lensType: { in: params.lensType } });
  }

  if (group === "lensCare" && params.expiry !== "all") {
    // Mirrors `expiryState` (180-day window, end-of-expiry-day semantics)
    // for the midnight-stored `expiresAt` values: expired < today,
    // expiring within [today, today+180d), safe from today+180d on.
    const startDay = startOfUtcDay(now);
    const horizon = new Date(
      startDay.getTime() + EXPIRY_WARNING_DAYS * DAY_MS,
    );
    if (params.expiry === "expired") {
      clauses.push({ expiresAt: { not: null, lt: startDay } });
    } else if (params.expiry === "expiring") {
      clauses.push({ expiresAt: { gte: startDay, lt: horizon } });
    } else {
      clauses.push({ expiresAt: { gte: horizon } });
    }
  }

  return { AND: clauses };
}

async function resolveAdminProductWhere(
  group: ProductGroup,
  params: AdminProductParams,
  opts: { now: Date; exclude?: AdminProductExclude },
): Promise<Prisma.ProductWhereInput> {
  let onSaleIds: string[] | null = null;
  if (params.onSale) {
    const lookupWhere = buildAdminProductWhere(group, params, {
      ...opts,
      onSaleLookup: true,
    });
    const rows = await prisma.product.findMany({
      where: lookupWhere,
      select: { id: true, priceCents: true, compareAtPriceCents: true },
    });
    onSaleIds = rows
      .filter(
        (r) =>
          r.compareAtPriceCents !== null &&
          r.compareAtPriceCents > r.priceCents,
      )
      .map((r) => r.id);
  }
  return buildAdminProductWhere(group, params, { ...opts, onSaleIds });
}

export type ProductsPageResult = {
  items: ProductDto[];
  total: number;
  page: number;
  perPage: AdminProductParams["perPage"];
  totalPages: number;
};

export async function getProductsPage(
  group: ProductGroup,
  params: AdminProductParams,
): Promise<ProductsPageResult> {
  const now = new Date();
  const where = await resolveAdminProductWhere(group, params, { now });
  const total = await prisma.product.count({ where });
  const totalPages = totalPagesFor(total, params.perPage);
  const page = clampPage(params.page, totalPages);
  const rows = await prisma.product.findMany({
    where,
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    skip: (page - 1) * params.perPage,
    take: params.perPage,
    include: { variants: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] } },
  });
  return {
    items: rows.map((p) => toProductDto(p, now)),
    total,
    page,
    perPage: params.perPage,
    totalPages,
  };
}

export type AdminProductFacets = {
  materials: Array<{ value: string; count: number }>;
  lensTypes: Array<{ value: LensTypeValue; count: number }>;
};

/** Facet counts for the admin filter bar, excluding the facet's own group. */
export async function getProductFacets(
  group: ProductGroup,
  params: AdminProductParams,
): Promise<AdminProductFacets> {
  const now = new Date();
  if (group === "frames") {
    const where = await resolveAdminProductWhere(group, params, {
      now,
      exclude: "material",
    });
    const groups = await prisma.product.groupBy({
      by: ["material"],
      where: { ...where, kind: "FRAMES", material: { not: null } },
      _count: { _all: true },
    });
    const counts = new Map<string, number>();
    for (const g of groups) {
      const material = normalizeMaterialValue(g.material);
      if (!material) continue;
      counts.set(material, (counts.get(material) ?? 0) + g._count._all);
    }
    return {
      materials: [...counts.entries()]
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => a.value.localeCompare(b.value)),
      lensTypes: [],
    };
  }
  const where = await resolveAdminProductWhere(group, params, {
    now,
    exclude: "lensType",
  });
  const groups = await prisma.product.groupBy({
    by: ["lensType"],
    where: { ...where, lensType: { not: null } },
    _count: { _all: true },
  });
  const counts = new Map<LensTypeValue, number>();
  for (const g of groups) {
    if (!g.lensType) continue;
    counts.set(g.lensType, (counts.get(g.lensType) ?? 0) + g._count._all);
  }
  return {
    materials: [],
    lensTypes: LENS_TYPE_VALUES.filter((value) => counts.has(value)).map(
      (value) => ({ value, count: counts.get(value) ?? 0 }),
    ),
  };
}

/** Registered users union order-only customers, grouped by normalized email. */
export async function getCustomers(opts: { q?: string } = {}): Promise<CustomerDto[]> {
  const q = (opts.q ?? "").trim().toLowerCase();
  const [users, orders] = await Promise.all([
    prisma.user.findMany({
      include: { accounts: { select: { provider: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.order.findMany({
      where: { status: { not: "CANCELLED" } },
      select: { customerName: true, customerEmail: true, customerPhone: true, totalCents: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const byEmail = new Map<string, CustomerDto>();

  for (const o of orders) {
    const key = o.customerEmail.trim().toLowerCase();
    const cur = byEmail.get(key);
    if (cur) {
      cur.orderCount += 1;
      cur.lifetimeCents += o.totalCents;
      if (!cur.lastActiveAt || o.createdAt.toISOString() > cur.lastActiveAt) {
        cur.lastActiveAt = o.createdAt.toISOString();
      }
    } else {
      byEmail.set(key, {
        key,
        name: o.customerName,
        email: o.customerEmail,
        phone: o.customerPhone || null,
        provider: "—",
        orderCount: 1,
        lifetimeCents: o.totalCents,
        lastActiveAt: o.createdAt.toISOString(),
        isRegistered: false,
      });
    }
  }

  for (const u of users) {
    if (!u.email) continue;
    const key = u.email.trim().toLowerCase();
    const provider: CustomerDto["provider"] = u.accounts.some((a) => a.provider === "google")
      ? "Google"
      : u.passwordHash
        ? "Email"
        : "—";
    const existing = byEmail.get(key);
    if (existing) {
      existing.name = u.name ?? existing.name;
      existing.phone = u.phone ?? existing.phone;
      existing.provider = provider;
      existing.isRegistered = true;
      const uDate = u.createdAt.toISOString();
      if (!existing.lastActiveAt || uDate > existing.lastActiveAt) {
        // keep order activity if later; registered creation counts as activity floor
        if (!existing.lastActiveAt) existing.lastActiveAt = uDate;
      }
    } else {
      byEmail.set(key, {
        key,
        name: u.name ?? "—",
        email: u.email,
        phone: u.phone,
        provider,
        orderCount: 0,
        lifetimeCents: 0,
        lastActiveAt: u.createdAt.toISOString(),
        isRegistered: true,
      });
    }
  }

  let list = [...byEmail.values()].sort((a, b) => b.lifetimeCents - a.lifetimeCents);
  if (q) {
    list = list.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.phone ?? "").toLowerCase().includes(q),
    );
  }
  return list;
}

export async function getSettings(): Promise<StoreSettingsData> {
  try {
    const row = await prisma.storeSettings.findUnique({ where: { id: "singleton" } });
    if (row) {
      return {
        announcementText: row.announcementText,
        offerTitle: row.offerTitle,
        offerText: row.offerText,
        heroFeaturedIds: row.heroFeaturedIds,
      };
    }
  } catch {
    /* fall through to defaults */
  }
  return DEFAULT_SETTINGS;
}

export type SearchResults = {
  products: Array<{ id: string; label: string; href: string }>;
  orders: Array<{ id: string; label: string; href: string }>;
  customers: Array<{ id: string; label: string; href: string }>;
};

export async function searchAll(rawQ: string): Promise<SearchResults> {
  const q = rawQ.trim();
  if (!q) return { products: [], orders: [], customers: [] };
  const contains = { contains: q, mode: "insensitive" as const };

  const [products, orders, users] = await Promise.all([
    prisma.product.findMany({
      where: {
        OR: [
          { name: contains },
          { id: contains },
          { barcode: contains },
          { variants: { some: { csvId: contains } } },
        ],
      },
      take: 5,
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, kind: true },
    }),
    prisma.order.findMany({
      where: {
        OR: [
          { code: contains },
          { customerName: contains },
          { customerEmail: contains },
          { customerPhone: contains },
        ],
      },
      take: 5,
      orderBy: { createdAt: "desc" },
      select: { id: true, code: true, customerName: true },
    }),
    prisma.user.findMany({
      where: {
        OR: [{ name: contains }, { email: contains }, { phone: contains }],
      },
      take: 5,
      select: { id: true, name: true, email: true },
    }),
  ]);

  return {
    products: products.map((p) => ({
      id: p.id,
      label: p.name,
      href: p.kind === "FRAMES" ? "/admin/products/frames" : "/admin/products/lens-care",
    })),
    orders: orders.map((o) => ({
      id: o.id,
      label: `${o.code} · ${o.customerName}`,
      href: `/admin/orders?q=${encodeURIComponent(o.code)}`,
    })),
    customers: users.map((u) => ({
      id: u.id,
      label: u.name ?? u.email ?? "Customer",
      href: `/admin/orders?q=${encodeURIComponent(u.email ?? "")}`,
    })),
  };
}
