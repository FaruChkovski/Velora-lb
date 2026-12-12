# Vercel Blob Product Images — Implementation Plan

## Goal
Admin can click **Add Product Image** in the existing product edit modal, upload a photo
directly to Vercel Blob (browser → Blob, bypassing the 4.5 MB Vercel Function body limit),
see a thumbnail, and have the Blob URL persisted to `Product.images` when they click Save.

## Current state (verified in repo)
- `components/admin/ProductFormModal.tsx:107,131,200,457-465` — images are a comma-separated
  string state; preview renders only for local `/…` paths; `submit()` already sends
  `images: imageList` to `createProduct`/`updateProduct`.
- `lib/admin/actions.ts:454` — `productData()` trims/filters `input.images` into Prisma.
  `prisma/schema.prisma:110` — `Product.images String[]`. **No schema change needed.**
- `lib/admin/auth.ts:28` — `requireAdmin()` server gate (DB role re-check) to reuse in the upload route.
- `next.config.ts:10-14` — `images.remotePatterns: []` ("product photos are local files under public").
- `package.json` — no `@vercel/blob` yet; pnpm (`packageManager: pnpm@12.23.0`).
- `.env.example` — no Blob vars. `.gitignore` already covers `.env*` except `.env.example`.

## Decisions (confirmed)
1. **Client direct upload**: `upload()` from `@vercel/blob/client` + short-lived client token
   issued by a server route. Not server `put()` (4.5 MB cap fails on phone photos).
2. **Public store**: product photos are storefront-visible; public `blob.url` is stored as-is.
3. **Persist on Save**: upload appends the URL to form state; the existing modal submit
   (create/edit) writes it to the DB. Same behaviour for new and existing products — no
   split "upload writes DB immediately" path. `onUploadCompleted` webhook is log-only
   (it does not fire reliably against localhost and the product may not exist yet).
4. **Keep legacy local paths working**: existing `/products pics/…` values stay editable/savable.
5. **Out of scope**: migrating existing `public/` photos to Blob, deleting blobs on
   remove/cancel (orphans are accepted in v1), cropping/resizing/compression, private
   access or signed delivery, HEIC support, presigned/OIDC uploads.

## Step 0 — Provision the Blob store (Vercel dashboard/CLI, before code works locally)
1. Dashboard → Velora project → **Storage → Create Storage → Blob → Continue**.
2. Access: **Public**. Name: `velora-products`.
3. ✅ **Tick "Add a read-write token env var to this connection"** — required: by default
   Vercel connects only OIDC vars (`BLOB_STORE_ID`, `VERCEL_OIDC_TOKEN`); the
   `handleUpload()` token route needs `BLOB_READ_WRITE_TOKEN`.
   CLI equivalent: `vercel blob create-store velora-products --access public --yes`.
4. Store page → **Projects** tab → ⋯ next to Velora → **Update Project Connection** →
   include **Development** (Production/Preview pre-selected) so local dev gets the vars.
5. Pull locally and verify (never print/commit the value):
   ```powershell
   vercel env pull          # regenerates .env.local — eyeball DATABASE_URL/AUTH_* afterwards
   Select-String -Path .env.local -Pattern '^BLOB_'   # expect BLOB_READ_WRITE_TOKEN=vercel_blob_rw_…
   ```
6. After code deploys, **redeploy Production** so it picks up the new env vars.

## Step 1 — Install + env example
```powershell
pnpm add @vercel/blob
```
Add to `.env.example` (name only, no value):
```env
# Vercel Blob (product images) — value via `vercel env pull`, server-only, never NEXT_PUBLIC_
BLOB_READ_WRITE_TOKEN=
```
There is **no SDK initialization/singleton**: the server SDK auto-reads
`BLOB_READ_WRITE_TOKEN` (locally/outside Vercel) or OIDC (`BLOB_STORE_ID` +
`VERCEL_OIDC_TOKEN`, on Vercel). The only "init" is provisioning + pulling these vars (Step 0).

## Step 2 — Shared upload constraints
Create `lib/admin/imageUpload.ts` (no server-only imports; safe for the client modal):
```ts
export const PRODUCT_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_PRODUCT_IMAGE_BYTES = 10 * 1024 * 1024;
export function sanitizeImagePathname(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "image";
  const clean = base.toLowerCase().replace(/[^a-z0-9.\-_]+/g, "-").replace(/^-+|-+$/g, "");
  return `products/${clean || "image"}`;
}
```
(Server route re-enforces type/size in the token — client checks are UX only.)

## Step 3 — Token route: `app/api/upload/route.ts` (new)
```ts
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { MAX_PRODUCT_IMAGE_BYTES, PRODUCT_IMAGE_TYPES } from "@/lib/admin/imageUpload";

export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json()) as HandleUploadBody;
  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const admin = await requireAdmin(); // throws if not ADMIN → 400 below
        return {
          allowedContentTypes: [...PRODUCT_IMAGE_TYPES],
          maximumSizeInBytes: MAX_PRODUCT_IMAGE_BYTES,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ adminId: admin.id, productId: clientPayload || null }),
        };
      },
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        console.log("[blob] upload completed", blob.pathname, tokenPayload);
        // Log-only by design: DB persistence happens on modal Save (Decision 3).
      },
    });
    return NextResponse.json(jsonResponse);
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
```
Notes: `requireAdmin()` (`lib/admin/auth.ts:28`) is the auth gate — without it the route is
open to anonymous uploads. Pathname is built client-side (Step 4); `addRandomSuffix`
prevents collisions.

## Step 4 — Allow Blob URLs in `next/image`: `next.config.ts`
```ts
images: {
  remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  formats: ["image/avif", "image/webp"],
}
```
(Update the stale comment; local `/…` paths keep working unchanged.)

