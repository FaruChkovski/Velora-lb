"use client";

import { useCallback, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { LensType, ProductKind } from "@prisma/client";
import { upload } from "@vercel/blob/client";
import imageCompression from "browser-image-compression";
import { createProduct, updateProduct, type ProductInput } from "@/lib/admin/actions";
import {
  MAX_PRODUCT_IMAGES,
  MAX_PRODUCT_IMAGE_BYTES,
  PRODUCT_IMAGE_MAX_DIMENSION,
  PRODUCT_IMAGE_QUALITY,
  PRODUCT_IMAGE_TYPES,
  productImageType,
  sanitizeImagePathname,
} from "@/lib/admin/imageUpload";
import { LENS_TYPE_LABELS } from "@/lib/admin/labels";
import type { ProductDto } from "@/lib/admin/queries";
import { CloseIcon } from "@/components/icons";
import { useFocusTrap, useScrollLock } from "@/components/useOverlay";

const inputClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-ink/40 focus:bg-surface";

const labelClass = "mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink";

type LensKind = "LENSES" | "SOLUTIONS";

type VariantRow = {
  id?: string;
  csvId: string;
  description: string;
  size: string;
  colorHex: string;
  tintCode: string;
  colorLabel: string;
  sph: string;
  cyl: string;
  price: string;
  cost: string;
  stock: string;
  trackStock: boolean;
  isActive: boolean;
};

function initialVariants(
  product: ProductDto | null,
  fallbackPrice: string,
  fallbackStock: string,
): VariantRow[] {
  if (product?.variants && product.variants.length > 0) {
    return product.variants.map((v) => ({
      id: v.id,
      csvId: v.csvId ?? "",
      description: v.description ?? "",
      size: v.size ?? "",
      colorHex: v.colorHex ?? "",
      tintCode: v.tintCode ?? "",
      colorLabel: v.colorLabel ?? "",
      sph: v.sph ?? "",
      cyl: v.cyl ?? "",
      price: String(v.priceCents / 100),
      cost: String(v.finalCostCents / 100),
      stock: String(v.stockQty),
      trackStock: v.trackStock,
      isActive: v.isActive,
    }));
  }
  return [
    {
      csvId: "",
      description: "",
      size: "",
      colorHex: "",
      tintCode: "",
      colorLabel: "",
      sph: "",
      cyl: "",
      price: fallbackPrice,
      cost: "0",
      stock: fallbackStock,
      trackStock: false,
      isActive: true,
    },
  ];
}

export function ProductFormModal({
  product,
  group,
  open,
  onClose,
}: {
  product: ProductDto | null;
  group: "frames" | "lensCare";
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const panelRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => onClose(), [onClose]);
  useScrollLock(open);
  useFocusTrap(panelRef, open, close);

  const isEdit = product !== null;
  const isLens = group === "lensCare";

  const [name, setName] = useState(product?.name ?? "");
  const [price, setPrice] = useState(product ? String(product.priceCents / 100) : "");
  const [compareAt, setCompareAt] = useState(
    product?.compareAtPriceCents ? String(product.compareAtPriceCents / 100) : "",
  );
  const [material, setMaterial] = useState(product?.material ?? "");
  const [lensSpec, setLensSpec] = useState(product?.lensSpec ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [imageUrls, setImageUrls] = useState<string[]>(() => [...(product?.images ?? [])]);
  const [specs, setSpecs] = useState((product?.specs ?? []).join("\n"));
  const [isNew, setIsNew] = useState(product?.isNew ?? false);
  const [isFeatured, setIsFeatured] = useState(product?.isFeatured ?? false);
  const [isActive, setIsActive] = useState(product?.isActive ?? true);
  const [stockQty, setStockQty] = useState(String(product?.stockQty ?? 0));
  const [sortOrder, setSortOrder] = useState(String(product?.sortOrder ?? 0));
  const [lensKind, setLensKind] = useState<LensKind>(
    product?.kind === "SOLUTIONS" ? "SOLUTIONS" : "LENSES",
  );
  const [lensType, setLensType] = useState<LensType | "">(product?.lensType ?? "");
  const [packSize, setPackSize] = useState(product?.packSize ?? "");
  const [expiresAt, setExpiresAt] = useState(product?.expiresAt ?? "");
  const [barcode, setBarcode] = useState(product?.barcode ?? "");
  const [variants, setVariants] = useState<VariantRow[]>(() =>
    initialVariants(
      product,
      product ? String(product.priceCents / 100) : "",
      String(product?.stockQty ?? 0),
    ),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    if (!files.length) return;
    setError(null);
    for (const file of files) {
      if (!(PRODUCT_IMAGE_TYPES as readonly string[]).includes(productImageType(file))) {
        setError(`“${file.name}” is not a JPEG, PNG or WebP.`);
        return;
      }
      if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
        setError(`“${file.name}” is larger than 10 MB.`);
        return;
      }
    }
    if (imageUrls.length + files.length > MAX_PRODUCT_IMAGES) {
      setError(
        `A product can have at most ${MAX_PRODUCT_IMAGES} images. Remove some images before adding more.`,
      );
      return;
    }
    setUploading(true);
    const failures: string[] = [];
    let uploaded = 0;
    try {
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        const position = `${i + 1}/${files.length}`;
        try {
          let candidate: File = file;
          setUploadStatus(`Compressing ${position}…`);
          try {
            const compressed = await imageCompression(file, {
              initialQuality: PRODUCT_IMAGE_QUALITY,
              maxWidthOrHeight: PRODUCT_IMAGE_MAX_DIMENSION,
              useWebWorker: true,
              libURL:
                "https://cdn.jsdelivr.net/npm/browser-image-compression@2.0.2/dist/browser-image-compression.js",
            });
            if (compressed.size < file.size) candidate = compressed;
          } catch {
            candidate = file;
          }
          if (
            !(PRODUCT_IMAGE_TYPES as readonly string[]).includes(productImageType(candidate))
          ) {
            if (
              candidate !== file &&
              (PRODUCT_IMAGE_TYPES as readonly string[]).includes(productImageType(file))
            ) {
              candidate = file;
            } else {
              throw new Error("unsupported image type after compression");
            }
          }
          setUploadStatus(`Uploading ${position}… 0%`);
          const blob = await upload(
            sanitizeImagePathname(candidate.name || file.name),
            candidate,
            {
              access: "public",
              handleUploadUrl: "/api/upload",
              clientPayload: product?.id ?? "",
              onUploadProgress: (p) =>
                setUploadStatus(`Uploading ${position}… ${Math.round(p.percentage)}%`),
            },
          );
          setImageUrls((prev) => [...prev, blob.url]);
          uploaded += 1;
        } catch (err) {
          failures.push(
            `“${file.name}” — ${err instanceof Error ? err.message : "upload failed"}`,
          );
        }
      }
    } finally {
      setUploading(false);
      setUploadStatus(null);
    }
    if (failures.length > 0) {
      setError(
        uploaded > 0
          ? `Uploaded ${uploaded} of ${files.length} images. Failed: ${failures.join("; ")}.`
          : `Failed to upload: ${failures.join("; ")}.`,
      );
    }
  }

  function moveImage(index: number, delta: -1 | 1) {
    setImageUrls((prev) => {
      const nextIndex = index + delta;
      if (nextIndex < 0 || nextIndex >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
      return next;
    });
  }

  function makeCover(index: number) {
    setImageUrls((prev) => {
      if (index <= 0 || index >= prev.length) return prev;
      return [prev[index], ...prev.filter((_, i) => i !== index)];
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (uploading) return setError("Wait for the image upload to finish before saving.");

    const compareDollars = compareAt.trim() ? Number(compareAt) : null;
    if (!name.trim()) return setError("Name is required.");
    if (variants.length === 0) return setError("Add at least one variant.");
    for (const row of variants) {
      const rowPrice = Number(row.price);
      const rowCost = Number(row.cost || "0");
      const rowStock = Number(row.stock);
      if (!Number.isFinite(rowPrice) || rowPrice < 0) return setError("Every variant price must be zero or more.");
      if (!Number.isFinite(rowCost) || rowCost < 0) return setError("Every variant cost must be zero or more.");
      if (!Number.isFinite(rowStock) || rowStock < 0) return setError("Every variant stock must be zero or more.");
      if (row.colorHex.trim() && !/^#[0-9a-f]{6}$/i.test(row.colorHex.trim())) {
        return setError("Variant color must be a #rrggbb hex value.");
      }
    }
    if (isLens && !expiresAt) return setError("Expiry date is required for lens care.");

    const variantInputs = variants.map((row, i) => ({
      id: row.id,
      csvId: row.csvId.trim() || null,
      description: row.description.trim() || null,
      size: row.size.trim() || null,
      colorHex: row.colorHex.trim() || null,
      tintCode: row.tintCode.trim() || null,
      colorLabel: row.colorLabel.trim() || null,
      sph: row.sph.trim() || null,
      cyl: row.cyl.trim() || null,
      priceCents: Math.round(Number(row.price) * 100),
      finalCostCents: Math.round(Number(row.cost || "0") * 100),
      stockQty: Math.floor(Number(row.stock)),
      trackStock: row.trackStock,
      isActive: row.isActive,
      sortOrder: i,
    }));
    const minVariantPrice = Math.min(...variantInputs.map((v) => v.priceCents)) / 100;
    const priceDollars = isLens ? Number(price) : minVariantPrice;
    if (isLens && (!Number.isFinite(priceDollars) || priceDollars < 0)) {
      return setError("Price must be zero or more.");
    }
    const stock = variantInputs.reduce((s, v) => s + v.stockQty, 0);
    if (compareDollars !== null && compareDollars > 0 && compareDollars <= minVariantPrice) {
      return setError("Compare-at price must be higher than the price.");
    }

    const kind: ProductKind = isLens ? lensKind : "FRAMES";
    const input: ProductInput = {
      id: product?.id,
      barcode: barcode.trim() ? barcode.trim().toUpperCase() : null,
      name: name.trim(),
      kind,
      priceDollars,
      compareAtDollars: compareDollars,
      description: description.trim() || undefined,
      material: isLens ? null : material.trim() || null,
      lensSpec: isLens ? null : lensSpec.trim() || null,
      lensType: isLens && lensType ? lensType : null,
      packSize: isLens ? packSize.trim() || null : null,
      expiresAt: isLens ? expiresAt || null : null,
      stockQty: stock,
      isActive,
      isFeatured,
      isNew,
      sortOrder: Number(sortOrder) || 0,
      images: imageUrls,
      specs: specs.split("\n").map((s) => s.trim()).filter(Boolean),
      variants: variantInputs,
    };

    setBusy(true);
    const result = isEdit
      ? await updateProduct(product.id, input)
      : await createProduct(input);
    setBusy(false);
    if (result.ok) {
      onClose();
      router.refresh();
    } else {
      setError(result.error);
    }
  }

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className={[
          "fixed inset-0 z-[70] bg-ink/40 backdrop-blur-[3px] transition-opacity duration-300",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        ].join(" ")}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-form-title"
        aria-hidden={!open}
        inert={!open}
        className={[
          "fixed inset-0 z-[80] overflow-y-auto p-4 transition-opacity duration-300",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        ].join(" ")}
      >
        <div className="mx-auto my-8 w-full max-w-2xl rounded-card border border-border bg-surface p-6 shadow-2xl sm:p-8">
          <div className="flex items-start justify-between">
            <div>
              <p className="eyebrow">{isEdit ? "Edit product" : "New product"}</p>
              <h2 id="product-form-title" className="mt-1 font-display text-3xl text-ink">
                {isEdit ? product.name : isLens ? "Add lens care" : "Add frame"}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product form"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-ink hover:bg-ink hover:text-surface"
            >
              <CloseIcon width={18} height={18} />
            </button>
          </div>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="pf-name" className={labelClass}>Name / SKU</label>
              <input id="pf-name" required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="ACETATE G5981/S" />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {isLens ? (
                <div>
                  <label htmlFor="pf-price" className={labelClass}>Price ($)</label>
                  <input id="pf-price" required type="number" min="0" step="0.01" value={price} onChange={(e) => { setPrice(e.target.value); setVariants((prev) => prev.map((r, i) => (i === 0 ? { ...r, price: e.target.value } : r))); }} className={inputClass} />
                </div>
              ) : (
                <div>
                  <label htmlFor="pf-barcode" className={labelClass}>Barcode</label>
                  <input id="pf-barcode" value={barcode} onChange={(e) => setBarcode(e.target.value)} className={inputClass} placeholder="AJ3031" />
                </div>
              )}
              <div>
                <label htmlFor="pf-compare" className={labelClass}>Compare-at ($)</label>
                <input id="pf-compare" type="number" min="0" step="0.01" value={compareAt} onChange={(e) => setCompareAt(e.target.value)} className={inputClass} placeholder="Optional" />
              </div>
              {isLens ? (
                <div>
                  <label htmlFor="pf-stock" className={labelClass}>Stock qty</label>
                  <input id="pf-stock" required type="number" min="0" step="1" value={stockQty} onChange={(e) => { setStockQty(e.target.value); setVariants((prev) => prev.map((r, i) => (i === 0 ? { ...r, stock: e.target.value } : r))); }} className={inputClass} />
                </div>
              ) : (
                <div>
                  <label className={labelClass}>Variants</label>
                  <p className="py-3 text-sm text-muted">{variants.length} option{variants.length === 1 ? "" : "s"} below</p>
                </div>
              )}
            </div>

            {isLens ? (
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="pf-kind" className={labelClass}>Type</label>
                  <select id="pf-kind" value={lensKind} onChange={(e) => setLensKind(e.target.value as LensKind)} className={inputClass}>
                    <option value="LENSES">Contact lenses</option>
                    <option value="SOLUTIONS">Solution</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="pf-lenstype" className={labelClass}>Lens type</label>
                  <select id="pf-lenstype" value={lensType} onChange={(e) => setLensType(e.target.value as LensType | "")} className={inputClass}>
                    <option value="">—</option>
                    {(Object.keys(LENS_TYPE_LABELS) as LensType[]).map((t) => (
                      <option key={t} value={t}>{LENS_TYPE_LABELS[t]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="pf-pack" className={labelClass}>Pack size</label>
                  <input id="pf-pack" value={packSize} onChange={(e) => setPackSize(e.target.value)} className={inputClass} placeholder="30 lenses" />
                </div>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="pf-material" className={labelClass}>Material</label>
                  <input id="pf-material" value={material} onChange={(e) => setMaterial(e.target.value)} className={inputClass} placeholder="Acetate" />
                </div>
                <div>
                  <label htmlFor="pf-lensspec" className={labelClass}>Lens spec</label>
                  <input id="pf-lensspec" value={lensSpec} onChange={(e) => setLensSpec(e.target.value)} className={inputClass} placeholder="UV400 · Gradient" />
                </div>
              </div>
            )}

            {isLens ? (
              <div>
                <label htmlFor="pf-expires" className={labelClass}>Expiry date</label>
                <input id="pf-expires" required type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className={inputClass} />
              </div>
            ) : null}

            <fieldset>
              <legend className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink">
                {isLens ? "Default variant" : "Variants (options)"}
              </legend>
              <p className="mb-3 text-xs text-muted">
                Price and stock above are derived from these rows. Cost is admin-only and never shown on the storefront.
              </p>
              <div className="space-y-3">
                {variants.map((row, idx) => {
                  const setRow = (patch: Partial<VariantRow>) =>
                    setVariants((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)),
                    );
                  return (
                    <div key={row.id ?? `new-${idx}`} className="space-y-3 rounded-xl border border-border bg-background p-4">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                          Option {idx + 1}
                          {row.csvId ? ` · ${row.csvId}` : ""}
                        </p>
                        {!isLens && variants.length > 1 ? (
                          <button
                            type="button"
                            onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                            className="rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink hover:bg-background-alt"
                          >
                            Remove
                          </button>
                        ) : null}
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className={labelClass}>Description</label>
                          <input value={row.description} onChange={(e) => setRow({ description: e.target.value })} className={inputClass} placeholder="Male Code::Black" />
                        </div>
                        <div>
                          <label className={labelClass}>Color label</label>
                          <input value={row.colorLabel} onChange={(e) => setRow({ colorLabel: e.target.value })} className={inputClass} placeholder="Black" />
                        </div>
                        <div>
                          <label className={labelClass}>Size</label>
                          <input value={row.size} onChange={(e) => setRow({ size: e.target.value })} className={inputClass} placeholder="55/15" />
                        </div>
                        <div>
                          <label className={labelClass}>Color hex</label>
                          <input value={row.colorHex} onChange={(e) => setRow({ colorHex: e.target.value })} className={inputClass} placeholder="#000000" />
                        </div>
                        <div>
                          <label className={labelClass}>Tint code</label>
                          <input value={row.tintCode} onChange={(e) => setRow({ tintCode: e.target.value })} className={inputClass} placeholder="C1" />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className={labelClass}>Sph</label>
                            <input value={row.sph} onChange={(e) => setRow({ sph: e.target.value })} className={inputClass} placeholder="-2.00" />
                          </div>
                          <div>
                            <label className={labelClass}>Cyl</label>
                            <input value={row.cyl} onChange={(e) => setRow({ cyl: e.target.value })} className={inputClass} placeholder="-0.75" />
                          </div>
                        </div>
                        <div>
                          <label className={labelClass}>Price ($)</label>
                          <input type="number" min="0" step="0.01" value={row.price} onChange={(e) => setRow({ price: e.target.value })} className={inputClass} />
                        </div>
                        <div>
                          <label className={labelClass}>Final cost ($)</label>
                          <input type="number" min="0" step="0.01" value={row.cost} onChange={(e) => setRow({ cost: e.target.value })} className={inputClass} />
                        </div>
                        <div>
                          <label className={labelClass}>Stock</label>
                          <input type="number" min="0" step="1" value={row.stock} onChange={(e) => setRow({ stock: e.target.value })} className={inputClass} />
                        </div>
                        <div className="flex items-end gap-4 pb-2">
                          <label className="inline-flex items-center gap-2 text-sm text-ink">
                            <input type="checkbox" checked={row.trackStock} onChange={(e) => setRow({ trackStock: e.target.checked })} className="h-4 w-4 accent-ink" /> Track stock
                          </label>
                          <label className="inline-flex items-center gap-2 text-sm text-ink">
                            <input type="checkbox" checked={row.isActive} onChange={(e) => setRow({ isActive: e.target.checked })} className="h-4 w-4 accent-ink" /> Active
                          </label>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {!isLens ? (
                <button
                  type="button"
                  onClick={() =>
                    setVariants((prev) => [
                      ...prev,
                      {
                        csvId: "",
                        description: "",
                        size: "",
                        colorHex: "",
                        tintCode: "",
                        colorLabel: "",
                        sph: "",
                        cyl: "",
                        price: "0",
                        cost: "0",
                        stock: "0",
                        trackStock: true,
                        isActive: true,
                      },
                    ])
                  }
                  className="mt-3 inline-flex items-center rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink hover:bg-background-alt"
                >
                  + Add variant
                </button>
              ) : null}
            </fieldset>

            <div>
              <label htmlFor="pf-desc" className={labelClass}>Description</label>
              <textarea id="pf-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} />
            </div>

            <div>
              <span className={labelClass}>Product images</span>
              <p className="mb-3 text-xs text-muted">
                First image is the cover photo. Add up to {MAX_PRODUCT_IMAGES} images — new uploads
                are compressed (80% quality, longest side up to 2048px), added at the end, and saved
                when you save the product. Use the arrows or Make cover to reorder.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                hidden
                aria-label="Add product image files"
                onChange={handleFiles}
              />
              <button
                type="button"
                disabled={uploading || busy}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink hover:bg-background-alt disabled:opacity-50"
              >
                {uploading ? (uploadStatus ?? "Uploading…") : "Add Product Image"}
              </button>
              {imageUrls.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-3">
                  {imageUrls.map((src, idx) => (
                    <div key={`${src}-${idx}`} className="flex flex-col items-center gap-1.5">
                      <div className="relative h-24 w-24 overflow-hidden rounded-xl bg-background ring-1 ring-ink/5">
                        <Image src={src} alt="" fill sizes="96px" className="object-contain p-2" />
                        {idx === 0 ? (
                          <span className="absolute left-1 top-1 rounded-full bg-ink px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-surface">
                            Cover
                          </span>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-1">
                        {idx > 0 ? (
                          <button
                            type="button"
                            disabled={uploading || busy}
                            aria-label={`Make image ${idx + 1} the cover photo`}
                            onClick={() => makeCover(idx)}
                            className="rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink hover:bg-background-alt disabled:opacity-50"
                          >
                            Make cover
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={uploading || busy || idx === 0}
                          aria-label={`Move image ${idx + 1} left`}
                          onClick={() => moveImage(idx, -1)}
                          className="rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink hover:bg-background-alt disabled:opacity-50"
                        >
                          ←
                        </button>
                        <button
                          type="button"
                          disabled={uploading || busy || idx === imageUrls.length - 1}
                          aria-label={`Move image ${idx + 1} right`}
                          onClick={() => moveImage(idx, 1)}
                          className="rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink hover:bg-background-alt disabled:opacity-50"
                        >
                          →
                        </button>
                        <button
                          type="button"
                          disabled={uploading || busy}
                          aria-label={`Remove image ${idx + 1}`}
                          onClick={() => setImageUrls((prev) => prev.filter((_, i) => i !== idx))}
                          className="rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink hover:bg-background-alt disabled:opacity-50"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-muted">No images yet.</p>
              )}
            </div>

            <div>
              <label htmlFor="pf-specs" className={labelClass}>Specs (one per line)</label>
              <textarea id="pf-specs" rows={3} value={specs} onChange={(e) => setSpecs(e.target.value)} className={inputClass} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="pf-sort" className={labelClass}>Sort order</label>
                <input id="pf-sort" type="number" step="1" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className={inputClass} />
              </div>
              <fieldset className="flex flex-wrap items-end gap-4 pb-1">
                <label className="inline-flex items-center gap-2 text-sm text-ink">
                  <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="h-4 w-4 accent-ink" /> Active
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-ink">
                  <input type="checkbox" checked={isNew} onChange={(e) => setIsNew(e.target.checked)} className="h-4 w-4 accent-ink" /> New
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-ink">
                  <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} className="h-4 w-4 accent-ink" /> Featured
                </label>
              </fieldset>
            </div>

            {error ? (
              <p role="alert" className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">{error}</p>
            ) : null}

            <button
              type="submit"
              disabled={busy || uploading}
              className="inline-flex w-full items-center justify-center rounded-full bg-ink px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-surface transition-colors hover:bg-ink-strong disabled:opacity-50"
            >
              {busy ? "Saving…" : uploading ? "Uploading images…" : isEdit ? "Save changes" : "Create product"}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
