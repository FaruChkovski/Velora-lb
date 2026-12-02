import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Regenerate `lib/real-products.json` from the photos on disk.
 * Preserves existing name/price by product id when available.
 * Run after adding/renaming/removing files in `public/products pics/imgs`.
 *
 *   pnpm generate:products
 */
const root = fileURLToPath(new URL("..", import.meta.url));
const base = join(root, "public", "products pics", "imgs");
const out = join(root, "lib", "real-products.json");

const IMG = /\.(jpe?g|png|webp|avif)$/i;
const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });

let existing = new Map();
try {
  const prev = JSON.parse(readFileSync(out, "utf8"));
  if (Array.isArray(prev)) existing = new Map(prev.map((p) => [p.id, p]));
} catch {
  // No existing file or invalid JSON; fall back to defaults.
}

const dirs = readdirSync(base)
  .filter((d) => /^p\d+$/.test(d))
  .sort((a, b) => parseInt(a.slice(1), 10) - parseInt(b.slice(1), 10));

const products = dirs
  .map((d) => {
    const images = readdirSync(join(base, d))
      .filter((f) => IMG.test(f))
      .sort(natural)
      .map((f) => `/products pics/imgs/${d}/${f}`);
    const n = d.slice(1).padStart(2, "0");
    const prev = existing.get(d);
    const product = {
      id: d,
      name: prev?.name ?? `Velora No. ${n}`,
      price: typeof prev?.price === "number" ? prev.price : 34.99,
      images,
    };
    // Preserve an existing sale (compare-at) price so discounts survive regen.
    if (typeof prev?.compareAtPrice === "number") {
      product.compareAtPrice = prev.compareAtPrice;
    }
    return product;
  })
  .filter((p) => p.images.length > 0);

writeFileSync(out, JSON.stringify(products, null, 2) + "\n");
console.log(
  `Wrote ${products.length} products (${products.reduce((s, p) => s + p.images.length, 0)} images) to lib/real-products.json`,
);
