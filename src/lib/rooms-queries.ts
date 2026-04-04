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
