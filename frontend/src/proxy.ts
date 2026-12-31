import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/profile",
  "/organizations",
  "/my-activities",
  "/verifications",
  "/impact-passport",
  "/admin",
];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasAccess = Boolean(request.cookies.get("impactid_access_token")?.value);
  const hasRefresh = Boolean(request.cookies.get("impactid_refresh_token")?.value);
  const role = request.cookies.get("impactid_user_role")?.value;

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (isProtected && !hasAccess && !hasRefresh) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (
    (pathname === "/admin" || pathname.startsWith("/admin/")) &&
    role &&
    role !== "ADMINISTRATOR"
  ) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/profile/:path*",
    "/organizations/:path*",
    "/my-activities/:path*",
    "/verifications/:path*",
    "/impact-passport/:path*",
    "/admin/:path*",
  ],
};
