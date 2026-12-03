import { ContactLensArt } from "@/components/ContactLensArt";
import { SolutionArt } from "@/components/SolutionArt";
import { SunglassesArt } from "@/components/SunglassesArt";
import { productKind, type Product } from "@/lib/products";

/** Placeholder art that matches the product family when no photo exists. */
export function ProductPlaceholderArt({
  product,
  className = "",
}: {
  product: Product;
  className?: string;
}) {
  const kind = productKind(product);

  if (kind === "lenses") {
    return <ContactLensArt label={product.name} className={className} />;
  }

  if (kind === "solutions") {
    return <SolutionArt label={product.name} className={className} />;
  }

  return (
    <SunglassesArt
      tint={product.tint ?? "#3b322b"}
      label={product.name}
      className={className}
    />
  );
}
