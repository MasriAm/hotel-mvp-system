import { NextRequest, NextResponse } from "next/server";
import { runGlobalSearch } from "@/lib/global-search-queries";
import { verifySessionToken } from "@/lib/session-token";

/**
 * D1 - DESCRIBE: Authenticated JSON endpoint that runs `runGlobalSearch` for the `q` query string (guests, rooms, bookings).
 * D2 - DECIDE: The header search must not leak data to anonymous callers; it reuses the same JWT as staff pages.
 * D3 - DESIGN: Verifies `hms_session`; returns `{ guests, rooms, bookings }` or 401/500 with `console.error` on failure.
 */
export async function GET(request: NextRequest) {
  const token = request.cookies.get("hms_session")?.value;
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    await verifySessionToken(token);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const q = request.nextUrl.searchParams.get("q") ?? "";
  try {
    const data = await runGlobalSearch(q);
    return NextResponse.json(data);
  } catch (e) {
    console.error("GET /api/search: search failed", e);
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
