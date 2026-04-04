import { getSupabaseServer } from "./supabase-server";

export type CalendarBookingRow = {
  id: string;
  room_id: string;
  check_in_date: string;
  check_out_date: string;
  status: string;
  guest_id: string;
  /** PostgREST may return a single object or a one-element array for FK embeds. */
  rooms:
    | { room_number: string; room_type?: string }
    | { room_number: string; room_type?: string }[]
    | null;
  guests: { full_name: string } | { full_name: string }[] | null;
};

/**
 * D1 - DESCRIBE: Parses `?m=YYYY-MM` from the calendar route; defaults to the current local month when missing or invalid.
 * D2 - DECIDE: Month navigation is URL-driven so staff can share a link to a specific month without client state.
 * D3 - DESIGN: Pure function; returns `{ year, month }` with `month` in 1–12.
 */
export function parseCalendarMonthParam(m: string | undefined): {
  year: number;
  month: number;
} {
  const now = new Date();
  const fallback = {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
  };
  if (!m || !/^\d{4}-\d{2}$/.test(m)) return fallback;
  const [ys, ms] = m.split("-");
  const year = Number(ys);
  const month = Number(ms);
  if (!Number.isFinite(year) || month < 1 || month > 12) return fallback;
  return { year, month };
}

/**
 * D1 - DESCRIBE: Shifts a calendar month by `delta` (−1 or +1) with correct year rollover.
 * D2 - DECIDE: Prev/next links must never produce invalid month integers.
 * D3 - DESIGN: Uses `Date` month arithmetic; returns `{ year, month }`.
 */
export function shiftCalendarMonth(
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  const d = new Date(year, month - 1 + delta, 1);
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}

/**
 * D1 - DESCRIBE: Formats `{ year, month }` as `YYYY-MM` for query strings.
 * D2 - DECIDE: Stable month keys for `Link` hrefs and `parseCalendarMonthParam`.
 * D3 - DESIGN: Zero-pads month to two digits.
 */
export function formatMonthQuery(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}

/**
 * D1 - DESCRIBE: Loads bookings that overlap a calendar month (for painting day cells), with room and guest labels.
 * D2 - DECIDE: Only bookings intersecting the visible month are fetched to keep payloads small for the hackathon.
 * D3 - DESIGN: Overlap rule `check_in_date <= monthEnd` and `check_out_date > monthStart` (checkout-exclusive nights).
 */
export async function getBookingsForCalendarMonth(
  year: number,
  month: number,
): Promise<CalendarBookingRow[]> {
  const supabase = getSupabaseServer();
  const lastDay = new Date(year, month, 0).getDate();
  const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
  const monthEnd = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  const { data, error } = await supabase
    .from("bookings")
    .select(
      "id, room_id, check_in_date, check_out_date, status, guest_id, rooms(room_number, room_type), guests(full_name)",
    )
    .lte("check_in_date", monthEnd)
    .gt("check_out_date", monthStart);

  if (error) {
    console.error("getBookingsForCalendarMonth: query failed", error);
    throw new Error("Could not load calendar bookings.");
  }
  return (data ?? []) as CalendarBookingRow[];
}
