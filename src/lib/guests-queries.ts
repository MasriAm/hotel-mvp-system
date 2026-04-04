import { getSupabaseServer } from "./supabase-server";

export type GuestRecord = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  id_document: string | null;
  national_id: string | null;
  /** Staff-set VIP; defaults false when column absent in older DBs. */
  is_vip: boolean;
  created_at: string;
  updated_at: string;
};

/** Guest registry row plus current room number when they are checked in. */
export type GuestStaffRow = GuestRecord & {
  currentRoomNumber: string | null;
  /** Count of `checked_out` stays; used for “Returning guest” when more than one. */
  completedStaysCount: number;
};

/**
 * D1 - DESCRIBE: Loads all guests sorted by name for the registry table.
 * D2 - DECIDE: Reception needs a searchable list to attach bookings and avoid duplicate profiles.
 * D3 - DESIGN: Returns `GuestRecord[]`; throws on database failure.
 */
export async function getGuests(): Promise<GuestRecord[]> {
  const supabase = getSupabaseServer();
  const { data, error } = await supabase
    .from("guests")
    .select("*")
    .order("full_name", { ascending: true });

  if (error) {
    console.error("getGuests: query failed", error);
    throw new Error("Could not load guests.");
  }
  return (data ?? []).map((row) => {
    const g = row as GuestRecord & { is_vip?: boolean };
    return { ...g, is_vip: Boolean(g.is_vip) } as GuestRecord;
  });
}

/**
 * D1 - DESCRIBE: Guest list with `currentRoomNumber` from the active `checked_in` booking, if any.
 * D2 - DECIDE: Front desk links room numbers without opening each profile during turnover.
 * D3 - DESIGN: Single `bookings` query grouped by `guest_id`; later rows overwrite if data is inconsistent (should be one stay per guest in MVP).
 */
export async function getGuestsForStaffTable(): Promise<GuestStaffRow[]> {
  const supabase = getSupabaseServer();
  const [guestsRes, stayRes, completedRes] = await Promise.all([
    supabase.from("guests").select("*").order("full_name", { ascending: true }),
    supabase
      .from("bookings")
      .select("guest_id, rooms(room_number)")
      .eq("status", "checked_in"),
    supabase.from("bookings").select("guest_id").eq("status", "checked_out"),
  ]);

  if (guestsRes.error) {
    console.error("getGuestsForStaffTable: guests", guestsRes.error);
    throw new Error("Could not load guests.");
  }
  if (stayRes.error) {
    console.error("getGuestsForStaffTable: bookings", stayRes.error);
    throw new Error("Could not load guest rooms.");
  }
  if (completedRes.error) {
    console.error("getGuestsForStaffTable: completed counts", completedRes.error);
    throw new Error("Could not load stay counts.");
  }

  const completedByGuest = new Map<string, number>();
  for (const row of completedRes.data ?? []) {
    const gid = String(row.guest_id);
    completedByGuest.set(gid, (completedByGuest.get(gid) ?? 0) + 1);
  }

  const roomByGuest = new Map<string, string>();
  for (const row of stayRes.data ?? []) {
    const r = row.rooms as
      | { room_number?: string }
      | { room_number?: string }[]
      | null;
    const r0 = Array.isArray(r) ? r[0] : r;
    const num =
      r0 && typeof r0 === "object" && "room_number" in r0
        ? String((r0 as { room_number: string }).room_number)
        : "";
    if (num) roomByGuest.set(String(row.guest_id), num);
  }

  return (guestsRes.data ?? []).map((g) => {
    const raw = g as GuestRecord & { is_vip?: boolean };
    return {
      ...raw,
      is_vip: Boolean(raw.is_vip),
      currentRoomNumber: roomByGuest.get(String(g.id)) ?? null,
      completedStaysCount: completedByGuest.get(String(g.id)) ?? 0,
    };
  });
}

/**
 * D1 - DESCRIBE: Loads one guest row for the edit form.
 * D2 - DECIDE: Email and national ID must be shown exactly as stored before staff changes them.
 * D3 - DESIGN: Input: UUID; output: `GuestRecord` or `null`.
 */
export async function getGuestById(id: string): Promise<GuestRecord | null> {
  const supabase = getSupabaseServer();
  const { data, error } = await supabase
    .from("guests")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("getGuestById: query failed", error);
    throw new Error("Could not load guest.");
  }
  if (!data) return null;
  const g = data as GuestRecord & { is_vip?: boolean };
  return { ...g, is_vip: Boolean(g.is_vip) } as GuestRecord;
}
