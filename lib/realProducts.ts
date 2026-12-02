import type { Product } from "@/lib/products";
import data from "@/lib/real-products.json";

export type RealProduct = Product & {
  /** Every image for this product, sorted; `image` is `images[0]`. */
  images: string[];
  image: string;
};

/** Short, alternating notes so every frame has its own voice. */
const FRAME_NOTES = [
  "A softly squared silhouette in polished acetate, finished with a warm gradient lens that flatters in every light.",
  "Clean lines and a rounded brow make this an easy everyday frame — light on the face, strong in profile.",
  "An oversized shape with a slim temple, balanced by smoke-tinted lenses and a hand-polished finish.",
  "A modern take on the classic wayfarer: crisp angles, a deep lens and just enough lift at the corner.",
  "Understated and architectural, with a wide acetate brow and a gradient lens that softens the sun.",
  "A rounded frame with a generous lens, made for long afternoons and slow evenings.",
  "Sculpted acetate meets a fine metal detail — a quiet frame that works with everything.",
  "A confident silhouette with a softly bevelled edge and a mirrored lens for high-glare days.",
];

/** Real product photos discovered in `public/products pics/imgs/pN/*`. */
export const REAL_PRODUCTS: RealProduct[] = (data as Array<{
  id: string;
  name: string;
  price: number;
  compareAtPrice?: number;
  images: string[];
}>).map((product, index) => ({
  id: product.id,
  // Keep data files as the source of truth, with a graceful display fallback.
  name: product.name || `Product ${product.id.replace(/\D/g, "").padStart(2, "0")}`,
  price: product.price,
  compareAtPrice: product.compareAtPrice,
  images: product.images,
  image: product.images.find((src) => /\.5\.jpg$/i.test(src)) ?? product.images[0],
  description: FRAME_NOTES[index % FRAME_NOTES.length],
}));

export function getRealProduct(id: string): RealProduct | undefined {
  return REAL_PRODUCTS.find((product) => product.id === id);
}

/** Other frames, starting just after the current one so the set rotates. */
export function getRelatedProducts(id: string, count = 4): RealProduct[] {
  const index = REAL_PRODUCTS.findIndex((product) => product.id === id);
  if (index === -1) return REAL_PRODUCTS.slice(0, count);
  const after = REAL_PRODUCTS.slice(index + 1);
  const before = REAL_PRODUCTS.slice(0, index);
  return [...after, ...before].slice(0, count);
}
