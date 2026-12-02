import { redirect } from "next/navigation";

/** /sunglasses was a duplicate of the shop; keep the URL working. */
export default function SunglassesPage() {
  redirect("/products");
}
