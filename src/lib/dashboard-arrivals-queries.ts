import { staffTodayYmd } from "./date-staff";
import { getSupabaseServer } from "./supabase-server";

export type TodayMovementRow = {
  bookingId: string;
  guestName: string;
  roomNumber: string;
};

/**
 * D1 - DESCRIBE: Guests scheduled to arrive today (`confirmed`) and in-house guests departing today (`checked_in`).
 * D2 - DECIDE: Dashboard cards mirror front-desk printed lists; local “today” matches check-in/out actions.
 * D3 - DESIGN: Two light queries; unwraps `guests` / `rooms` embeds defensively.
 */
export async function getTodayArrivalsAndDepartures(): Promise<{
  arrivals: TodayMovementRow[];
  departures: TodayMovementRow[];
}> {
  const supabase = getSupabaseServer();
  const today = staffTodayYmd();

  const [arrRes, depRes] = await Promise.all([
    supabase
      .from("bookings")
      .select("id, guests(full_name), rooms(room_number)")
      .eq("status", "confirmed")
      .eq("check_in_date", today)
      .order("id", { ascending: true }),
    supabase
      .from("bookings")
      .select("id, guests(full_name), rooms(room_number)")
      .eq("status", "checked_in")
      .eq("check_out_date", today)
      .order("id", { ascending: true }),
  ]);

  if (arrRes.error) {
    console.error("getTodayArrivals: query failed", arrRes.error);
    throw new Error("Could not load today’s arrivals.");
  }
  if (depRes.error) {
    console.error("getTodayDepartures: query failed", depRes.error);
    throw new Error("Could not load today’s departures.");
  }

  function guestName(
    g:
      | { full_name?: string }
      | { full_name?: string }[]
      | null
      | undefined,
  ): string {
    if (!g) return "Guest";
    const g0 = Array.isArray(g) ? g[0] : g;
    if (g0 && typeof g0 === "object" && "full_name" in g0) {
      return String((g0 as { full_name: string }).full_name ?? "Guest");
    }
    return "Guest";
  }

  function roomNum(
    r:
      | { room_number?: string }
      | { room_number?: string }[]
      | null
      | undefined,
  ): string {
    if (!r) return "—";
    const r0 = Array.isArray(r) ? r[0] : r;
    if (r0 && typeof r0 === "object" && "room_number" in r0) {
      return String((r0 as { room_number: string }).room_number ?? "—");
    }
    return "—";
  }

  const arrivals: TodayMovementRow[] = (arrRes.data ?? []).map((row) => ({
    bookingId: String(row.id),
    guestName: guestName(
      row.guests as { full_name?: string } | { full_name?: string }[] | null,
    ),
    roomNumber: roomNum(
      row.rooms as { room_number?: string } | { room_number?: string }[] | null,
    ),
  }));

  const departures: TodayMovementRow[] = (depRes.data ?? []).map((row) => ({
    bookingId: String(row.id),
    guestName: guestName(
      row.guests as { full_name?: string } | { full_name?: string }[] | null,
    ),
    roomNumber: roomNum(
      row.rooms as { room_number?: string } | { room_number?: string }[] | null,
    ),
  }));

  return { arrivals, departures };
}
