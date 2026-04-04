import Link from "next/link";
import { MaterialIcon } from "@/components/MaterialIcon";
import type { TodayMovementRow } from "@/lib/dashboard-arrivals-queries";
import {
  withStaffCurrencyQuery,
  type StaffCurrency,
} from "@/lib/currency-utils";
import { CARD_SHELL, PAGE_SECTION_TITLE } from "@/lib/ui-classes";

function MovementList({
  title,
  icon,
  rows,
  empty,
  currency,
}: {
  title: string;
  icon: string;
  rows: TodayMovementRow[];
  empty: string;
  currency: StaffCurrency;
}) {
  return (
    <div className={`${CARD_SHELL} flex flex-col p-6 sm:p-8`}>
      <div className="mb-4 flex items-center gap-2">
        <MaterialIcon name={icon} className="!text-xl text-cyan-600" />
        <h2 className={`${PAGE_SECTION_TITLE} mb-0`}>{title}</h2>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-gray-500">{empty}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((row) => (
            <li key={row.bookingId}>
              <Link
                href={withStaffCurrencyQuery(
                  `/bookings/${encodeURIComponent(row.bookingId)}`,
                  currency,
                )}
                scroll={false}
                className="flex flex-col gap-1 rounded-xl border border-gray-100 bg-white/90 px-4 py-3 text-sm shadow-[0_4px_20px_rgb(0,0,0,0.04)] ring-1 ring-gray-900/5 transition-all hover:border-cyan-200 hover:bg-cyan-50/40"
              >
                <span className="font-semibold text-gray-900">
                  {row.guestName}
                </span>
                <span className="text-xs text-gray-500">
                  Room{" "}
                  <span className="font-mono font-medium text-gray-700">
                    {row.roomNumber}
                  </span>
                  {" · "}
                  Booking{" "}
                  <span className="font-mono text-[11px] text-gray-600">
                    {row.bookingId}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * D1 - DESCRIBE: Side-by-side bento lists for today’s arrivals and departures with links to booking detail.
 * D2 - DECIDE: Rows use `withStaffCurrencyQuery` so `curr` survives navigation from the dashboard.
 * D3 - DESIGN: Grand Oryx — calm borders, Material Rounded icons, mono booking ids.
 */
export function DashboardArrivalDepartureCards({
  arrivals,
  departures,
  currency,
}: {
  arrivals: TodayMovementRow[];
  departures: TodayMovementRow[];
  currency: StaffCurrency;
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <MovementList
        title="Today's expected arrivals"
        icon="flight_land"
        rows={arrivals}
        empty="No confirmed arrivals scheduled for today."
        currency={currency}
      />
      <MovementList
        title="Today's expected departures"
        icon="flight_takeoff"
        rows={departures}
        empty="No in-house departures scheduled for today."
        currency={currency}
      />
    </div>
  );
}
