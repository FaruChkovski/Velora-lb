/**
 * Pure parser / classifier for `lib/all-stock.csv` (the local import source).
 * No DB, no fs — callers pass the file text in — so this stays unit-testable.
 * Columns are mapped by header name (the file has a trailing empty column).
 * Barcode is preserved verbatim as a string (leading zeros / mixed case are
 * significant); it is only upper-cased for grouping, never numeric-parsed.
 */

export type ImportKind = "FRAMES" | "LENSES" | "SOLUTIONS";

export type ParsedVariant = {
  csvId: string | null;
  supplierRef: string | null;
  variantKey: string;
  description: string | null;
  /** Text before ` Code::` (kept verbatim, e.g. "Male P"), or null. */
  audience: string | null;
  /** Text after `::`, trimmed, or null. */
  colorLabel: string | null;
  size: string | null;
  colorHex: string | null;
  tintCode: string | null;
  sph: string | null; // decimal string for Prisma Decimal(6,2)
  cyl: string | null;
  finalCostCents: number;
  priceCents: number;
  stockQty: number;
  kind: ImportKind;
  material: string | null;
};

export type ParsedProduct = {
  /** Normalized barcode (upper, trimmed). */
  barcode: string;
  /** Product id slug derived from the barcode. */
  id: string;
  kind: ImportKind;
  material: string | null;
  /** First-seen description (raw), used for name synthesis. */
  firstDescription: string | null;
  sortOrder: number;
  variants: ParsedVariant[];
};

export type ImportReport = {
  rowsIn: number;
  rowsSkipped: number;
  skippedReasons: Record<string, number>;
  distinctBarcodes: number;
  variantCount: number;
  mergedDupes: number;
  kindVariantCounts: Record<ImportKind, number>;
  kindProductCounts: Record<ImportKind, number>;
  zeroQtyVariants: number;
  zeroQtyProducts: number;
  invalidHex: number;
  invalidMoney: number;
  invalidQty: number;
  invalidSphCyl: number;
  crossKindBarcodes: string[];
  distinctSuppliersByBarcode: number; // barcodes seen with >1 supplier ref
};

export type PhotoMatch = {
  id: string;
  name: string;
  compareAtPriceCents: number | null;
  images: string[];
};

/** RFC4180-ish CSV parser: quoted fields, escaped quotes, CRLF. */
export function parseCsvText(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field); field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(field); field = "";
      rows.push(row); row = [];
    } else field += ch;
  }
  if (field.length > 0 || row.length > 0) { row.push(field); rows.push(row); }
  return rows;
}

/** Decimal string -> cents without floating point. Returns null if invalid. */
export function moneyToCents(raw: string): number | null {
  const s = raw.trim().replace(/[$,%\s]/g, "");
  if (!s) return null;
  const m = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(s);
  if (!m) {
    // Allow >2 decimals by rounding half-up on the third digit.
    const m2 = /^(-?)(\d+)\.(\d+)$/.exec(s);
    if (!m2) return null;
    const cents = Number(m2[2]) * 100 + Number((m2[3] + "00").slice(0, 2));
    const rounded = Number(m2[3][2] ?? "0") >= 5 ? cents + 1 : cents;
    return m2[1] === "-" ? -rounded : rounded;
  }
  const cents = Number(m[2]) * 100 + Number((m[3] ?? "").padEnd(2, "0") || "0");
  return m[1] === "-" ? -cents : cents;
}

function cleanNullish(v: string | undefined, sentinels: string[]): string | null {
  const t = (v ?? "").trim();
  if (!t) return null;
  if (sentinels.some((s) => s.toLowerCase() === t.toLowerCase())) return null;
  return t;
}

export function normalizeMaterial(v: string | undefined): string | null {
  return cleanNullish(v, ["None", "UNKNOWN"]);
}
export function normalizeSize(v: string | undefined): string | null {
  return cleanNullish(v, ["UNKNOWN"]);
}
export function normalizeTint(v: string | undefined): string | null {
  return cleanNullish(v, ["Unknown"]);
}

