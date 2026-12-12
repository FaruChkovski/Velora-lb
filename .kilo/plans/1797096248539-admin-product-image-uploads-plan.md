# Admin Product Images: Multi-Upload to Vercel Blob + Client Compression — Implementation Plan

## Goal
In the admin product modal (create **and** edit, Frames + Lens Care), an admin picks a
**list of images**, each is **compressed client-side at 80% quality**, uploaded to
**Vercel Blob**, and the resulting Blob URLs are **saved to `Product.images`** in Postgres
when the product is saved.

## Current state (verified in repo — do not rewrite from scratch)
The base flow already exists as **uncommitted working-tree changes** (`git status` shows
them; prior plan `.kilo/plans/1797087063347-vercel-blob-product-images.md`). Keep it; this
plan audits it and adds the gaps below.

Already correct — verify only:
- `prisma/schema.prisma:110` — `Product.images String[]`. **No migration needed.**
- `package.json:22` — `@vercel/blob@^2.9.0` installed; `.env.example:18-21` documents
  `BLOB_READ_WRITE_TOKEN` (custom store names inject `<NAME>_READ_WRITE_TOKEN` instead).
- `app/api/upload/route.ts` — `handleUpload()` token route: `requireAdmin()` gate
  (`lib/admin/auth.ts:28`, DB role re-check), allowed types + 10 MB cap from
  `lib/admin/imageUpload.ts`, `addRandomSuffix: true`, token resolver accepts canonical
  or sole `*_READ_WRITE_TOKEN`, `onUploadCompleted` log-only by design.
- `components/admin/ProductFormModal.tsx:505-547` — `multiple` file input, sequential
  `upload()` from `@vercel/blob/client` (`access: "public"`, `handleUploadUrl: "/api/upload"`),
  thumbnail grid with Cover badge (first image) + Remove, `:243` sends
  `images: imageUrls`, submit disabled while `uploading` (`:179,579`).
- `lib/admin/actions.ts:374-382,463` — `validateProduct` allow-lists local `/…` paths and
  `https://*.public.blob.vercel-storage.com/` URLs; `productData()` trims/filters into Prisma.
  `createProduct`/`updateProduct` revalidate catalog + admin paths.
- `next.config.ts:12` — `images.remotePatterns` already allows `*.public.blob.vercel-storage.com`.
- Storefront/admin already render `images[0]` / gallery from the same array
  (`lib/catalog.ts:44-45,185-186`, `lib/admin/queries.ts:264`).

## Decisions (confirmed with user)
1. **Audit/harden the existing uncommitted implementation** — no rewrite.
2. **Persist on Save**: files go browser → Blob immediately; URLs hit the DB only via the
   existing create/update actions on Save (works for not-yet-created products; avoids the
   ~4.5 MB serverless body limit of server-side `put()`; Blob+Postgres has no cross-system
   transaction anyway). Cancelled edits may leave orphan blobs — accepted.
3. **Reorder + set-cover now; Blob deletion deferred**: list order is already meaningful
   (first = cover). Add reorder controls. Deleting the Blob object on Remove/save-diff is
   a follow-up (risks deleting a still-referenced blob if Save fails).
4. **Types/size**: JPEG/PNG/WebP, 10 MB per original file (pre-compression), enforced
   client-side and again server-side in the token route. HEIC out of scope.
5. **Batch cap + resilience**: max **10 images per product** (modal + `validateProduct`),
   sequential upload, **continue past a per-file failure** with a summary error.
6. **Client compression via library** (`browser-image-compression`): quality **0.8**,
   worker-based, longest side capped at 2048px.

## Step 0 — Provisioning check (unchanged from prior plan; verify, don't redo)
Confirm the Blob store exists and is connected to Production + Preview + Development with
a read-write token env var; locally `Select-String .env.local '^.*_READ_WRITE_TOKEN='`
(expect a value; never print/commit it). Missing token → uploads fail in the modal with
the SDK error, which the handler surfaces.

## Step 1 — Install compression library
```powershell
pnpm add browser-image-compression
```
Import it **only** in `components/admin/ProductFormModal.tsx` (client component). Do not
import it from `lib/admin/imageUpload.ts` — that module is also imported by the server
route (`app/api/upload/route.ts:4`).

## Step 2 — Shared constants (`lib/admin/imageUpload.ts`)
Add alongside existing `PRODUCT_IMAGE_TYPES` / `MAX_PRODUCT_IMAGE_BYTES`:
```ts
export const MAX_PRODUCT_IMAGES = 10;
export const PRODUCT_IMAGE_QUALITY = 0.8;
export const PRODUCT_IMAGE_MAX_DIMENSION = 2048;
```

## Step 3 — Rework `handleFiles` in `ProductFormModal.tsx:141-174`
1. **Validate the whole selection up front** (before any upload): each file's
   `productImageType(file)` ∈ `PRODUCT_IMAGE_TYPES` and `file.size ≤ MAX_PRODUCT_IMAGE_BYTES`;
   `imageUrls.length + files.length ≤ MAX_PRODUCT_IMAGES`. On violation: set one clear
   error, upload nothing from this selection.
