import Link from "next/link";
import { BookingCalendar } from "@/components/calendar/BookingCalendar";
import { RefreshPageButton } from "@/components/RefreshPageButton";
import {
  getBookingsForCalendarMonth,
  parseCalendarMonthParam,
} from "@/lib/calendar-queries";
import { getDashboardMetrics } from "@/lib/dashboard-queries";

const cardClass =
  "group block rounded-2xl border border-gray-100 bg-white p-8 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200 hover:border-indigo-100 hover:shadow-[0_12px_40px_rgb(0,0,0,0.06)] active:scale-[0.99]";

/**
 * D1 - DESCRIBE: Single stat tile for the live dashboard grid (label + numeric value + optional hint).
 * D2 - DECIDE: Repeats the same bento card language as the rest of staff so metrics feel first-class.
 * D3 - DESIGN: Presentational only; receives pre-computed strings/numbers from the page loader.
 */
function MetricTile({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-6 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200">
      <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
        {label}
      </p>
      <p className="mt-2 text-3xl font-bold tabular-nums text-gray-900">{value}</p>
      {hint ? <p className="mt-1 text-xs text-gray-500">{hint}</p> : null}
    </div>
  );
}

/**
 * D1 - DESCRIBE: Live operations hub: Supabase-backed room, arrival, revenue metrics, refresh control, quick links, and embedded month calendar.
 * D2 - DECIDE: One place to narrate property health during judging; all figures come from `getDashboardMetrics` + calendar query.
 * D3 - DESIGN: Async server page; parallel-fetch metrics and current-month bookings for the mini calendar; `RefreshPageButton` calls `router.refresh()` only.
 */
export default async function DashboardPage() {
  const [metrics, calMonth] = await Promise.all([
    getDashboardMetrics(),
    (async () => {
      const { year, month } = parseCalendarMonthParam(undefined);
      const bookings = await getBookingsForCalendarMonth(year, month);
      return { year, month, bookings };
    })(),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
            Dashboard
          </h1>
          <p className="mt-2 text-sm text-gray-500 md:text-base">
            Live snapshot of rooms, today&apos;s movement, and revenue.
          </p>
        </div>
        <RefreshPageButton />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricTile label="Available rooms" value={metrics.rooms.available} />
        <MetricTile label="Occupied" value={metrics.rooms.occupied} />
        <MetricTile label="Maintenance" value={metrics.rooms.maintenance} />
        <MetricTile label="Cleaning" value={metrics.rooms.cleaning} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MetricTile
          label="Occupancy rate"
          value={`${metrics.occupancyPct}%`}
          hint={`${metrics.rooms.occupied} of ${metrics.rooms.total} rooms`}
        />
        <MetricTile
          label="Check-ins today"
          value={metrics.todayCheckIns}
        />
        <MetricTile
          label="Check-outs today"
          value={metrics.todayCheckOuts}
        />
      </div>

      <div className="rounded-2xl border border-gray-100 bg-white p-6 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200 sm:p-8">
        <h2 className="text-lg font-semibold text-gray-900">Revenue today</h2>
        <p className="mt-1 text-sm text-gray-500">
          From invoices issued today (issued_at).
        </p>
        <div className="mt-6 grid gap-6 sm:grid-cols-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Total invoiced
            </p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-gray-900">
              ${metrics.revenueToday.invoiced.toFixed(2)}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Paid
            </p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-gray-900">
              ${metrics.revenueToday.paid.toFixed(2)}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Pending
            </p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-gray-900">
              ${metrics.revenueToday.pending.toFixed(2)}
            </p>
          </div>
        </div>
      </div>

      <div>
        <h2 className="mb-4 text-lg font-semibold text-gray-900">
          This month at a glance
        </h2>
        <BookingCalendar
          year={calMonth.year}
          month={calMonth.month}
          bookings={calMonth.bookings}
        />
        <p className="mt-3 text-center text-sm text-gray-500">
          <Link
            className="font-medium text-indigo-600 transition-all duration-200 hover:underline"
            href="/calendar"
          >
            Open full calendar
          </Link>
        </p>
      </div>

      <div>
        <h2 className="mb-4 text-lg font-semibold text-gray-900">Shortcuts</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Link className={cardClass} href="/rooms">
            <h3 className="text-base font-semibold text-gray-900 group-hover:text-indigo-700">
              Rooms
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-gray-500">
              Inventory and maintenance.
            </p>
          </Link>
          <Link className={cardClass} href="/guests">
            <h3 className="text-base font-semibold text-gray-900 group-hover:text-indigo-700">
              Guests
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-gray-500">
              Registry and profiles.
            </p>
          </Link>
          <Link className={cardClass} href="/calendar">
            <h3 className="text-base font-semibold text-gray-900 group-hover:text-indigo-700">
              Calendar
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-gray-500">
              Monthly booking grid.
            </p>
          </Link>
          <Link className={cardClass} href="/admin/settings">
            <h3 className="text-base font-semibold text-gray-900 group-hover:text-indigo-700">
              Admin
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-gray-500">
              Admin-only settings.
            </p>
          </Link>
        </div>
      </div>
    </div>
  );
}
