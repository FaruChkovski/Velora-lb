import type { Prisma } from "@prisma/client";
import { getCatalog, mapDbProduct } from "@/lib/catalog";
import { isDbConfigured, prisma } from "@/lib/db";
import {
  clampPage,
  totalPagesFor,
  type ShopParams,
} from "@/lib/pagination";
import {
  LENS_TYPE_LABELS,
  LENS_TYPE_VALUES,
  isExpired,
  isExpiringSoon,
  isOnOffer,
  normalizeMaterialValue,
  parseLensMeta,
  productKind,
  type LensTypeValue,
  type Product,
  type ProductKind,
} from "@/lib/products";

/**
 * Server-side shop query. Prisma path bypasses the `"use cache"` catalog
 * (direct queries stay fresh); the fallback path runs the same semantics
 * in memory over `getCatalog().all` when no DB is configured/reachable.
 */

export type ShopPreset = "new-arrivals";

export type FacetCount<T extends string = string> = { value: T; count: number };

export type CategoryCounts = Record<
  "all" | ProductKind,
  number
>;

export type ShopQueryResult = {
  items: Product[];
  total: number;
  /** Effective (clamped) page. */
  page: number;
  perPage: ShopParams["perPage"];
  totalPages: number;
  /** Count with only visibility (+ preset) applied — hero copy. */
  totalAll: number;
  categoryCounts: CategoryCounts;
  facets: {
    materials: FacetCount[];
    lensTypes: FacetCount<LensTypeValue>[];
  };
  priceBounds?: { min: number; max: number };
};

type ExcludeGroup = "category" | "material" | "lensType" | null;

const DAY_MS = 86_400_000;

function startOfUtcDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function addDays(d: Date, days: number): Date {
  return new Date(d.getTime() + days * DAY_MS);
}

function dollarsToCents(dollars: number): number {
  return Math.round(dollars * 100);
}

/* ------------------------------------------------------------------ */
/* In-memory semantics (fallback + facet counts)                       */
/* ------------------------------------------------------------------ */

function isVisible(p: Product, now: Date): boolean {
  if (productKind(p) === "frames") return true;
  return !isExpired(p, now);
}

function productSearchText(p: Product): string {
  const lensType =
    p.lensType ?? parseLensMeta(p.meta).lensType;
  return [
    p.name,
    p.meta ?? "",
    p.barcode ?? "",
    p.description ?? "",
    p.material ?? "",
    p.lensSpec ?? "",
    p.packSize ?? "",
    lensType ? LENS_TYPE_LABELS[lensType] : "",
    ...(p.specs ?? []),
    ...(p.variants ?? []).flatMap((v) => [
      v.label,
      v.description ?? "",
      v.colorLabel ?? "",
      v.size ?? "",
      v.tintCode ?? "",
      v.sph ?? "",
      v.cyl ?? "",
    ]),
  ]
    .join(" ")
    .toLowerCase();
}

function isInStockFallback(p: Product): boolean {
  if ((p.stockQty ?? 0) > 0) return true;
  return (p.variants ?? []).some((v) => v.purchasable);
}

export function filterShopProducts(
  products: Product[],
  params: ShopParams,
  opts: { preset?: ShopPreset; now: Date; exclude?: ExcludeGroup } = {
    now: new Date(),
  },
): Product[] {
  const { preset, now, exclude = null } = opts;
  const q = params.q.trim().toLowerCase();
  const minCents =
    params.minPrice !== undefined ? dollarsToCents(params.minPrice) : undefined;
  const maxCents =
    params.maxPrice !== undefined ? dollarsToCents(params.maxPrice) : undefined;

  return products.filter((p) => {
    if (!isVisible(p, now)) return false;
    const kind = productKind(p);
    if (preset === "new-arrivals" && kind !== "frames") return false;
    if (exclude !== "category" && preset === undefined && params.category !== "all") {
      if (kind !== params.category) return false;
    }
    if (q && !productSearchText(p).includes(q)) return false;
    if (minCents !== undefined || maxCents !== undefined) {
      const cents = dollarsToCents(p.price);
      if (minCents !== undefined && cents < minCents) return false;
      if (maxCents !== undefined && cents > maxCents) return false;
    }
    if (params.inStock && !isInStockFallback(p)) return false;
    if (params.onSale && !isOnOffer(p)) return false;
    if (params.expiringSoon && !isExpiringSoon(p, now, 60)) return false;
    if (exclude !== "material" && params.material.length > 0) {
      const material = normalizeMaterialValue(p.material);
      if (!material || !params.material.includes(material)) return false;
    }
    if (exclude !== "lensType" && params.lensType.length > 0) {
      const lensType = p.lensType ?? parseLensMeta(p.meta).lensType;
      if (!lensType || !params.lensType.includes(lensType)) return false;
    }
    return true;
  });
}

