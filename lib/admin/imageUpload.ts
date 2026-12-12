export const PRODUCT_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_PRODUCT_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_PRODUCT_IMAGES = 10;
export const PRODUCT_IMAGE_QUALITY = 0.8;
export const PRODUCT_IMAGE_MAX_DIMENSION = 2048;

export function sanitizeImagePathname(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "image";
  const clean = base.toLowerCase().replace(/[^a-z0-9.\-_]+/g, "-").replace(/^-+|-+$/g, "");
  return `products/${clean || "image"}`;
}

const EXTENSION_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

/**
 * MIME type for a picked file. Some OS file pickers report an empty
 * `file.type` for valid photos, so fall back to the extension.
 */
export function productImageType(file: File): string {
  if (file.type) return file.type;
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return EXTENSION_TYPES[ext] ?? "";
}