export function normalizeHex(v: string | undefined): { hex: string | null; invalid: boolean } {
  const t = (v ?? "").trim().toLowerCase();
  if (!t) return { hex: null, invalid: false };
  if (/^#[0-9a-f]{6}$/.test(t)) return { hex: t, invalid: false };
  return { hex: null, invalid: true };
}

export function parseSphCyl(v: string | undefined): { value: string | null; invalid: boolean } {
  const t = (v ?? "").trim();
  if (!t) return { value: null, invalid: false };
  if (/^plano$/i.test(t)) return { value: "0.00", invalid: false };
  const n = Number(t);
  if (!Number.isFinite(n)) return { value: null, invalid: true };
  // Canonical 2dp string for Decimal(6,2)
  return { value: n.toFixed(2), invalid: false };
}

export function parseDescription(description: string | null): { audience: string | null; colorLabel: string | null } {
  if (!description) return { audience: null, colorLabel: null };
  const idx = description.indexOf("::");
  if (idx === -1) return { audience: null, colorLabel: null };
  const before = description.slice(0, idx).trim();
  const after = description.slice(idx + 2).trim();
  // audience = text before " Code::" — i.e. strip a trailing " Code" word if present.
  const audience = before.replace(/\s+Code$/i, "").trim() || null;
  return { audience, colorLabel: after || null };
}

/** Classify a row (Decision 10). Readers (`Male +3.50 Code::…`) stay FRAMES. */
export function classifyKind(row: {
  description: string | null;
  sph: string | null;
  cyl: string | null;
}): ImportKind {
  const desc = (row.description ?? "").trim();
  if (row.sph !== null || row.cyl !== null) return "LENSES";
  if (/^-?\d+(?:\.\d+)?sph$/i.test(desc)) return "LENSES";
  if (/^-?\d+(?:\.\d+)?-\d+(?:\.\d+)?$/.test(desc)) return "LENSES";
  if (/ml$/i.test(desc) || /\b\d+\s*ml\b/i.test(desc)) return "SOLUTIONS";
  return "FRAMES";
}

export function normalizeDescriptionForKey(desc: string | null): string {
  return (desc ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Variant identity within a product. Description (normalized) MUST be part of
 * the key: diopter often exists only in Description with Sph/Cyl empty, so a
 * key from structured fields alone would collapse distinct readers/lenses.
 */
export function buildVariantKey(v: {
  size: string | null;
  colorHex: string | null;
  tintCode: string | null;
  sph: string | null;
  cyl: string | null;
  description: string | null;
}): string {
  return [
    v.size ?? "",
    v.colorHex ?? "",
    v.tintCode ?? "",
    v.sph ?? "",
    v.cyl ?? "",
    normalizeDescriptionForKey(v.description),
  ]
    .map((p) => p.trim().toLowerCase())
    .join("|");
}

export function slugifyBarcode(barcode: string): string {
  const s = barcode
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return s || "product";
}

export function parseStockCsv(text: string): { products: ParsedProduct[]; report: ImportReport } {
  const rows = parseCsvText(text);
  const report: ImportReport = {
    rowsIn: 0,
    rowsSkipped: 0,
    skippedReasons: {},
    distinctBarcodes: 0,
    variantCount: 0,
    mergedDupes: 0,
    kindVariantCounts: { FRAMES: 0, LENSES: 0, SOLUTIONS: 0 },
    kindProductCounts: { FRAMES: 0, LENSES: 0, SOLUTIONS: 0 },
    zeroQtyVariants: 0,
    zeroQtyProducts: 0,
    invalidHex: 0,
    invalidMoney: 0,
    invalidQty: 0,
    invalidSphCyl: 0,
    crossKindBarcodes: [],
    distinctSuppliersByBarcode: 0,
  };
  const skip = (reason: string) => {
    report.rowsSkipped++;
    report.skippedReasons[reason] = (report.skippedReasons[reason] ?? 0) + 1;
  };
  if (rows.length === 0) return { products: [], report };

  const header = rows[0].map((h) => h.trim());
  const col = (name: string) => header.indexOf(name);
  const idx = {
    id: col("ID"),
    supRef: col("Sup. Ref."),
    barcode: col("Barcode"),
    description: col("Description"),
    size: col("Size"),
    color: col("Color"),
    tint: col("T. Color"),
    finalCost: col("Final Cost"),
    price: col("Price"),
    material: col("Material"),
    sph: col("Sph"),
    cyl: col("Cyl"),
    qty: col("Qty"),
  };
  const get = (r: string[], i: number) => (i >= 0 ? (r[i] ?? "") : "");

  type Acc = {
    barcode: string;
    id: string;
    kindCounts: Record<ImportKind, number>;
    firstKind: ImportKind;
    material: string | null;
    firstDescription: string | null;
    sortOrder: number;
    byKey: Map<string, ParsedVariant>;
    suppliers: Set<string>;
  };
  const accs = new Map<string, Acc>();
  let order = 0;

  for (let r = 1; r < rows.length; r++) {
    const raw = rows[r];
    if (raw.every((c) => !c.trim())) { skip("blank"); continue; }
    const csvIdRaw = get(raw, idx.id).trim();
    if (!csvIdRaw || /^total/i.test(csvIdRaw)) { skip("footer"); continue; }
    const barcodeRaw = get(raw, idx.barcode); // verbatim — never numeric-parse
    const barcode = barcodeRaw.trim().toUpperCase();
    if (!barcode) { skip("no-barcode"); continue; }
    report.rowsIn++;

    const description = get(raw, idx.description).trim() || null;
    const { audience, colorLabel } = parseDescription(description);
    const size = normalizeSize(get(raw, idx.size));
    const hexRes = normalizeHex(get(raw, idx.color));
    if (hexRes.invalid) report.invalidHex++;
    const tintCode = normalizeTint(get(raw, idx.tint));
    const sphRes = parseSphCyl(get(raw, idx.sph));
    const cylRes = parseSphCyl(get(raw, idx.cyl));
    if (sphRes.invalid || cylRes.invalid) report.invalidSphCyl++;

    const costCents = moneyToCents(get(raw, idx.finalCost));
    const priceCents = moneyToCents(get(raw, idx.price));
    if (costCents === null || priceCents === null) report.invalidMoney++;
    const finalCostCents = Math.max(0, costCents ?? 0);
    const price = Math.max(0, priceCents ?? 0);

    const qtyRaw = get(raw, idx.qty).trim();
    let qty = Number.parseInt(qtyRaw, 10);
    if (!Number.isFinite(qty) || qty < 0 || !/^-?\d+$/.test(qtyRaw)) {
      report.invalidQty++;
      qty = 0;
    }
    const material = normalizeMaterial(get(raw, idx.material));
    const kind = classifyKind({ description, sph: sphRes.value, cyl: cylRes.value });
    const supplierRef = get(raw, idx.supRef).trim() || null;

    let acc = accs.get(barcode);
    if (!acc) {
      acc = {
        barcode,
        id: slugifyBarcode(barcode),
        kindCounts: { FRAMES: 0, LENSES: 0, SOLUTIONS: 0 },
        firstKind: kind,
        material,
        firstDescription: description,
        sortOrder: order++,
        byKey: new Map(),
        suppliers: new Set(),
      };
      accs.set(barcode, acc);
    }
    acc.kindCounts[kind]++;
    if (supplierRef) acc.suppliers.add(supplierRef);
    if (!acc.material && material) acc.material = material;

    const variantKey = buildVariantKey({
      size, colorHex: hexRes.hex, tintCode, sph: sphRes.value, cyl: cylRes.value, description,
    });
    const existing = acc.byKey.get(variantKey);
    if (existing) {
      existing.stockQty += qty;
      report.mergedDupes++;
    } else {
      acc.byKey.set(variantKey, {
        csvId: csvIdRaw || null,
        supplierRef,
        variantKey,
        description,
        audience,
        colorLabel,
        size,
        colorHex: hexRes.hex,
        tintCode,
        sph: sphRes.value,
        cyl: cylRes.value,
        finalCostCents,
        priceCents: price,
        stockQty: qty,
        kind,
        material,
      });
    }
  }

  const products: ParsedProduct[] = [];
  for (const acc of accs.values()) {
    // Majority kind (first wins ties via insertion order of firstKind check).
    let kind = acc.firstKind;
    let best = -1;
    (Object.keys(acc.kindCounts) as ImportKind[]).forEach((k) => {
      if (acc.kindCounts[k] > best) { best = acc.kindCounts[k]; kind = k; }
    });
    const kindsPresent = (Object.keys(acc.kindCounts) as ImportKind[]).filter((k) => acc.kindCounts[k] > 0);
    if (kindsPresent.length > 1) report.crossKindBarcodes.push(acc.barcode);
    if (acc.suppliers.size > 1) report.distinctSuppliersByBarcode++;

    const variants = [...acc.byKey.values()];
    const product: ParsedProduct = {
      barcode: acc.barcode,
      id: acc.id,
      kind,
      material: acc.material,
      firstDescription: acc.firstDescription,
      sortOrder: acc.sortOrder,
      variants,
    };
    products.push(product);
    report.kindProductCounts[kind]++;
    for (const v of variants) {
      report.variantCount++;
      report.kindVariantCounts[v.kind]++;
      if (v.stockQty === 0) report.zeroQtyVariants++;
    }
    if (variants.every((v) => v.stockQty === 0)) report.zeroQtyProducts++;
  }
  report.distinctBarcodes = products.length;
  products.sort((a, b) => a.sortOrder - b.sortOrder);
  return { products, report };
}

/** Human variant label from structured fields (storefront + snapshots). */
export function variantLabel(v: {
  size?: string | null;
  colorHex?: string | null;
  tintCode?: string | null;
  colorLabel?: string | null;
  sph?: string | number | null;
  cyl?: string | number | null;
  description?: string | null;
}): string {
  const parts: string[] = [];
  const fmt = (n: string | number) => {
    const num = typeof n === "number" ? n : Number(n);
    return Number.isFinite(num) ? num.toFixed(2) : String(n);
  };
  if (v.sph != null && v.sph !== "") parts.push(`Sph ${fmt(v.sph)}`);
  if (v.cyl != null && v.cyl !== "") parts.push(`Cyl ${fmt(v.cyl)}`);
  if (v.size) parts.push(v.size);
  if (v.colorLabel) parts.push(v.colorLabel);
  else if (v.tintCode) parts.push(v.tintCode);
  if (v.description && parts.length === 0) parts.push(v.description);
  else if (v.description && !v.colorLabel && !v.size && v.sph == null) {
    // Diopter-only descriptions (readers/lenses) carry the distinguishing text.
    if (!parts.some((p) => v.description!.includes(p))) parts.push(v.description);
  }
  return parts.join(" · ") || v.description || "Standard";
}

/** Keyed photo/JSON match input: normalized last token of the JSON name. */
export function photoToken(name: string): string {
  const last = (name.trim().split(/\s+/).pop() ?? "").toUpperCase();
  return last.replace(/\/S$/i, "").replace(/[^A-Z0-9]/g, "");
}

export function buildPhotoMap(
  rows: Array<{ id: string; name: string; compareAtPrice?: number; images: string[] }>,
): Map<string, PhotoMatch> {
  const map = new Map<string, PhotoMatch>();
  for (const r of rows) {
    const tok = photoToken(r.name);
    if (!tok || map.has(tok)) continue;
    map.set(tok, {
      id: r.id,
      name: r.name,
      compareAtPriceCents: r.compareAtPrice ? Math.round(r.compareAtPrice * 100) : null,
      images: r.images ?? [],
    });
  }
  return map;
}

export function synthesizeName(p: { barcode: string; kind: ImportKind; firstDescription: string | null; variants: ParsedVariant[] }): string {
  const desc = p.firstDescription?.trim();
  if (p.kind === "LENSES") {
    const v = p.variants[0];
    const sph = v?.sph ? Number(v.sph).toFixed(2) : null;
    const cyl = v?.cyl ? Number(v.cyl).toFixed(2) : null;
    if (sph && cyl) return `${sph}/${cyl} ${p.barcode}`;
    if (sph) return `${sph} ${p.barcode}`;
    if (desc) return `${desc} ${p.barcode}`.trim();
    return p.barcode;
  }
  if (p.kind === "SOLUTIONS") {
    return desc ? `${desc} ${p.barcode}`.trim() : p.barcode;
  }
  // FRAMES: audience + barcode, e.g. "Male AJ3031"
  const aud = p.variants.find((v) => v.audience)?.audience;
  if (aud) return `${aud} ${p.barcode}`;
  if (desc) return `${desc} ${p.barcode}`.trim();
  return p.barcode;
}
