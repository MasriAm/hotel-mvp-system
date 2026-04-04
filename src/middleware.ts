import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { verifySessionToken } from "@/lib/session-token";

/**
 * D1 - DESCRIBE: Intercepts requests to enforce login for staff routes and admin-only access for `/admin/*`.
 * D2 - DECIDE: Without this, anyone could open `/rooms` directly; staff must not see admin settings without the `admin` role.
 * D3 - DESIGN: Reads `hms_session` JWT from cookies, verifies with `verifySessionToken`, redirects to `/login` or `/dashboard` as needed.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("hms_session")?.value;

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
        !pathname.startsWith("/calendar") &&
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
    pathname.startsWith("/calendar");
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
    "/calendar",
    "/calendar/:path*",
    "/admin",
    "/admin/:path*",
  ],
};
