"use server";

import { getSupabaseServer } from "./supabase-server";

/**
 * D1 - DESCRIBE: Detects whether any non-terminal booking on `room_id` overlaps `[checkInDate, checkOutDate)` using hotel night semantics.
 * D2 - DECIDE: Blocks double-booking when a room already has pending/confirmed/checked_in stays crossing those nights; cancelled and checked_out rows are ignored.
 * D3 - DESIGN: Overlap iff `existing.check_in < new_check_out` and `existing.check_out > new_check_in`; uses server Supabase client only.
 */
export async function findOverlappingBookingId(input: {
  roomId: string;
  checkInDate: string;
  checkOutDate: string;
}): Promise<string | null> {
  const supabase = getSupabaseServer();
  const { data, error } = await supabase
    .from("bookings")
    .select("id")
    .eq("room_id", input.roomId)
    .in("status", ["pending", "confirmed", "checked_in"])
    .lt("check_in_date", input.checkOutDate)
    .gt("check_out_date", input.checkInDate)
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("findOverlappingBookingId: query failed", error);
    throw new Error("Could not verify room availability.");
  }
  if (!data?.id) return null;
  return String(data.id);
}