2. **Sequential loop with per-file try/catch** (replace stop-on-first-error):
   - Compress: `await imageCompression(file, { initialQuality: PRODUCT_IMAGE_QUALITY,
     maxWidthOrHeight: PRODUCT_IMAGE_MAX_DIMENSION, useWebWorker: true,
     libURL: "https://cdn.jsdelivr.net/npm/browser-image-compression@<installed-version>/dist/browser-image-compression.js" })`
     (pin `libURL` to the version just installed — the library default loads unpinned
     `latest` from jsDelivr in the worker; app has no CSP today, see Risks).
   - Compression throwing → fall back to the original `file` (still validated above).
   - Use the compressed file only if `compressed.size < file.size`, else the original
     (guards PNG screenshots where canvas PNG ignores quality).
   - Re-check candidate type ∈ allowed types; upload via existing
     `upload(sanitizeImagePathname(candidate.name), candidate, { access: "public",
     handleUploadUrl: "/api/upload", clientPayload: product?.id ?? "", onUploadProgress })`;
     append `blob.url` to `imageUrls` immediately (current behavior).
   - Per-file failure → record `file.name` + reason, continue with the next file.
3. **Summary error** after the loop if any failed, e.g.
   `Uploaded 2 of 3 images. Failed: “x.png” — <reason>.` Successful appends stay in state.
4. **Progress UX**: replace the lone `uploadProgress` number with phase/index state
   (e.g. `Compressing 1/3…` → `Uploading 1/3… 45%`). Keep `uploading` gating Save,
   Add, and Remove exactly as today. Keep resetting `e.target.value = ""`.

## Step 4 — Reorder / set-cover in the thumbnail grid (`ProductFormModal.tsx:522-544`)
Per thumbnail, beside Remove:
- **Make cover** (hidden on index 0, where the Cover badge already is): move item to front.
- **Move left / Move right** arrow buttons for arbitrary reorder.
Plain state reorder of `imageUrls` (no drag library); buttons `disabled={uploading || busy}`,
with `aria-label`s. Order persists unchanged via existing `submit()` (`:243`).
Update the helper text (`:502-504`) to mention the 10-image cap and compression.

## Step 5 — Server-side cap + dedupe (`lib/admin/actions.ts`)
- In `validateProduct()` (`:374` loop): after trim/filter, reject
  `input.images` non-empty count > `MAX_PRODUCT_IMAGES` (import from
  `@/lib/admin/imageUpload`): `"A product can have at most 10 images."`
- In `productData()` (`:463`): dedupe preserving order:
  `images: [...new Set((input.images ?? []).map((s) => s.trim()).filter(Boolean))]`.

## Explicitly out of scope
Deleting Blob objects on Remove/cancel/product-delete (orphan cleanup job is a follow-up);
migrating existing `public/` photos; HEIC conversion; cropping/resizing UI beyond the
2048px cap; signed/private Blob access; server-side `put()` uploads.

## Risks / failure modes
- **Worker CDN**: `useWebWorker: true` loads the lib from `libURL`. Pinned jsDelivr URL
  (Step 3) + no CSP in repo (`next.config.ts`, `proxy.ts`) → works; if the CDN is
  unreachable, compression throws → Step 3 falls back to the original file.
- **PNG**: quality is ignored for PNG encoding — file may not shrink; size-compare
  fallback uploads the original. Transparency preserved.
- **Safari/WebP**: canvas WebP encode support varies; library falls back per its own
  logic — candidate-type re-check in Step 3 keeps the token route's allow-list authoritative.
- **Orphans**: upload-then-cancel, or Save failure after upload, leaves unreferenced
  blobs. Accepted (Decision 2/3); cleanup is a separate job.
- **Token leak**: `*_READ_WRITE_TOKEN` stays server-only; `handleUpload` exchanges it for
  a short-lived scoped token. Non-admins are rejected by `requireAdmin()` in the token route.

## Validation
1. `pnpm lint` and `pnpm build` pass (build runs tsc). Before writing code, re-check
   `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/images.md`
   if touching image config (Next 16.4.6 in this repo).
2. Manual, admin login — **edit** an existing Frame: pick 3 files incl. a >4.5 MB JPEG →
   button shows compress/upload progress per file → DevTools Network shows uploaded
   payload < original, ≤2048px longest side, JPEG/WebP at ~0.8 quality → thumbnails →
   reorder/Make cover → Save → reload: order + cover persist in admin and storefront
   gallery; `Product.images` contains `*.public.blob.vercel-storage.com` URLs.
3. **Create** new Frame: upload before first save → product created with images.
4. Lens Care modal: same multi-upload works.
5. Batch edges: 11th image rejected client-side with nothing uploaded; direct
   `createProduct` call with >10 images rejected server-side; wrong type and >10 MB
   original rejected; one unreadable/failing file → others still upload + summary error;
   compression failure (e.g. block jsDelivr) → original file uploads instead.
6. Legacy product with `/products pics/…` paths still previews, saves, displays unchanged.
7. Negative: signed-out/non-admin `POST /api/upload` → 400.
8. Compression regression: PNG with transparency keeps alpha after upload + Save.
9. Production smoke test after redeploy: one real multi-image upload on the live site.

## Files touched
| File | Change |
|---|---|
| `package.json` / `pnpm-lock.yaml` | `pnpm add browser-image-compression` (`@vercel/blob` already added, uncommitted) |
| `lib/admin/imageUpload.ts` | `MAX_PRODUCT_IMAGES`, `PRODUCT_IMAGE_QUALITY`, `PRODUCT_IMAGE_MAX_DIMENSION` constants |
| `components/admin/ProductFormModal.tsx` | compress-then-upload handler (continue-on-error, cap, phase progress), reorder/Make-cover buttons, helper text |
| `lib/admin/actions.ts` | >10-image rejection in `validateProduct`; order-preserving dedupe in `productData` |
| Verify only (no change expected) | `app/api/upload/route.ts`, `next.config.ts`, `.env.example`, `prisma/schema.prisma` |
