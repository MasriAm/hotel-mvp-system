import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { verifySessionToken } from "@/lib/session-token";

/**
 * D1 - DESCRIBE: Intercepts requests to enforce login for staff routes, admin-only `/admin/*`, and a public `/guest-portal` bypass.
 * D2 - DECIDE: Without this, anyone could open `/rooms` directly; the in-room tablet must stay reachable without staff cookies.
 * D3 - DESIGN: Short-circuits `/guest-portal`; reads `hms_session`, verifies with `verifySessionToken`; protects `/services`, `/billing`, and other staff routes.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("hms_session")?.value;

  if (pathname.startsWith("/guest-portal")) {
    return NextResponse.next();
  }

  const authSecret = process.env.AUTH_SECRET;
  if (!authSecret || authSecret.length < 16) {
    if (
      pathname.startsWith("/login") ||
      pathname === "/" ||
      (!pathname.startsWith("/dashboard") &&
        !pathname.startsWith("/rooms") &&
        !pathname.startsWith("/guests") &&
        !pathname.startsWith("/bookings") &&
        !pathname.startsWith("/invoices") &&
        !pathname.startsWith("/billing") &&
        !pathname.startsWith("/calendar") &&
        !pathname.startsWith("/services") &&
        !pathname.startsWith("/admin"))
    ) {
      return NextResponse.next();
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const isProtected =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/rooms") ||
    pathname.startsWith("/guests") ||
    pathname.startsWith("/bookings") ||
    pathname.startsWith("/invoices") ||
    pathname.startsWith("/billing") ||
    pathname.startsWith("/calendar") ||
    pathname.startsWith("/services");
  const isAdmin = pathname.startsWith("/admin");

  if (pathname.startsWith("/login")) {
    if (token) {
      try {
        await verifySessionToken(token);
        return NextResponse.redirect(new URL("/dashboard", request.url));
      } catch {
        /* invalid cookie: show login */
      }
    }
    return NextResponse.next();
  }

  if (!isProtected && !isAdmin) {
    return NextResponse.next();
  }

  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  try {
    const session = await verifySessionToken(token);
    if (isAdmin && session.role !== "admin") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    return NextResponse.next();
  } catch (e) {
    console.error("middleware: invalid session", e);
    return NextResponse.redirect(new URL("/login", request.url));
  }
}

export const config = {
  matcher: [
    "/login",
    "/dashboard",
    "/dashboard/:path*",
    "/rooms",
    "/rooms/:path*",
    "/guests",
    "/guests/:path*",
    "/bookings",
    "/bookings/:path*",
    "/invoices",
    "/invoices/:path*",
    "/billing",
    "/billing/:path*",
    "/calendar",
    "/calendar/:path*",
    "/admin",
    "/admin/:path*",
    "/guest-portal",
    "/guest-portal/:path*",
    "/services",
    "/services/:path*",
  ],
};
