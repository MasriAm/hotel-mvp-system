import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { verifySessionToken } from "@/lib/session-token";

/**
 * D1 - DESCRIBE: Persists `?curr=usd|local` into `hms_currency` so staff SSR and client navigations share one preference.
 * D2 - DECIDE: URL is the source of truth when present; cookie keeps parity when links omit the query.
 * D3 - DESIGN: Long-lived path `/`; only sets when query is explicitly `usd` or `local`.
 */
function withCurrencyCookie(
  request: NextRequest,
  response: NextResponse,
): NextResponse {
  const curr = request.nextUrl.searchParams.get("curr");
  if (curr === "usd" || curr === "local") {
    response.cookies.set("hms_currency", curr === "usd" ? "usd" : "local", {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return response;
}

/**
 * D1 - DESCRIBE: Intercepts requests to enforce login for staff routes, admin-only `/admin/*`, and a public `/guest-portal` bypass.
 * D2 - DECIDE: Without this, anyone could open `/rooms` directly; the in-room tablet must stay reachable without staff cookies.
 * D3 - DESIGN: Short-circuits `/guest-portal`; reads `hms_session`, verifies with `verifySessionToken`; protects `/services`, `/billing`, and other staff routes.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("hms_session")?.value;

  if (pathname.startsWith("/guest-portal") || pathname.startsWith("/book")) {
    return withCurrencyCookie(request, NextResponse.next());
  }

  const authSecret = process.env.AUTH_SECRET;
  if (!authSecret || authSecret.length < 16) {
    if (
      pathname.startsWith("/login") ||
      pathname === "/" ||
      pathname.startsWith("/book") ||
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
      return withCurrencyCookie(request, NextResponse.next());
    }
    return withCurrencyCookie(
      request,
      NextResponse.redirect(new URL("/login", request.url)),
    );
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
        return withCurrencyCookie(
          request,
          NextResponse.redirect(new URL("/dashboard", request.url)),
        );
      } catch {
        /* invalid cookie: show login */
      }
    }
    return withCurrencyCookie(request, NextResponse.next());
  }

  if (!isProtected && !isAdmin) {
    return withCurrencyCookie(request, NextResponse.next());
  }

  if (!token) {
    return withCurrencyCookie(
      request,
      NextResponse.redirect(new URL("/login", request.url)),
    );
  }

  try {
    const session = await verifySessionToken(token);
    /**
     * D1 - DESCRIBE: `/admin/*` is restricted to JWT `role === "admin"` (staff and desk_staff are redirected).
     * D2 - DECIDE: UI hides the Admin nav link for non-admins; this blocks direct URL access.
     * D3 - DESIGN: Same check for every `/admin` path segment.
     */
    if (isAdmin && session.role !== "admin") {
      return withCurrencyCookie(
        request,
        NextResponse.redirect(new URL("/dashboard", request.url)),
      );
    }
    return withCurrencyCookie(request, NextResponse.next());
  } catch (e) {
    console.error("middleware: invalid session", e);
    return withCurrencyCookie(
      request,
      NextResponse.redirect(new URL("/login", request.url)),
    );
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
    "/book",
    "/book/:path*",
    "/services",
    "/services/:path*",
  ],
};
