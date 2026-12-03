import { cacheLife } from "next/cache";
import {
  isExpired,
  isExpiringSoon,
  productKind,
  type Product,
} from "@/lib/products";
import { LENS_CARE_PRODUCTS } from "@/lib/lensCare";
import { REAL_PRODUCTS } from "@/lib/realProducts";

export type Catalog = {
  /** Everything on sale right now: frames, contact lenses and solutions. */
  all: Product[];
  /** In-date contact lenses and solutions. */
  lensCare: Product[];
};

/**
 * The live catalog. The clock is read inside this cached function, so
 * `new Date()` never runs during a prerender; the entry is refreshed hourly,
 * which means expired stock disappears on its own without a redeploy.
 */
export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheLife("hours");

  const now = new Date();

  const lensCare = LENS_CARE_PRODUCTS.filter(
    (product) => !isExpired(product, now),
  ).map((product) => ({
    ...product,
    expiringSoon: isExpiringSoon(product, now),
  }));

  return { all: [...REAL_PRODUCTS, ...lensCare], lensCare };
}

export async function getProduct(id: string): Promise<Product | undefined> {
  const { all } = await getCatalog();
  return all.find((product) => product.id === id);
}

/**
 * Related products, preferring the same family (frames, lenses, solutions) and
 * starting just after the current item so the set rotates.
 */
export async function getRelatedProducts(
  id: string,
  count = 4,
): Promise<Product[]> {
  const { all } = await getCatalog();
  const index = all.findIndex((product) => product.id === id);
  if (index === -1) return all.slice(0, count);

  const current = all[index];
  const kind = productKind(current);
  const rotated = [...all.slice(index + 1), ...all.slice(0, index)];

  return [
    ...rotated.filter((product) => productKind(product) === kind),
    ...rotated.filter((product) => productKind(product) !== kind),
  ].slice(0, count);
}
