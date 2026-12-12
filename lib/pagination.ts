import {
  LENS_TYPE_VALUES,
  normalizeMaterialValue,
  type LensTypeValue,
  type ProductKind,
} from "@/lib/products";

/**
 * Pure, server-safe URL-param helpers for every listing surface
 * (storefront shop, new arrivals, admin catalogs). No `next/*` imports so
 * client wrappers can reuse `buildHref`.
 */

export type RawSearchParams = Record<string, string | string[] | undefined>;

export const PER_PAGE_OPTIONS = [12, 24, 48] as const;
export type PerPage = (typeof PER_PAGE_OPTIONS)[number];

export const SHOP_VIEWS = ["grid", "list"] as const;
export type ShopView = (typeof SHOP_VIEWS)[number];

export const ADMIN_VIEWS = ["table", "grid"] as const;
export type AdminView = (typeof ADMIN_VIEWS)[number];

export type ShopSort =
  | "featured"
  | "name-asc"
  | "name-desc"
  | "price-asc"
  | "price-desc";

export const SHOP_SORTS: ShopSort[] = [
  "featured",
  "name-asc",
  "name-desc",
  "price-asc",
  "price-desc",
];

export type ShopCategory = "all" | ProductKind;

export const SHOP_CATEGORIES: ShopCategory[] = [
  "all",
  "frames",
  "lenses",
  "solutions",
];

export type ShopParams = {
  page: number;
  perPage: PerPage;
  view: ShopView;
  category: ShopCategory;
  q: string;
  sort: ShopSort;
  /** USD dollars. */
  minPrice?: number;
  maxPrice?: number;
  inStock: boolean;
  onSale: boolean;
  expiringSoon: boolean;
  material: string[];
  lensType: LensTypeValue[];
};

export type AdminStatusFilter = "all" | "active" | "inactive";
export type AdminStockFilter = "all" | "in" | "low" | "out";
export type AdminExpiryFilter = "all" | "safe" | "expiring" | "expired";

export type AdminProductParams = {
  page: number;
  perPage: PerPage;
  view: AdminView;
  q: string;
  status: AdminStatusFilter;
  stock: AdminStockFilter;
  onSale: boolean;
  material: string[];
  lensType: LensTypeValue[];
  expiry: AdminExpiryFilter;
};

export const SHOP_DEFAULTS: Record<string, string> = {
  perPage: "12",
  view: "grid",
  category: "all",
  sort: "featured",
};

export const ADMIN_DEFAULTS: Record<string, string> = {
  perPage: "24",
  view: "table",
  status: "all",
  stock: "all",
  expiry: "all",
};

function firstValue(
  raw: RawSearchParams,
  key: string,
): string | undefined {
  const value = raw[key];
  if (Array.isArray(value)) return value[0];
  return value;
}

function parsePage(raw: RawSearchParams): number {
  const n = Number.parseInt(firstValue(raw, "page") ?? "", 10);
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

function parsePerPage(
  raw: RawSearchParams,
  defaultPerPage: PerPage,
): PerPage {
  const n = Number.parseInt(firstValue(raw, "perPage") ?? "", 10);
  return (PER_PAGE_OPTIONS as readonly number[]).includes(n)
    ? (n as PerPage)
    : defaultPerPage;
}

export function parsePageParams(
  raw: RawSearchParams,
  opts: {
    defaultPerPage?: PerPage;
    defaultView?: string;
    views?: readonly string[];
  } = {},
): { page: number; perPage: PerPage; view: string } {
  const views = opts.views ?? SHOP_VIEWS;
  const view = firstValue(raw, "view");
  return {
    page: parsePage(raw),
    perPage: parsePerPage(raw, opts.defaultPerPage ?? 12),
    view:
      view && views.includes(view) ? view : (opts.defaultView ?? views[0]),
  };
}

function parseToggle(raw: RawSearchParams, key: string): boolean {
  const value = firstValue(raw, key);
  return value === "1" || value === "true";
}

function parseCsvList(raw: RawSearchParams, key: string): string[] {
  const values = raw[key];
  const flat = Array.isArray(values) ? values.join(",") : (values ?? "");
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of flat.split(",")) {
    const trimmed = part.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      out.push(trimmed);
    }
  }
  return out;
}

