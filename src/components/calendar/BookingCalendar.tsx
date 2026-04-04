import type { ReactNode } from "react";
import Link from "next/link";
import {
  formatMonthQuery,
  shiftCalendarMonth,
  type CalendarBookingRow,
} from "@/lib/calendar-queries";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/**
 * D1 - DESCRIBE: Maps a booking `status` to Tailwind pill classes for day cells (confirmed/checked-in green, pending yellow, cancelled gray, checked_out muted).
 * D2 - DECIDE: Color language matches the rest of the app’s status badges for judge demos.
 * D3 - DESIGN: Case-insensitive string match; unknown statuses fall back to indigo-tinted neutral.
 */
function statusPillClass(status: string): string {
  const s = status.toLowerCase();
  if (s === "cancelled")
    return "border border-gray-200 bg-gray-100 text-gray-800";
  if (s === "pending")
    return "border border-yellow-200 bg-yellow-50 text-yellow-800";
  if (s === "confirmed" || s === "checked_in")
    return "border border-green-200 bg-green-50 text-green-800";
  if (s === "checked_out")
    return "border border-gray-200 bg-gray-50 text-gray-700";
  return "border border-indigo-200 bg-indigo-50 text-indigo-800";
}

/**
 * D1 - DESCRIBE: Returns bookings whose stay nights include `dateStr` (night model: `[check_in, check_out)` by date string compare).
 * D2 - DECIDE: ISO `YYYY-MM-DD` lexicographic order matches date order for inclusive/exclusive night bounds.
 * D3 - DESIGN: Filters the pre-fetched month list; no extra network I/O.
 */
function bookingsActiveOnDate(
  dateStr: string,
  all: CalendarBookingRow[],
): CalendarBookingRow[] {
  return all.filter(
    (b) => b.check_in_date <= dateStr && dateStr < b.check_out_date,
  );
}

/**
 * D1 - DESCRIBE: Resolves `rooms(room_number)` from a calendar booking row (object or one-element array from PostgREST).
 * D2 - DECIDE: Same defensive shape as guest timeline so the grid never shows a blank room during the demo.
 * D3 - DESIGN: Input: `CalendarBookingRow`; output: room number or a fallback token.
 */
function calendarRoomLabel(b: CalendarBookingRow): string {
  const r = b.rooms;
  if (Array.isArray(r) && r[0] && typeof r[0] === "object") {
    return String((r[0] as { room_number: string }).room_number);
  }
  if (r && typeof r === "object" && !Array.isArray(r) && "room_number" in r) {
    return String((r as { room_number: string }).room_number);
  }
  return "?";
}

/**
 * D1 - DESCRIBE: Resolves `guests(full_name)` from a calendar booking row for tooltips and titles.
 * D2 - DECIDE: Falls back to "Guest" when the embed is missing so pills still render.
 * D3 - DESIGN: Mirrors `calendarRoomLabel` for array vs object embeds.
 */
function calendarGuestName(b: CalendarBookingRow): string {
  const g = b.guests;
  if (Array.isArray(g) && g[0] && typeof g[0] === "object") {
    return String((g[0] as { full_name: string }).full_name);
  }
  if (g && typeof g === "object" && !Array.isArray(g) && "full_name" in g) {
    return String((g as { full_name: string }).full_name);
  }
  return "Guest";
}

/**
 * D1 - DESCRIBE: Renders a month grid with weekday headers, prev/next month links, and per-day booking status pills.
 * D2 - DECIDE: Server-rendered grid keeps SEO and simplicity; navigation is `Link` + `?m=` only.
 * D3 - DESIGN: Inputs: `year`, `month` (1–12), and overlapping `bookings`; builds a 7-column grid with leading blanks for alignment.
 */
export function BookingCalendar({
  year,
  month,
  bookings,
}: {
  year: number;
  month: number;
  bookings: CalendarBookingRow[];
}) {
  const firstDow = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const prev = shiftCalendarMonth(year, month, -1);
  const next = shiftCalendarMonth(year, month, 1);
  const prevQ = formatMonthQuery(prev.year, prev.month);
  const nextQ = formatMonthQuery(next.year, next.month);
  const title = new Date(year, month - 1, 1).toLocaleString("default", {
    month: "long",
    year: "numeric",
  });

  const cells: ReactNode[] = [];
  for (let i = 0; i < firstDow; i++) {
    cells.push(
      <div key={`pad-${i}`} className="min-h-[5.5rem] bg-gray-50/50" />,
    );
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const dayBookings = bookingsActiveOnDate(dateStr, bookings);
    cells.push(
      <div
        key={dateStr}
        className="flex min-h-[5.5rem] flex-col border-b border-r border-gray-100 bg-white p-2 transition-all duration-200 hover:bg-gray-50/50"
      >
        <span className="text-xs font-semibold text-gray-400">{d}</span>
        <div className="mt-1 flex flex-col gap-1 overflow-hidden">
          {dayBookings.slice(0, 3).map((b) => {
            const room = calendarRoomLabel(b);
            const guest = calendarGuestName(b);
            return (
              <div
                key={b.id}
                className={`truncate rounded-full px-2 py-0.5 text-[10px] font-medium ${statusPillClass(b.status)}`}
                title={`${guest} · ${room} · ${b.status}`}
              >
                {room} · {b.status}
              </div>
            );
          })}
          {dayBookings.length > 3 ? (
            <span className="text-[10px] text-gray-400">
              +{dayBookings.length - 3} more
            </span>
          ) : null}
        </div>
      </div>,
    );
  }
  const totalUsed = firstDow + daysInMonth;
  const trailing = (7 - (totalUsed % 7)) % 7;
  for (let i = 0; i < trailing; i++) {
    cells.push(
      <div key={`trail-${i}`} className="min-h-[5.5rem] bg-gray-50/50" />,
    );
  }

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-6 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200 sm:p-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
        <div className="flex gap-2">
          <Link
            href={`/calendar?m=${prevQ}`}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-[0_4px_20px_rgb(0,0,0,0.04)] ring-1 ring-gray-900/5 transition-all duration-200 hover:bg-gray-50 active:scale-[0.98]"
          >
            Previous
          </Link>
          <Link
            href={`/calendar?m=${nextQ}`}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-[0_4px_20px_rgb(0,0,0,0.04)] ring-1 ring-gray-900/5 transition-all duration-200 hover:bg-gray-50 active:scale-[0.98]"
          >
            Next
          </Link>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-gray-100 bg-gray-100">
        {WEEKDAYS.map((w) => (
          <div
            key={w}
            className="bg-gray-50 py-2 text-center text-xs font-semibold uppercase tracking-wider text-gray-400"
          >
            {w}
          </div>
        ))}
        {cells}
      </div>
      <div className="mt-4 flex flex-wrap gap-3 text-xs text-gray-500">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-green-200" /> Confirmed / In
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-yellow-200" /> Pending
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-gray-300" /> Cancelled
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-gray-100" /> Checked out
        </span>
      </div>
    </div>
  );
}
