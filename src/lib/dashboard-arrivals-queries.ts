import { staffTodayYmd } from "./date-staff";
import { getSupabaseServer } from "./supabase-server";

export type TodayMovementRow = {
  bookingId: string;
  guestName: string;
  roomNumber: string;
  /** Scheduled departure (YYYY-MM-DD) for early-checkout confirmation UI. */
  scheduledCheckOutDate: string;
  /** VIP guests sort first in Today’s Arrivals with gold highlight. */
  isVip: boolean;
};

export type VipInHouseRow = {
  bookingId: string;
  guestId: string;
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
      .select("id, check_out_date, guests(full_name, is_vip), rooms(room_number)")
      .eq("status", "confirmed")
      .eq("check_in_date", today)
      .order("id", { ascending: true }),
    supabase
      .from("bookings")
      .select("id, check_out_date, guests(full_name, is_vip), rooms(room_number)")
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

  function guestIsVip(
    g:
      | { is_vip?: boolean }
      | { is_vip?: boolean }[]
      | null
      | undefined,
  ): boolean {
    if (!g) return false;
    const g0 = Array.isArray(g) ? g[0] : g;
    if (g0 && typeof g0 === "object" && "is_vip" in g0) {
      return Boolean((g0 as { is_vip?: boolean }).is_vip);
    }
    return false;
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

  const arrivalsRaw: TodayMovementRow[] = (arrRes.data ?? []).map((row) => ({
    bookingId: String(row.id),
    guestName: guestName(
      row.guests as { full_name?: string } | { full_name?: string }[] | null,
    ),
    roomNumber: roomNum(
      row.rooms as { room_number?: string } | { room_number?: string }[] | null,
    ),
    scheduledCheckOutDate: String(
      (row as { check_out_date?: string }).check_out_date ?? "",
    ),
    isVip: guestIsVip(
      row.guests as
        | { is_vip?: boolean }
        | { is_vip?: boolean }[]
        | null
        | undefined,
    ),
  }));

  const arrivals = [...arrivalsRaw].sort((a, b) => {
    if (b.isVip !== a.isVip) return Number(b.isVip) - Number(a.isVip);
    return a.guestName.localeCompare(b.guestName, undefined, {
      sensitivity: "base",
    });
  });

  const departures: TodayMovementRow[] = (depRes.data ?? []).map((row) => ({
    bookingId: String(row.id),
    guestName: guestName(
      row.guests as { full_name?: string } | { full_name?: string }[] | null,
    ),
    roomNumber: roomNum(
      row.rooms as { room_number?: string } | { room_number?: string }[] | null,
    ),
    scheduledCheckOutDate: String(
      (row as { check_out_date?: string }).check_out_date ?? today,
    ),
    isVip: guestIsVip(
      row.guests as
        | { is_vip?: boolean }
        | { is_vip?: boolean }[]
        | null
        | undefined,
    ),
  }));

  return { arrivals, departures };
}

/**
 * D1 - DESCRIBE: Checked-in guests flagged VIP for the dashboard “VIPs in-house” card.
 * D2 - DECIDE: Same embed shape as room occupant queries; filters in JS if PostgREST filter on nested column is awkward.
 * D3 - DESIGN: Sorted by room number for quick scanning.
 */
export async function getVipsCurrentlyInHouse(): Promise<VipInHouseRow[]> {
  const supabase = getSupabaseServer();
  const { data, error } = await supabase
    .from("bookings")
    .select("id, guest_id, guests(id, full_name, is_vip), rooms(room_number)")
    .eq("status", "checked_in");

  if (error) {
    console.error("getVipsCurrentlyInHouse: query failed", error);
    throw new Error("Could not load VIP guests in-house.");
  }

  const rows: VipInHouseRow[] = [];
  for (const row of data ?? []) {
    const g = row.guests as
      | { id?: string; full_name?: string; is_vip?: boolean }
      | { id?: string; full_name?: string; is_vip?: boolean }[]
      | null;
    const g0 = Array.isArray(g) ? g[0] : g;
    if (!g0 || !g0.is_vip) continue;
    const r = row.rooms as
      | { room_number?: string }
      | { room_number?: string }[]
      | null;
    const r0 = Array.isArray(r) ? r[0] : r;
    const roomNumber =
      r0 && typeof r0 === "object" && "room_number" in r0
        ? String((r0 as { room_number: string }).room_number ?? "—")
        : "—";
    rows.push({
      bookingId: String(row.id),
      guestId: String(g0.id ?? row.guest_id ?? ""),
      guestName: String(g0.full_name ?? "Guest"),
      roomNumber,
    });
  }

  rows.sort((a, b) =>
    a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true }),
  );
  return rows;
}
