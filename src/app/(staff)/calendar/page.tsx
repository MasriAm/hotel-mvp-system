import { BookingCalendar } from "@/components/calendar/BookingCalendar";
import {
  getBookingsForCalendarMonth,
  parseCalendarMonthParam,
} from "@/lib/calendar-queries";

type Search = { m?: string };

/**
 * D1 - DESCRIBE: Full-page monthly booking calendar driven by `?m=YYYY-MM` with Supabase-overlapping bookings.
 * D2 - DECIDE: Dedicated route for judges who want a focused month view without dashboard chrome noise.
 * D3 - DESIGN: Awaits `searchParams.m`; loads `getBookingsForCalendarMonth`; renders `BookingCalendar` only.
 */
export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const { year, month } = parseCalendarMonthParam(params.m);
  const bookings = await getBookingsForCalendarMonth(year, month);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
          Booking calendar
        </h1>
        <p className="mt-2 text-sm text-gray-500 md:text-base">
          Color-coded stays by booking status. Navigate by month.
        </p>
      </div>
      <BookingCalendar year={year} month={month} bookings={bookings} />
    </div>
  );
}
