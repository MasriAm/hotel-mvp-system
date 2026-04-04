import { BookingCalendar } from "@/components/calendar/BookingCalendar";
import { MetricTile } from "@/components/staff/MetricTile";
import { getStaffCurrency } from "@/lib/currency-server";
import {
  type CalendarBookingRow,
  getBookingsForCalendarMonth,
  parseCalendarMonthParam,
} from "@/lib/calendar-queries";
import { getRooms } from "@/lib/rooms-queries";

function bookingMonthStatusStats(bookings: CalendarBookingRow[]) {
  let active = 0;
  let pending = 0;
  let cancelled = 0;
  let checkedOut = 0;
  for (const b of bookings) {
    const s = b.status.toLowerCase();
    if (s === "pending") pending++;
    else if (s === "cancelled") cancelled++;
    else if (s === "checked_out") checkedOut++;
    else if (s === "confirmed" || s === "checked_in") active++;
  }
  return {
    total: bookings.length,
    active,
    pending,
    cancelled,
    checkedOut,
  };
}

type Search = { m?: string };

/**
 * D1 - DESCRIBE: Full-page monthly booking calendar driven by `?m=YYYY-MM` with Supabase-overlapping bookings.
 * D2 - DECIDE: Dedicated route for judges who want a focused month view without dashboard chrome noise.
 * D3 - DESIGN: Awaits `searchParams.m`; loads month bookings + full room list for timeline rows; renders `BookingCalendar` only.
 */
export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const { year, month } = parseCalendarMonthParam(params.m);
  const [bookings, rooms, currency] = await Promise.all([
    getBookingsForCalendarMonth(year, month),
    getRooms(),
    getStaffCurrency(),
  ]);
  const stats = bookingMonthStatusStats(bookings);
  const roomRows = rooms.map((r) => ({
    id: r.id,
    room_number: r.room_number,
  }));

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-violet-700">
          Schedule
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
          Booking calendar
        </h1>
        <p className="mt-2 text-sm text-gray-500 md:text-base">
          Color-coded stays by booking status. Navigate by month.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <MetricTile
          label="Bookings (month)"
          value={stats.total}
          hint="Rows overlapping this month"
          tone="violet"
        />
        <MetricTile
          label="Active / in-house"
          value={stats.active}
          hint="Confirmed or checked in"
          tone="emerald"
        />
        <MetricTile label="Pending" value={stats.pending} tone="amber" />
        <MetricTile label="Checked out" value={stats.checkedOut} tone="slate" />
        <MetricTile label="Cancelled" value={stats.cancelled} tone="rose" />
      </div>

      <BookingCalendar
        year={year}
        month={month}
        bookings={bookings}
        rooms={roomRows}
        currency={currency}
        interactive
        className="border-violet-100 bg-gradient-to-br from-violet-50/40 to-white ring-violet-100/70"
      />
    </div>
  );
}
