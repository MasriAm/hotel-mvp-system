import Link from "next/link";
import { BookingCheckInOutButtons } from "@/components/bookings/BookingCheckInOutButtons";
import { VipGoldBadge } from "@/components/guests/VipGoldBadge";
import { MaterialIcon } from "@/components/MaterialIcon";
import type { TodayMovementRow } from "@/lib/dashboard-arrivals-queries";
import {
  withStaffCurrencyQuery,
  type StaffCurrency,
} from "@/lib/currency-utils";
import { CARD_SHELL, PAGE_SECTION_TITLE } from "@/lib/ui-classes";
import { staffTodayYmd } from "@/lib/date-staff";

function MovementTable({
  title,
  icon,
  rows,
  empty,
  currency,
  mode,
  todayYmd,
}: {
  title: string;
  icon: string;
  rows: TodayMovementRow[];
  empty: string;
  currency: StaffCurrency;
  mode: "arrivals" | "departures";
  todayYmd: string;
}) {
  return (
    <div className={`${CARD_SHELL} flex flex-col overflow-hidden p-0 sm:p-0`}>
      <div className="border-b border-gray-100/80 bg-gradient-to-r from-white to-cyan-50/25 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-2">
          <MaterialIcon name={icon} className="!text-xl text-cyan-600" />
          <h2 className={`${PAGE_SECTION_TITLE} mb-0`}>{title}</h2>
          {mode === "arrivals" ? (
            <span
              className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#8a7220]"
              title="VIP guests are listed first with a gold star badge"
            >
              <MaterialIcon name="star" className="!text-sm text-[#D4AF37]" aria-hidden />
              VIP first
            </span>
          ) : null}
        </div>
      </div>
      {rows.length === 0 ? (
        <p className="px-5 py-8 text-sm text-gray-500 sm:px-6">{empty}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-gray-100 bg-gray-50/90 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              <tr>
                <th className="px-4 py-3 sm:px-5">Guest</th>
                <th className="px-4 py-3 sm:px-5">Room #</th>
                <th className="px-4 py-3 sm:px-5">Booking ID</th>
                <th className="px-4 py-3 text-right sm:px-5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {rows.map((row) => (
                <tr
                  key={row.bookingId}
                  className={[
                    "transition-colors hover:bg-cyan-50/30",
                    mode === "arrivals" && row.isVip
                      ? "border-l-4 border-l-[#D4AF37] bg-amber-50/35 shadow-[inset_0_0_0_1px_rgba(212,175,55,0.25)]"
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <td className="px-4 py-3 font-medium text-gray-900 sm:px-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={withStaffCurrencyQuery(
                          `/bookings/${encodeURIComponent(row.bookingId)}`,
                          currency,
                        )}
                        scroll={false}
                        className="text-english-name text-cyan-800 hover:underline"
                      >
                        {row.guestName}
                      </Link>
                      {row.isVip ? <VipGoldBadge /> : null}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-gray-800 sm:px-5">
                    {row.roomNumber}
                  </td>
                  <td className="max-w-[12rem] px-4 py-3 font-mono text-[11px] text-gray-600 sm:max-w-none sm:px-5 sm:text-xs">
                    <span className="break-all">{row.bookingId}</span>
                  </td>
                  <td className="px-4 py-3 text-right sm:px-5">
                    {mode === "arrivals" ? (
                      <BookingCheckInOutButtons
                        bookingId={row.bookingId}
                        mode="check-in"
                        currency={currency}
                      />
                    ) : (
                      <BookingCheckInOutButtons
                        bookingId={row.bookingId}
                        mode="check-out"
                        scheduledCheckOutDate={row.scheduledCheckOutDate}
                        staffTodayYmd={todayYmd}
                        currency={currency}
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/**
 * D1 - DESCRIBE: Side-by-side bento tables for today’s arrivals and departures with inline check-in/out.
 * D2 - DECIDE: Rows use `withStaffCurrencyQuery` on links so `curr` survives navigation from the dashboard.
 * D3 - DESIGN: Grand Oryx — calm borders, Material Rounded icons, mono booking ids, primary CTAs.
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
  const todayYmd = staffTodayYmd();
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <MovementTable
        title="Today's Arrivals"
        icon="flight_land"
        rows={arrivals}
        empty="No confirmed arrivals scheduled for today."
        currency={currency}
        mode="arrivals"
        todayYmd={todayYmd}
      />
      <MovementTable
        title="Today's Departures"
        icon="flight_takeoff"
        rows={departures}
        empty="No in-house departures scheduled for today."
        currency={currency}
        mode="departures"
        todayYmd={todayYmd}
      />
    </div>
  );
}
