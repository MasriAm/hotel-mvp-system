import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getSupabaseServer } from "@/lib/supabase-server";

/**
 * D1 - DESCRIBE: Lightweight digest for staff UI pulse: room status fingerprint + latest guest service request.
 * D2 - DECIDE: Authenticated session only; no PII beyond room number for toast copy.
 * D3 - DESIGN: GET JSON; used by `StaffOperationsSync` for Task 12 live notifications.
 */
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServer();
  const [roomsRes, srRes] = await Promise.all([
    supabase
      .from("rooms")
      .select("id, status")
      .order("room_number", { ascending: true }),
    supabase
      .from("service_requests")
      .select(
        "id, bookings(rooms(room_number))",
      )
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (roomsRes.error) {
    console.error("pulse: rooms", roomsRes.error);
    return NextResponse.json({ error: "rooms" }, { status: 500 });
  }

  const roomsDigest = (roomsRes.data ?? [])
    .map((r) => `${r.id}:${r.status}`)
    .join("|");

  let latestServiceRequestId: string | null = null;
  let latestServiceRoomNumber: string | null = null;

  if (!srRes.error && srRes.data) {
    latestServiceRequestId = String(srRes.data.id);
    const b = srRes.data.bookings as
      | { rooms?: { room_number?: string } | { room_number?: string }[] }
      | { rooms?: { room_number?: string } | { room_number?: string }[] }[]
      | null;
    const b0 = Array.isArray(b) ? b[0] : b;
    const rm = b0?.rooms;
    const r0 = Array.isArray(rm) ? rm[0] : rm;
    if (r0 && typeof r0 === "object" && "room_number" in r0) {
      latestServiceRoomNumber = String(
        (r0 as { room_number: string }).room_number,
      );
    }
  } else if (srRes.error) {
    console.error("pulse: service_requests", srRes.error);
  }

  return NextResponse.json({
    roomsDigest,
    latestServiceRequestId,
    latestServiceRoomNumber,
  });
}
