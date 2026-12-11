import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getAdminUser } from "@/lib/admin/auth";

/**
 * First gate for /admin (Next 16 proxy — Node runtime, so Auth.js + DB role
 * check is available here). Unauthenticated or non-admin requests get a real
 * HTTP redirect to "/". Defense in depth: the admin layout and every Server
 * Action re-check independently; this proxy is not the only boundary.
 */
export const proxy = auth(async (request) => {
  if (!request.auth?.user) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  const admin = await getAdminUser();
  if (!admin) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
});

export const config = {
  matcher: ["/admin/:path*"],
};