## Step 5 — "Add Product Image" in `components/admin/ProductFormModal.tsx`
Refactor the Images field (lines ~107, 131-132, 457-465); modal is shared by Frames and
Lens Care pages and by create/edit, so one change covers all four flows.

1. Imports/state:
   ```tsx
   import { upload } from "@vercel/blob/client";
   import { MAX_PRODUCT_IMAGE_BYTES, PRODUCT_IMAGE_TYPES, sanitizeImagePathname } from "@/lib/admin/imageUpload";

   const [imageUrls, setImageUrls] = useState<string[]>(product?.images ?? []);
   const [uploading, setUploading] = useState(false);
   const [uploadProgress, setUploadProgress] = useState<number | null>(null);
   const fileInputRef = useRef<HTMLInputElement>(null);
   ```
   Replace the comma-string `images` state with `imageUrls`; `submit()` sends
   `images: imageUrls` (unchanged `ProductInput.images` contract). Keep the manual-path
   textarea only if legacy editing is still needed — otherwise drop it; thumbnails +
   per-image **Remove** (state only, no Blob delete in v1) replace it.
2. Hidden input + button (styled like existing pill buttons, e.g. "+ Add variant"):
   ```tsx
   <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden
     onChange={handleFiles} />
   <button type="button" disabled={uploading || busy} onClick={() => fileInputRef.current?.click()}>
     {uploading ? `Uploading… ${uploadProgress ?? 0}%` : "Add Product Image"}
   </button>
   ```
3. Handler — validate, upload sequentially, append each URL:
   ```tsx
   async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
     const files = [...(e.target.files ?? [])];
     e.target.value = "";
     if (!files.length) return;
     setError(null); setUploading(true); setUploadProgress(0);
     try {
       for (const file of files) {
         if (!(PRODUCT_IMAGE_TYPES as readonly string[]).includes(file.type))
           throw new Error(`“${file.name}” is not a JPEG, PNG or WebP.`);
         if (file.size > MAX_PRODUCT_IMAGE_BYTES)
           throw new Error(`“${file.name}” is larger than 10 MB.`);
         const blob = await upload(sanitizeImagePathname(file.name), file, {
           access: "public",
           handleUploadUrl: "/api/upload",
           clientPayload: product?.id ?? "",
           onUploadProgress: (p) => setUploadProgress(Math.round(p.percentage)),
         });
         setImageUrls((prev) => [...prev, blob.url]);
       }
     } catch (err) {
       setError(err instanceof Error ? err.message : "Upload failed. Please try again.");
     } finally { setUploading(false); setUploadProgress(null); }
   }
   ```
   Disable the submit button while `uploading` so a save can't race an in-flight upload.
4. Preview grid: render **all** `imageUrls` (local `/…` and `https://…blob…` alike —
   drop the current `preview?.startsWith("/")` gate) with `<Image fill sizes="96px">`
   thumbnails matching the existing style, each with a Remove button.

## Step 6 — Optional server hardening in `lib/admin/actions.ts`
In `validateProduct()` (or `productData()`), reject image values that are neither a local
path (`^/`) nor `https://*.public.blob.vercel-storage.com/` — prevents arbitrary external
URLs being stored even by a compromised admin session. Small change, recommended.

## Risks / failure modes
- **Store created without Development connection or token checkbox** → local uploads fail
  with missing-credentials errors. Covered by Step 0 checks; error surfaces in modal via `setError`.
- **Orphan blobs**: upload succeeds but admin closes modal without Save, or removes a
  thumbnail before saving. Accepted in v1 (cheap, non-breaking); cleanup job is a follow-up.
- **Token leakage**: `BLOB_READ_WRITE_TOKEN` is server-only; never `NEXT_PUBLIC_`, never
  sent to the client (`handleUpload` exchanges it for a short-lived scoped client token).
- **Anonymous upload abuse**: prevented by `requireAdmin()` in `onBeforeGenerateToken`.
- **HEIC phone photos**: browsers won't reliably upload/render HEIC — v1 accepts
  JPEG/PNG/WebP only; conversion is out of scope.

## Validation
1. `pnpm lint` and `pnpm build` (tsc via build) pass.
2. Manual (admin login): edit an existing Frame → **Add Product Image** → pick a JPEG
   **> 4.5 MB** → progress shows → thumbnail appears → **Save changes** → reload: thumbnail
   persists in admin table/dashboard and on the storefront product page; `Product.images`
   row contains the `*.public.blob.vercel-storage.com` URL.
3. Create-new-product flow: upload before first save → product created with the image.
4. Lens Care modal: same upload works.
5. Negative: signed-out/non-admin `POST /api/upload` → 400; wrong-type and >10 MB files
   rejected client-side with a message and server-side by token constraints.
6. Legacy: a product with existing `/products pics/…` paths still previews, saves, and
   displays on the storefront (unchanged).
7. Production smoke test after redeploy: one real admin upload on the live site.

## Files touched
| File | Change |
|---|---|
| `package.json` / `pnpm-lock.yaml` | `pnpm add @vercel/blob` |
| `.env.example` | `BLOB_READ_WRITE_TOKEN=` (placeholder) |
| `lib/admin/imageUpload.ts` | **new** — types, max size, pathname sanitizer |
| `app/api/upload/route.ts` | **new** — `handleUpload` token route, `requireAdmin` gate |
| `next.config.ts` | `images.remotePatterns` ← Blob host |
| `components/admin/ProductFormModal.tsx` | Add Product Image button, upload handler, thumbnail grid/removal |
| `lib/admin/actions.ts` | (optional Step 6) image URL allow-list validation |
| Vercel dashboard | Blob store created, token var + Development connected, redeploy |
