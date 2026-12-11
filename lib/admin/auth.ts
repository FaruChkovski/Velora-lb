import { auth } from "@/auth";
import { prisma } from "@/lib/db";

export type AdminUser = { id: string; email: string | null; role: "ADMIN" };

/**
 * Server-side admin gate. Re-checks the DB role (not just the JWT) so a
 * demoted user loses access immediately. Returns null when unauthorized —
 * callers decide: pages/layout redirect("/"), actions return {error}.
 */
export async function getAdminUser(): Promise<AdminUser | null> {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;

  try {
    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, role: true },
    });
    if (!user || user.role !== "ADMIN") return null;
    return { id: user.id, email: user.email, role: "ADMIN" };
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getAdminUser();
  if (!admin) throw new Error("Unauthorized");
  return admin;
}
