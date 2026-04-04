import { getSupabaseServer } from "./supabase-server";
import type { RoomRecord } from "./rooms-queries";

/**
 * D1 - DESCRIBE: Rooms free for `[checkIn, checkOut)` nights excluding overlapping pending/confirmed/checked_in stays.
 * D2 - DECIDE: Physical status must be `available`; maintenance/cleaning/occupied rooms never offered on `/book`.
 * D3 - DESIGN: One overlap query + one rooms query; returns `RoomRecord[]` subset.
 */
export async function getAvailableRoomsForStay(
  checkInDate: string,
  checkOutDate: string,
): Promise<RoomRecord[]> {
  const re = /^\d{4}-\d{2}-\d{2}$/;
  if (!re.test(checkInDate) || !re.test(checkOutDate)) {
    throw new Error("Invalid date format.");
  }

  const supabase = getSupabaseServer();

  const { data: blockedRows, error: blockedErr } = await supabase
    .from("bookings")
    .select("room_id")
    .in("status", ["pending", "confirmed", "checked_in"])
    .lt("check_in_date", checkOutDate)
    .gt("check_out_date", checkInDate);

  if (blockedErr) {
    console.error("getAvailableRoomsForStay: overlap query failed", blockedErr);
    throw new Error("Could not check availability.");
  }

  const blocked = new Set(
    (blockedRows ?? []).map((r) => String((r as { room_id: string }).room_id)),
  );

  const { data: rooms, error: roomsErr } = await supabase
    .from("rooms")
    .select("*")
    .eq("status", "available")
    .order("room_number", { ascending: true });

  if (roomsErr) {
    console.error("getAvailableRoomsForStay: rooms query failed", roomsErr);
    throw new Error("Could not load rooms.");
  }

  return (rooms ?? []).filter(
    (r) => !blocked.has(String((r as RoomRecord).id)),
  ) as RoomRecord[];
}
