import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { MAX_PRODUCT_IMAGE_BYTES, PRODUCT_IMAGE_TYPES } from "@/lib/admin/imageUpload";

/**
 * The SDK only reads `BLOB_READ_WRITE_TOKEN` by default, but a store connected
 * under a custom name injects `<NAME>_READ_WRITE_TOKEN` instead (e.g. a store
 * named "public" → `PUBLIC_READ_WRITE_TOKEN`). Prefer the canonical name;
 * otherwise fall back to the sole `*_READ_WRITE_TOKEN` var when unambiguous.
 */
function resolveBlobToken(): string | undefined {
  if (process.env.BLOB_READ_WRITE_TOKEN) return process.env.BLOB_READ_WRITE_TOKEN;
  const candidates = Object.entries(process.env).filter(
    ([key, value]) => /_READ_WRITE_TOKEN$/.test(key) && value,
  );
  return candidates.length === 1 ? candidates[0][1] : undefined;
}

export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json()) as HandleUploadBody;
  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      token: resolveBlobToken(),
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
