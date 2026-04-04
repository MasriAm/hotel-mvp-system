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
};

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
  const [roomsRes, occRes] = await Promise.all([
    supabase.from("rooms").select("*").order("room_number", { ascending: true }),
    supabase
      .from("bookings")
      .select("room_id, guest_id, guests(id, full_name)")
      .eq("status", "checked_in"),
  ]);

  if (roomsRes.error) {
    console.error("getRoomsForStaffTable: rooms", roomsRes.error);
    throw new Error("Could not load rooms.");
  }
  if (occRes.error) {
    console.error("getRoomsForStaffTable: bookings", occRes.error);
    throw new Error("Could not load room occupants.");
  }

  const byRoom = new Map<string, { guestId: string; name: string }>();
  for (const row of occRes.data ?? []) {
    const gid = String(row.guest_id ?? "");
    let name = "";
    let guestId = gid;
    const g = row.guests as
      | { id?: string; full_name?: string }
      | { id?: string; full_name?: string }[]
      | null;
    if (g) {
      const g0 = Array.isArray(g) ? g[0] : g;
      if (g0 && typeof g0 === "object") {
        if ("full_name" in g0) name = String(g0.full_name ?? "");
        if ("id" in g0 && g0.id) guestId = String(g0.id);
      }
    }
    byRoom.set(String(row.room_id), { guestId, name: name || "Guest" });
  }

  return (roomsRes.data ?? []).map((r) => {
    const o = byRoom.get(String(r.id));
    return {
      ...(r as RoomRecord),
      occupantGuestId: o?.guestId ?? null,
      occupantName: o?.name ?? null,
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
