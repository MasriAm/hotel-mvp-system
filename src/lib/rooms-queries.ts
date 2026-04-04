import { staffTodayYmd } from "./date-staff";
import { getSupabaseServer } from "./supabase-server";

export type RoomRecord = {
  id: string;
  room_number: string;
  room_type: string;
  floor: number | null;
  status: string;
  nightly_rate: number;
  max_occupancy: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

/** Room row plus optional in-house guest when `status` is `checked_in` on an active booking. */
export type RoomStaffRow = RoomRecord & {
  occupantGuestId: string | null;
  occupantName: string | null;
  /** True when the in-house guest has VIP flag set. */
  occupantIsVip: boolean;
  /** Active `checked_in` booking id for check-out from dashboard/rooms. */
  occupantBookingId: string | null;
  /** Scheduled departure date for the in-house stay (early-checkout confirmation). */
  occupantScheduledCheckOut: string | null;
  /** `confirmed` booking id when check-in is due today (room still available until check-in). */
  pendingCheckInBookingId: string | null;
  /** `checked_out` count for the current occupant; for “Returning guest” when more than one. */
  occupantCompletedStaysCount: number | null;
};

/** Past maintenance log row for staff history (room label + duration). */
export type MaintenanceHistoryRow = {
  id: string;
  room_number: string;
  reason: string;
  start_date: string;
  end_date: string | null;
  log_status: string;
};

/**
 * D1 - DESCRIBE: Calendar-day span from `start_date` through `end_date`, or through today when the log is still open.
 * D2 - DECIDE: In-progress tickets use “now” as the open end so duration stays accurate on the dashboard.
 * D3 - DESIGN: Inclusive day count; returns `"X Day"` / `"X Days"` for table labels.
 */
export function formatMaintenanceDurationDays(
  start_date: string,
  end_date: string | null,
): string {
  const parseLocal = (s: string) => {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  };
  const start = parseLocal(start_date);
  const end = end_date ? parseLocal(end_date) : new Date();
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  const diffDays = Math.round(
    (end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000),
  );
  const inclusive = Math.max(1, diffDays + 1);
  return `${inclusive} ${inclusive === 1 ? "Day" : "Days"}`;
}

/**
 * D1 - DESCRIBE: Loads every row from `rooms` ordered by room number for the staff list view.
 * D2 - DECIDE: Front desk needs the full inventory snapshot before editing or logging maintenance.
 * D3 - DESIGN: No inputs; returns an array of `RoomRecord` or throws on Supabase error (caller handles UI).
 */
export async function getRooms(): Promise<RoomRecord[]> {
  const supabase = getSupabaseServer();
  const { data, error } = await supabase
    .from("rooms")
    .select("*")
    .order("room_number", { ascending: true });

  if (error) {
    console.error("getRooms: query failed", error);
    throw new Error("Could not load rooms.");
  }
  return (data ?? []) as RoomRecord[];
}

/**
 * D1 - DESCRIBE: Same as `getRooms` but joins active `checked_in` bookings so occupied rooms show guest name/id for staff links.
 * D2 - DECIDE: One round-trip for bookings avoids N+1 queries when painting the inventory table.
 * D3 - DESIGN: Builds a `room_id` map from `bookings` + `guests` embed; unmapped rooms get null occupant fields.
 */
export async function getRoomsForStaffTable(): Promise<RoomStaffRow[]> {
  const supabase = getSupabaseServer();
  const today = staffTodayYmd();
  const [roomsRes, occRes, completedRes, pendingRes] = await Promise.all([
    supabase.from("rooms").select("*").order("room_number", { ascending: true }),
    supabase
      .from("bookings")
      .select("id, room_id, guest_id, check_out_date, guests(id, full_name, is_vip)")
      .eq("status", "checked_in"),
    supabase.from("bookings").select("guest_id").eq("status", "checked_out"),
    supabase
      .from("bookings")
      .select("id, room_id")
      .eq("status", "confirmed")
      .eq("check_in_date", today),
  ]);

  if (roomsRes.error) {
    console.error("getRoomsForStaffTable: rooms", roomsRes.error);
    throw new Error("Could not load rooms.");
  }
  if (occRes.error) {
    console.error("getRoomsForStaffTable: bookings", occRes.error);
    throw new Error("Could not load room occupants.");
  }
  if (completedRes.error) {
    console.error("getRoomsForStaffTable: completed counts", completedRes.error);
    throw new Error("Could not load stay counts.");
  }
  if (pendingRes.error) {
    console.error("getRoomsForStaffTable: pending check-ins", pendingRes.error);
    throw new Error("Could not load today’s arrivals.");
  }

  const completedByGuest = new Map<string, number>();
  for (const row of completedRes.data ?? []) {
    const gid = String(row.guest_id);
    completedByGuest.set(gid, (completedByGuest.get(gid) ?? 0) + 1);
  }

  const pendingCheckInByRoom = new Map<string, string>();
  for (const row of pendingRes.data ?? []) {
    pendingCheckInByRoom.set(String(row.room_id), String(row.id));
  }

  const byRoom = new Map<
    string,
    {
      guestId: string;
      name: string;
      isVip: boolean;
      bookingId: string;
      checkOutDate: string;
    }
  >();
  for (const row of occRes.data ?? []) {
    const gid = String(row.guest_id ?? "");
    let name = "";
    let guestId = gid;
    let isVip = false;
    const g = row.guests as
      | { id?: string; full_name?: string; is_vip?: boolean }
      | { id?: string; full_name?: string; is_vip?: boolean }[]
      | null;
    if (g) {
      const g0 = Array.isArray(g) ? g[0] : g;
      if (g0 && typeof g0 === "object") {
        if ("full_name" in g0) name = String(g0.full_name ?? "");
        if ("id" in g0 && g0.id) guestId = String(g0.id);
        if ("is_vip" in g0) isVip = Boolean(g0.is_vip);
      }
    }
    const checkOutDate = String(
      (row as { check_out_date?: string }).check_out_date ?? "",
    );
    byRoom.set(String(row.room_id), {
      guestId,
      name: name || "Guest",
      isVip,
      bookingId: String(row.id),
      checkOutDate,
    });
  }

  return (roomsRes.data ?? []).map((r) => {
    const o = byRoom.get(String(r.id));
    const occCount = o?.guestId
      ? (completedByGuest.get(o.guestId) ?? 0)
      : null;
    return {
      ...(r as RoomRecord),
      occupantGuestId: o?.guestId ?? null,
      occupantName: o?.name ?? null,
      occupantIsVip: o?.isVip ?? false,
      occupantBookingId: o?.bookingId ?? null,
      occupantScheduledCheckOut: o?.checkOutDate ?? null,
      pendingCheckInBookingId: pendingCheckInByRoom.get(String(r.id)) ?? null,
      occupantCompletedStaysCount: occCount,
    };
  });
}

/**
 * D1 - DESCRIBE: All maintenance log rows with room numbers for the history table on the rooms page.
 * D2 - DECIDE: Ordered newest-first so recent work appears at the top without extra client sorting.
 * D3 - DESIGN: Throws on Supabase error; unwraps `rooms(room_number)` embed defensively.
 */
export async function getMaintenanceLogsHistory(): Promise<
  MaintenanceHistoryRow[]
> {
  const supabase = getSupabaseServer();
  const { data, error } = await supabase
    .from("maintenance_logs")
    .select("id, reason, start_date, end_date, status, rooms(room_number)")
    .order("start_date", { ascending: false });

  if (error) {
    console.error("getMaintenanceLogsHistory: query failed", error);
    throw new Error("Could not load maintenance history.");
  }

  return (data ?? []).map((row) => {
    const r = row.rooms as
      | { room_number?: string }
      | { room_number?: string }[]
      | null;
    const r0 = Array.isArray(r) ? r[0] : r;
    const room_number =
      r0 && typeof r0 === "object" && "room_number" in r0
        ? String((r0 as { room_number: string }).room_number)
        : "?";
    return {
      id: String(row.id),
      room_number,
      reason: String(row.reason ?? ""),
      start_date: String(row.start_date ?? ""),
      end_date: row.end_date ? String(row.end_date) : null,
      log_status: String(row.status ?? ""),
    };
  });
}

/**
 * D1 - DESCRIBE: Fetches a single room by primary key for edit forms and validation.
 * D2 - DECIDE: Edit flows must hydrate fields without trusting client-supplied data as the source of truth.
 * D3 - DESIGN: Input: UUID string; output: `RoomRecord` or `null` if missing.
 */
export async function getRoomById(id: string): Promise<RoomRecord | null> {
  const supabase = getSupabaseServer();
  const { data, error } = await supabase
    .from("rooms")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("getRoomById: query failed", error);
    throw new Error("Could not load room.");
  }
  return data as RoomRecord | null;
}
