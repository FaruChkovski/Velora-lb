import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getAdminUser } from "@/lib/admin/auth";

/**
 * First auth gate (Next 16 proxy — Node runtime, so Auth.js + DB role check is
 * available here).
 *
 * - /wishlist: unauthenticated requests are redirected to /login with a safe
 *   same-origin callbackUrl. The page and every Server Action re-check too.
 * - /admin: unauthenticated or non-admin requests get a real HTTP redirect to
 *   "/". The admin layout and every Server Action re-check independently; this
 *   proxy is not the only boundary.
 */
export const proxy = auth(async (request) => {
  const { pathname, search } = request.nextUrl;
  const isWishlist =
    pathname === "/wishlist" || pathname.startsWith("/wishlist/");

  if (isWishlist) {
    if (!request.auth?.user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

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
  matcher: ["/admin/:path*", "/wishlist/:path*"],
};
