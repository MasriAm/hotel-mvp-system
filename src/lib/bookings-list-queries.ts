import { getSupabaseServer } from "./supabase-server";

export type BookingListRow = {
  id: string;
  room_id: string;
  guest_id: string;
  check_in_date: string;
  check_out_date: string;
  status: string;
  total_amount: number | null;
  special_requests: string | null;
  guests: { full_name: string; email: string } | { full_name: string; email: string }[] | null;
  rooms: { room_number: string } | { room_number: string }[] | null;
};

/**
 * D1 - DESCRIBE: Parses optional `from`/`to` `YYYY-MM-DD` strings for stay overlap against the bookings list filter.
 * D2 - DECIDE: Operations wants any booking touching the selected window, not only check-ins on day one.
 * D3 - DESIGN: Returns validated bounds or `null` per side; invalid tokens are ignored so the page never 500s on bad URLs.
 */
export function parseBookingDateRangeParams(
  from: string | undefined,
  to: string | undefined,
): { fromDate: string | null; toDate: string | null } {
  const re = /^\d{4}-\d{2}-\d{2}$/;
  return {
    fromDate: from && re.test(from) ? from : null,
    toDate: to && re.test(to) ? to : null,
  };
}

/**
 * D1 - DESCRIBE: Fetches bookings with guest and room embeds, optionally filtered by stay overlap with `[fromDate, toDate]`.
 * D2 - DECIDE: Same overlap rule as the calendar month query so list and grid never disagree.
 * D3 - DESIGN: Overlap predicate `check_in_date <= to` and `check_out_date >= from`; open-ended skips that side; ordered by check-in desc.
 */
export async function getBookingsForList(range: {
  fromDate: string | null;
  toDate: string | null;
}): Promise<BookingListRow[]> {
  const supabase = getSupabaseServer();
  let q = supabase
    .from("bookings")
    .select(
      "id, room_id, guest_id, check_in_date, check_out_date, status, total_amount, special_requests, guests(full_name, email), rooms(room_number)",
    )
    .order("check_in_date", { ascending: false });

  const { fromDate, toDate } = range;
  if (fromDate && toDate) {
    q = q.lte("check_in_date", toDate).gte("check_out_date", fromDate);
  } else if (fromDate) {
    q = q.gte("check_out_date", fromDate);
  } else if (toDate) {
    q = q.lte("check_in_date", toDate);
  }

  const { data, error } = await q;

  if (error) {
    console.error("getBookingsForList: query failed", error);
    throw new Error("Could not load bookings.");
  }
  return (data ?? []) as BookingListRow[];
}

/**
 * D1 - DESCRIBE: Normalizes nested `guests` and `rooms` embeds on a booking list row into display strings.
 * D2 - DECIDE: The bookings table and CSV export must agree on guest name and room number formatting.
 * D3 - DESIGN: Handles PostgREST returning embeds as objects or single-element arrays.
 */
export function guestRoomFromBooking(row: BookingListRow): {
  guest: string;
  room: string;
  email: string;
} {
  const g = row.guests;
  let guest = "Guest";
  let email = "—";
  if (Array.isArray(g) && g[0]) {
    guest = String(g[0].full_name);
    email = String(g[0].email ?? "");
  } else if (g && typeof g === "object" && !Array.isArray(g)) {
    guest = String((g as { full_name: string }).full_name);
    email = String((g as { email?: string }).email ?? "");
  }
  const r = row.rooms;
  let room = "—";
  if (Array.isArray(r) && r[0]) room = String((r[0] as { room_number: string }).room_number);
  else if (r && typeof r === "object" && !Array.isArray(r) && "room_number" in r) {
    room = String((r as { room_number: string }).room_number);
  }
  return { guest, room, email };
}

export type BookingDetailStaffRow = {
  id: string;
  room_id: string;
  guest_id: string;
  check_in_date: string;
  check_out_date: string;
  status: string;
  total_amount: number | null;
  special_requests: string | null;
  guests:
    | { full_name: string; email: string }
    | { full_name: string; email: string }[]
    | null;
  rooms: { room_number: string } | { room_number: string }[] | null;
};

/**
 * D1 - DESCRIBE: Single booking for staff detail with guest and room embeds.
 * D2 - DECIDE: Check-in/out actions reuse the same shape as the list row for consistent labels.
 * D3 - DESIGN: Returns `null` when missing; throws only on database failure.
 */
export async function getBookingDetailForStaff(
  id: string,
): Promise<BookingDetailStaffRow | null> {
  const supabase = getSupabaseServer();
  const { data, error } = await supabase
    .from("bookings")
    .select(
      "id, room_id, guest_id, check_in_date, check_out_date, status, total_amount, special_requests, guests(full_name, email), rooms(room_number)",
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("getBookingDetailForStaff: query failed", error);
    throw new Error("Could not load booking.");
  }
  return (data ?? null) as BookingDetailStaffRow | null;
}