export function sortShopProducts(
  products: Product[],
  params: ShopParams,
  opts: { preset?: ShopPreset } = {},
): Product[] {
  const preset = opts.preset;
  if (params.sort === "price-asc" || params.sort === "price-desc") {
    const sorted = [...products].sort((a, b) => a.price - b.price);
    return params.sort === "price-asc" ? sorted : sorted.reverse();
  }
  if (params.sort === "name-asc" || params.sort === "name-desc") {
    const sorted = [...products].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, {
        numeric: true,
        sensitivity: "base",
      }),
    );
    return params.sort === "name-asc" ? sorted : sorted.reverse();
  }
  // featured: catalog order; the new-arrivals preset reverses it (latest first).
  return preset === "new-arrivals" ? [...products].reverse() : [...products];
}

function categoryCountsFrom(list: Product[]): CategoryCounts {
  const counts: CategoryCounts = {
    all: list.length,
    frames: 0,
    lenses: 0,
    solutions: 0,
  };
  for (const p of list) counts[productKind(p)] += 1;
  return counts;
}

function materialFacetsFrom(list: Product[]): FacetCount[] {
  const counts = new Map<string, number>();
  for (const p of list) {
    if (productKind(p) !== "frames") continue;
    const material = normalizeMaterialValue(p.material);
    if (!material) continue;
    counts.set(material, (counts.get(material) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => a.value.localeCompare(b.value));
}

function lensTypeFacetsFrom(list: Product[]): FacetCount<LensTypeValue>[] {
  const counts = new Map<LensTypeValue, number>();
  for (const p of list) {
    const lensType = p.lensType ?? parseLensMeta(p.meta).lensType;
    if (!lensType) continue;
    counts.set(lensType, (counts.get(lensType) ?? 0) + 1);
  }
  return LENS_TYPE_VALUES.filter((value) => counts.has(value)).map(
    (value) => ({ value, count: counts.get(value) ?? 0 }),
  );
}

function priceBoundsFrom(list: Product[]): { min: number; max: number } | undefined {
  if (list.length === 0) return undefined;
  const prices = list.map((p) => p.price);
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

async function queryProductsFallback(
  params: ShopParams,
  preset?: ShopPreset,
): Promise<ShopQueryResult> {
  const now = new Date();
  const { all } = await getCatalog();
  const baseVisible = all.filter(
    (p) =>
      isVisible(p, now) &&
      (preset !== "new-arrivals" || productKind(p) === "frames"),
  );
  const full = filterShopProducts(all, params, { preset, now });
  const sorted = sortShopProducts(full, params, { preset });
  const total = sorted.length;
  const totalPages = totalPagesFor(total, params.perPage);
  const page = clampPage(params.page, totalPages);
  const items = sorted.slice((page - 1) * params.perPage, page * params.perPage);

  return {
    items,
    total,
    page,
    perPage: params.perPage,
    totalPages,
    totalAll: baseVisible.length,
    categoryCounts: categoryCountsFrom(
      filterShopProducts(all, params, { preset, now, exclude: "category" }),
    ),
    facets: {
      materials: materialFacetsFrom(
        filterShopProducts(all, params, { preset, now, exclude: "material" }),
      ),
      lensTypes: lensTypeFacetsFrom(
        filterShopProducts(all, params, { preset, now, exclude: "lensType" }),
      ),
    },
    priceBounds: priceBoundsFrom(baseVisible),
  };
}

/* ------------------------------------------------------------------ */
/* Prisma path                                                         */
/* ------------------------------------------------------------------ */

function buildWhere(
  params: ShopParams,
  opts: {
    preset?: ShopPreset;
    now: Date;
    exclude?: ExcludeGroup;
    baseOnly?: boolean;
    onSaleIds?: string[] | null;
    onSaleLookup?: boolean;
  },
): Prisma.ProductWhereInput {
  const { preset, now, exclude = null, baseOnly = false } = opts;
  const startDay = startOfUtcDay(now);
  const clauses: Prisma.ProductWhereInput[] = [
    {
      OR: [
        { kind: "FRAMES" },
        { expiresAt: null },
        { expiresAt: { gte: startDay } },
      ],
    },
  ];

  if (preset === "new-arrivals") {
    clauses.push({ kind: "FRAMES" });
  } else if (!baseOnly && exclude !== "category" && params.category !== "all") {
    clauses.push({
      kind:
        params.category === "frames"
          ? "FRAMES"
          : params.category === "lenses"
            ? "LENSES"
            : "SOLUTIONS",
    });
  }

  if (!baseOnly) {
    const q = params.q.trim();
    if (q) {
      const contains = { contains: q, mode: "insensitive" as const };
      const or: Prisma.ProductWhereInput[] = [
        { name: contains },
        { barcode: contains },
        { description: contains },
        { material: contains },
        { lensSpec: contains },
        { packSize: contains },
        { specs: { has: q } },
        {
          variants: {
            some: {
              OR: [
                { description: contains },
                { colorLabel: contains },
                { tintCode: contains },
                { size: contains },
                { csvId: contains },
              ],
            },
          },
        },
      ];
      const qLower = q.toLowerCase();
      const matchedLensType = LENS_TYPE_VALUES.find(
        (value) =>
          value.toLowerCase() === qLower ||
          LENS_TYPE_LABELS[value].toLowerCase() === qLower,
      );
      if (matchedLensType) or.push({ lensType: matchedLensType });
      clauses.push({ OR: or });
    }

    if (params.minPrice !== undefined || params.maxPrice !== undefined) {
      clauses.push({
        priceCents: {
          ...(params.minPrice !== undefined
            ? { gte: dollarsToCents(params.minPrice) }
            : {}),
          ...(params.maxPrice !== undefined
            ? { lte: dollarsToCents(params.maxPrice) }
            : {}),
        },
      });
    }

    if (params.inStock) {
      clauses.push({
        OR: [
          { stockQty: { gt: 0 } },
          {
            variants: {
              some: {
                AND: [
                  { isActive: true },
                  { OR: [{ trackStock: false }, { stockQty: { gt: 0 } }] },
                ],
              },
            },
          },
        ],
      });
    }

    if (opts.onSaleLookup) {
      clauses.push({ compareAtPriceCents: { not: null } });
    } else if (params.onSale) {
      clauses.push({ id: { in: opts.onSaleIds ?? [] } });
    }

    if (params.expiringSoon) {
      clauses.push({
        AND: [
          { kind: { in: ["LENSES", "SOLUTIONS"] } },
          {
            expiresAt: {
              gte: startDay,
              lt: addDays(startDay, 60),
            },
          },
        ],
      });
    }

    if (exclude !== "material" && params.material.length > 0) {
      clauses.push({ material: { in: params.material } });
    }
    if (exclude !== "lensType" && params.lensType.length > 0) {
      clauses.push({ lensType: { in: params.lensType } });
    }
  }

  return { isActive: true, AND: clauses };
}

async function resolveWhere(
  params: ShopParams,
  opts: {
    preset?: ShopPreset;
    now: Date;
    exclude?: ExcludeGroup;
    baseOnly?: boolean;
  },
): Promise<Prisma.ProductWhereInput> {
  let onSaleIds: string[] | null = null;
  if (!opts.baseOnly && params.onSale) {
    // Prisma cannot compare two columns; resolve on-sale ids in JS first.
    const lookupWhere = buildWhere(params, {
      preset: opts.preset,
      now: opts.now,
      exclude: opts.exclude,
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
  return buildWhere(params, { ...opts, onSaleIds });
}

function shopOrderBy(
  params: ShopParams,
  preset?: ShopPreset,
): Prisma.ProductOrderByWithRelationInput[] {
  switch (params.sort) {
    case "name-asc":
      return [{ name: "asc" }, { id: "asc" }];
    case "name-desc":
      return [{ name: "desc" }, { id: "desc" }];
    case "price-asc":
      return [{ priceCents: "asc" }, { id: "asc" }];
    case "price-desc":
      return [{ priceCents: "desc" }, { id: "desc" }];
    default:
      return preset === "new-arrivals"
        ? [{ sortOrder: "desc" }, { id: "desc" }]
        : [{ sortOrder: "asc" }, { id: "asc" }];
  }
}

async function queryProductsPrisma(
  params: ShopParams,
  preset?: ShopPreset,
): Promise<ShopQueryResult> {
  const now = new Date();

  const baseWhere = buildWhere(params, { preset, now, baseOnly: true });
  const [totalAll, bounds] = await Promise.all([
    prisma.product.count({ where: baseWhere }),
    prisma.product.aggregate({
      where: baseWhere,
      _min: { priceCents: true },
      _max: { priceCents: true },
    }),
  ]);

  const fullWhere = await resolveWhere(params, { preset, now });
  const total = await prisma.product.count({ where: fullWhere });
  const totalPages = totalPagesFor(total, params.perPage);
  const page = clampPage(params.page, totalPages);

  const [rows, categoryGroups, materialGroups, lensTypeGroups] =
    await Promise.all([
      prisma.product.findMany({
        where: fullWhere,
        orderBy: shopOrderBy(params, preset),
        skip: (page - 1) * params.perPage,
        take: params.perPage,
        include: {
          variants: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] },
        },
      }),
      prisma.product.groupBy({
        by: ["kind"],
        where: await resolveWhere(params, {
          preset,
          now,
          exclude: "category",
        }),
        _count: { _all: true },
      }),
      prisma.product.groupBy({
        by: ["material"],
        where: {
          ...(await resolveWhere(params, {
            preset,
            now,
            exclude: "material",
          })),
          kind: "FRAMES",
          material: { not: null },
        },
        _count: { _all: true },
      }),
      prisma.product.groupBy({
        by: ["lensType"],
        where: {
          ...(await resolveWhere(params, {
            preset,
            now,
            exclude: "lensType",
          })),
          lensType: { not: null },
        },
        _count: { _all: true },
      }),
    ]);

  const categoryCounts: CategoryCounts = {
    all: 0,
    frames: 0,
    lenses: 0,
    solutions: 0,
  };
  for (const group of categoryGroups) {
    const key =
      group.kind === "FRAMES"
        ? "frames"
        : group.kind === "LENSES"
          ? "lenses"
          : "solutions";
    categoryCounts[key] = group._count._all;
    categoryCounts.all += group._count._all;
  }

  const materialCounts = new Map<string, number>();
  for (const group of materialGroups) {
    const material = normalizeMaterialValue(group.material);
    if (!material) continue;
    materialCounts.set(
      material,
      (materialCounts.get(material) ?? 0) + group._count._all,
    );
  }
  const materials = [...materialCounts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => a.value.localeCompare(b.value));

  const lensTypeCountMap = new Map<LensTypeValue, number>();
  for (const group of lensTypeGroups) {
    if (!group.lensType) continue;
    lensTypeCountMap.set(
      group.lensType,
      (lensTypeCountMap.get(group.lensType) ?? 0) + group._count._all,
    );
  }
  const lensTypes = LENS_TYPE_VALUES.filter((value) =>
    lensTypeCountMap.has(value),
  ).map((value) => ({ value, count: lensTypeCountMap.get(value) ?? 0 }));

  const items = rows.map((row) => {
    const product = mapDbProduct(row);
    return { ...product, expiringSoon: isExpiringSoon(product, now) };
  });

  return {
    items,
    total,
    page,
    perPage: params.perPage,
    totalPages,
    totalAll,
    categoryCounts,
    facets: { materials, lensTypes },
    priceBounds:
      bounds._min.priceCents !== null && bounds._max.priceCents !== null
        ? {
            min: bounds._min.priceCents / 100,
            max: bounds._max.priceCents / 100,
          }
        : undefined,
  };
}

export async function getProductTotalAll(
  params: ShopParams,
  opts: { preset?: ShopPreset } = {},
): Promise<number> {
  if (!isDbConfigured()) {
    const { all } = await getCatalog();
    const now = new Date();
    return all.filter(
      (p) =>
        isVisible(p, now) &&
        (opts.preset !== "new-arrivals" || productKind(p) === "frames"),
    ).length;
  }
  try {
    const now = new Date();
    const baseWhere = buildWhere(params, {
      preset: opts.preset,
      now,
      baseOnly: true,
    });
    return await prisma.product.count({ where: baseWhere });
  } catch (error) {
    console.warn("[shop-query] DB count failed, using static fallback:", error);
    const { all } = await getCatalog();
    const now = new Date();
    return all.filter(
      (p) =>
        isVisible(p, now) &&
        (opts.preset !== "new-arrivals" || productKind(p) === "frames"),
    ).length;
  }
}

export async function queryProducts(
  params: ShopParams,
  opts: { preset?: ShopPreset } = {},
): Promise<ShopQueryResult> {
  if (!isDbConfigured()) {
    return queryProductsFallback(params, opts.preset);
  }
  try {
    return await queryProductsPrisma(params, opts.preset);
  } catch (error) {
    console.warn("[shop-query] DB read failed, using static fallback:", error);
    return queryProductsFallback(params, opts.preset);
  }
}