function parseMaterialList(raw: RawSearchParams): string[] {
  const out: string[] = [];
  for (const value of parseCsvList(raw, "material")) {
    const normalized = normalizeMaterialValue(value);
    if (normalized && !out.includes(normalized)) out.push(normalized);
  }
  return out;
}

function parseLensTypeList(raw: RawSearchParams): LensTypeValue[] {
  const out: LensTypeValue[] = [];
  for (const value of parseCsvList(raw, "lensType")) {
    const upper = value.trim().toUpperCase() as LensTypeValue;
    if (LENS_TYPE_VALUES.includes(upper) && !out.includes(upper)) {
      out.push(upper);
    }
  }
  return out;
}

function parsePrice(raw: RawSearchParams, key: string): number | undefined {
  const value = firstValue(raw, key);
  if (value === undefined || value.trim() === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export function parseShopParams(raw: RawSearchParams): ShopParams {
  const { page, perPage, view } = parsePageParams(raw, {
    defaultPerPage: 12,
    defaultView: "grid",
    views: SHOP_VIEWS,
  });
  const categoryValue = firstValue(raw, "category");
  const category: ShopCategory =
    categoryValue && SHOP_CATEGORIES.includes(categoryValue as ShopCategory)
      ? (categoryValue as ShopCategory)
      : "all";
  const sortValue = firstValue(raw, "sort");
  const sort: ShopSort =
    sortValue && SHOP_SORTS.includes(sortValue as ShopSort)
      ? (sortValue as ShopSort)
      : "featured";
  let minPrice = parsePrice(raw, "minPrice");
  let maxPrice = parsePrice(raw, "maxPrice");
  if (
    minPrice !== undefined &&
    maxPrice !== undefined &&
    minPrice > maxPrice
  ) {
    minPrice = undefined;
    maxPrice = undefined;
  }
  return {
    page,
    perPage,
    view: view as ShopView,
    category,
    q: (firstValue(raw, "q") ?? "").trim(),
    sort,
    minPrice,
    maxPrice,
    inStock: parseToggle(raw, "inStock"),
    onSale: parseToggle(raw, "onSale"),
    expiringSoon: parseToggle(raw, "expiringSoon"),
    material: parseMaterialList(raw),
    lensType: parseLensTypeList(raw),
  };
}

export function parseAdminProductParams(
  raw: RawSearchParams,
): AdminProductParams {
  const { page, perPage, view } = parsePageParams(raw, {
    defaultPerPage: 24,
    defaultView: "table",
    views: ADMIN_VIEWS,
  });
  const statusValue = firstValue(raw, "status");
  const stockValue = firstValue(raw, "stock");
  const expiryValue = firstValue(raw, "expiry");
  return {
    page,
    perPage,
    view: view as AdminView,
    q: (firstValue(raw, "q") ?? "").trim(),
    status:
      statusValue === "active" || statusValue === "inactive"
        ? statusValue
        : "all",
    stock:
      stockValue === "in" || stockValue === "low" || stockValue === "out"
        ? stockValue
        : "all",
    onSale: parseToggle(raw, "onSale"),
    material: parseMaterialList(raw),
    lensType: parseLensTypeList(raw),
    expiry:
      expiryValue === "safe" ||
      expiryValue === "expiring" ||
      expiryValue === "expired"
        ? expiryValue
        : "all",
  };
}

/** Serialize parsed shop params to a URL record, omitting defaults. */
export function shopParamsToRecord(
  params: ShopParams,
): Record<string, string> {
  const record: Record<string, string> = {};
  if (params.page > 1) record.page = String(params.page);
  if (params.perPage !== 12) record.perPage = String(params.perPage);
  if (params.view !== "grid") record.view = params.view;
  if (params.category !== "all") record.category = params.category;
  if (params.q) record.q = params.q;
  if (params.sort !== "featured") record.sort = params.sort;
  if (params.minPrice !== undefined)
    record.minPrice = String(params.minPrice);
  if (params.maxPrice !== undefined)
    record.maxPrice = String(params.maxPrice);
  if (params.inStock) record.inStock = "1";
  if (params.onSale) record.onSale = "1";
  if (params.expiringSoon) record.expiringSoon = "1";
  if (params.material.length > 0) record.material = params.material.join(",");
  if (params.lensType.length > 0) record.lensType = params.lensType.join(",");
  return record;
}

/** Serialize parsed admin params to a URL record, omitting defaults. */
export function adminParamsToRecord(
  params: AdminProductParams,
): Record<string, string> {
  const record: Record<string, string> = {};
  if (params.page > 1) record.page = String(params.page);
  if (params.perPage !== 24) record.perPage = String(params.perPage);
  if (params.view !== "table") record.view = params.view;
  if (params.q) record.q = params.q;
  if (params.status !== "all") record.status = params.status;
  if (params.stock !== "all") record.stock = params.stock;
  if (params.onSale) record.onSale = "1";
  if (params.material.length > 0) record.material = params.material.join(",");
  if (params.lensType.length > 0) record.lensType = params.lensType.join(",");
  if (params.expiry !== "all") record.expiry = params.expiry;
  return record;
}

export type PageWindowItem = number | "ellipsis";

export function pageWindow(
  page: number,
  totalPages: number,
): PageWindowItem[] {
  if (totalPages <= 0) return [];
  const current = Math.min(Math.max(page, 1), totalPages);
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set<number>([
    1,
    totalPages,
    current - 1,
    current,
    current + 1,
  ]);
  const sorted = [...pages]
    .filter((n) => n >= 1 && n <= totalPages)
    .sort((a, b) => a - b);
  const out: PageWindowItem[] = [];
  for (const n of sorted) {
    const last = out[out.length - 1];
    if (typeof last === "number" && n - last > 1) out.push("ellipsis");
    out.push(n);
  }
  return out;
}

export function showingRange(
  page: number,
  perPage: number,
  total: number,
): { from: number; to: number } {
  if (total <= 0) return { from: 0, to: 0 };
  const effective = Math.min(Math.max(page, 1), Math.ceil(total / perPage));
  return {
    from: (effective - 1) * perPage + 1,
    to: Math.min(effective * perPage, total),
  };
}

export function clampPage(page: number, totalPages: number): number {
  if (totalPages <= 0) return 1;
  return Math.min(Math.max(page, 1), totalPages);
}

export function totalPagesFor(total: number, perPage: number): number {
  return total <= 0 ? 0 : Math.ceil(total / perPage);
}

export type HrefOverrides = Record<
  string,
  string | string[] | number | boolean | null | undefined
>;

/**
 * Build a listing href preserving `current` params. `null`/`undefined`/
 * `false`/"" removes a key, arrays join with commas, `page=1` and any
 * `defaults` values are dropped. Any override other than an explicit
 * `page` resets pagination (filter/search/sort changes restart at page 1).
 */
export function buildHref(
  basePath: string,
  current: Record<string, string | string[] | undefined>,
  overrides: HrefOverrides = {},
  opts: { defaults?: Record<string, string> } = {},
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(current)) {
    const normalized = Array.isArray(value) ? value[0] : value;
    if (normalized !== undefined && normalized !== "") {
      params.set(key, normalized);
    }
  }
  for (const [key, value] of Object.entries(overrides)) {
    if (value === null || value === undefined || value === false || value === "") {
      params.delete(key);
    } else if (Array.isArray(value)) {
      if (value.length === 0) params.delete(key);
      else params.set(key, value.join(","));
    } else {
      params.set(key, String(value));
    }
  }
  if (!("page" in overrides) && Object.keys(overrides).length > 0) {
    params.delete("page");
  }
  if (params.get("page") === "1") params.delete("page");
  for (const [key, defaultValue] of Object.entries(opts.defaults ?? {})) {
    if (params.get(key) === defaultValue) params.delete(key);
  }
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}
