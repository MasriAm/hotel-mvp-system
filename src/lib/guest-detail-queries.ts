import { getSupabaseServer } from "./supabase-server";
import type { GuestRecord } from "./guests-queries";

export type GuestBookingRow = {
  id: string;
  room_id: string;
  guest_id: string;
  check_in_date: string;
  check_out_date: string;
  status: string;
  total_amount: number | null;
  special_requests: string | null;
  rooms: { room_number: string } | { room_number: string }[] | null;
};

/**
 * D1 - DESCRIBE: Loads a guest row by id for the profile header (same columns as the registry).
 * D2 - DECIDE: Profile view must show the same legal identity fields as edit without a second source of truth.
 * D3 - DESIGN: Queries `guests` by PK; returns `null` if not found; throws on transport errors.
 */
export async function getGuestProfile(id: string): Promise<GuestRecord | null> {
  const supabase = getSupabaseServer();
  const { data, error } = await supabase
    .from("guests")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("getGuestProfile: query failed", error);
    throw new Error("Could not load guest.");
  }
  if (!data) return null;
  const g = data as GuestRecord & { is_vip?: boolean };
  return { ...g, is_vip: Boolean(g.is_vip) } as GuestRecord;
}

/**
 * D1 - DESCRIBE: Fetches all bookings for a guest with joined room number, ordered by check-in date ascending.
 * D2 - DECIDE: A single ordered list is easiest to narrate as a timeline on stage (past → future).
 * D3 - DESIGN: Nested `rooms(room_number)` select; maps to `GuestBookingRow[]`.
 */
export async function getGuestBookingsTimeline(
  guestId: string,
): Promise<GuestBookingRow[]> {
  const supabase = getSupabaseServer();
  const { data, error } = await supabase
    .from("bookings")
    .select("*, rooms(room_number)")
    .eq("guest_id", guestId)
    .order("check_in_date", { ascending: true });

  if (error) {
    console.error("getGuestBookingsTimeline: query failed", error);
    throw new Error("Could not load bookings.");
  }
  return (data ?? []) as GuestBookingRow[];
}

/**
 * D1 - DESCRIBE: Sums `grand_total` from `invoices` tied to this guest’s bookings where `payment_status` is Paid.
 * D2 - DECIDE: Lifetime value uses settled invoices, not provisional booking quotes.
 * D3 - DESIGN: Loads booking ids for the guest, then loads invoices with `in` filter; sums rows with case-insensitive `paid` match.
 */
export async function getGuestLifetimePaidTotal(guestId: string): Promise<number> {
  const supabase = getSupabaseServer();
  const { data: bookingRows, error: bErr } = await supabase
    .from("bookings")
    .select("id")
    .eq("guest_id", guestId);

  if (bErr) {
    console.error("getGuestLifetimePaidTotal: bookings query failed", bErr);
    throw new Error("Could not load bookings for totals.");
  }

  const bookingIds = (bookingRows ?? []).map((b) => b.id);
  if (bookingIds.length === 0) return 0;

  const { data: invs, error: iErr } = await supabase
    .from("invoices")
    .select("grand_total, payment_status")
    .in("booking_id", bookingIds);

  if (iErr) {
    console.error("getGuestLifetimePaidTotal: invoices query failed", iErr);
    throw new Error("Could not load invoices.");
  }

  let sum = 0;
  for (const row of invs ?? []) {
    if (String(row.payment_status ?? "").toLowerCase() !== "paid") continue;
    const n = Number(row.grand_total);
    if (Number.isFinite(n)) sum += n;
  }
  return Math.round(sum * 100) / 100;
}

/**
 * D1 - DESCRIBE: Counts how many stays for this guest have status `checked_out` (completed visits).
 * D2 - DECIDE: The "Returning Guest" badge keys off completed stays, not just booked nights.
 * D3 - DESIGN: Head-only count query on `bookings` filtered by `guest_id` and `status`.
 */
export async function countGuestCompletedStays(guestId: string): Promise<number> {
  const supabase = getSupabaseServer();
  const { count, error } = await supabase
    .from("bookings")
    .select("*", { count: "exact", head: true })
    .eq("guest_id", guestId)
    .eq("status", "checked_out");

  if (error) {
    console.error("countGuestCompletedStays: query failed", error);
    throw new Error("Could not count stays.");
  }
  return count ?? 0;
}
