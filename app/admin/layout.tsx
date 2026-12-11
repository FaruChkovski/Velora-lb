import { connection } from "next/server";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { EXPIRY_WARNING_DAYS } from "@/lib/admin/constants";
import { getAdminUser } from "@/lib/admin/auth";
import { prisma } from "@/lib/db";
import { AdminShell } from "@/components/admin/AdminShell";


function expiryThreshold(): Date {
  return new Date(Date.now() + EXPIRY_WARNING_DAYS * 86_400_000);
}

export const instant = false;

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  // Admin is per-request (auth + live clock in queries) — never prerender.
  await connection();
  const admin = await getAdminUser();
  if (!admin) redirect("/");

  const session = await auth();
  const user = {
    name: session?.user?.name ?? null,
    email: session?.user?.email ?? admin.email,
    image: session?.user?.image ?? null,
  };

  let badges: Record<string, number> = {};
  try {
    const [pending, expiring] = await Promise.all([
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.product.count({
        where: {
          kind: { in: ["LENSES", "SOLUTIONS"] },
          isActive: true,
          expiresAt: {
            lt: expiryThreshold(),
          },
        },
      }),
    ]);
    badges = { "/admin/orders": pending, "/admin/products/lens-care": expiring };
  } catch {
    badges = {};
  }

  return (
    <AdminShell user={user} badges={badges}>
      {children}
    </AdminShell>
  );
}
