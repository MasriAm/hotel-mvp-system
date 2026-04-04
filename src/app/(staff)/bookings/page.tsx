import Link from "next/link";
import { Suspense } from "react";
import { BookingForm } from "@/components/bookings/BookingForm";
import { DateRangeFilter } from "@/components/DateRangeFilter";
import { DownloadCsvButton } from "@/components/DownloadCsvButton";
import { formatMoney, withStaffCurrencyQuery } from "@/lib/currency-utils";
import { getStaffCurrency } from "@/lib/currency-server";
import { getGuests } from "@/lib/guests-queries";
import { getRooms } from "@/lib/rooms-queries";
import { BookingCheckInOutButtons } from "@/components/bookings/BookingCheckInOutButtons";
import { staffTodayYmd } from "@/lib/date-staff";
import {
  getBookingsForList,
  guestRoomFromBooking,
  parseBookingDateRangeParams,
  type BookingListRow,
} from "@/lib/bookings-list-queries";

type Search = { from?: string; to?: string };

/**
 * D1 - DESCRIBE: Maps a booking status string to a compact pill class for the ledger table.
 * D2 - DECIDE: Same semantic colors as the calendar and guest timeline so the story stays consistent.
 * D3 - DESIGN: Case-insensitive; `checked_out` uses muted slate.
 */
function bookingStatusClass(status: string): string {
  const s = status.toLowerCase();
  if (s === "cancelled")
    return "border border-gray-200 bg-gray-100 text-gray-800";
  if (s === "pending")
    return "border border-yellow-200 bg-yellow-50 text-yellow-800";
  if (s === "confirmed")
    return "border border-green-200 bg-green-50 text-green-800";
  if (s === "checked_in")
    return "border border-green-200 bg-green-50 text-green-900";
  if (s === "checked_out")
    return "border border-gray-200 bg-gray-50 text-gray-700";
  return "border border-indigo-200 bg-indigo-50 text-indigo-800";
}

/**
 * D1 - DESCRIBE: Builds CSV rows for the bookings list mirroring the on-screen columns.
 * D2 - DECIDE: Export uses the same filtered dataset as the table—no hidden rows.
 * D3 - DESIGN: Uses `guestRoomFromBooking`; guest email included for front-desk reconciliation.
 */
function bookingExportPayload(rows: BookingListRow[]) {
  const headers = [
    "Booking ID",
    "Guest",
    "Email",
    "Room",
    "Check-in",
    "Check-out",
    "Status",
    "Total",
  ];
  const data = rows.map((b) => {
    const { guest, room, email } = guestRoomFromBooking(b);
    return [
      b.id,
      guest,
      email,
      room,
      b.check_in_date,
      b.check_out_date,
      b.status,
      b.total_amount ?? "",
    ];
  });
  return { headers, rows: data };
}

/**
 * D1 - DESCRIBE: Bookings ledger with stay overlap date filter, guest links, status pills, and CSV export.
 * D2 - DECIDE: Operations cross-checks this list against the calendar during the demo.
 * D3 - DESIGN: `BookingForm` loads guest + room options; `searchParams` drives `parseBookingDateRangeParams`; `Suspense` wraps `DateRangeFilter`.
 */
export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const from = typeof params.from === "string" ? params.from : "";
  const to = typeof params.to === "string" ? params.to : "";
  const range = parseBookingDateRangeParams(
    from || undefined,
    to || undefined,
  );
  const [bookings, guestRows, roomRows, currency] = await Promise.all([
    getBookingsForList(range),
    getGuests(),
    getRooms(),
    getStaffCurrency(),
  ]);
  const { headers, rows } = bookingExportPayload(bookings);
  const guestOptions = guestRows.map((g) => ({
    id: g.id,
    full_name: g.full_name,
    email: g.email,
    is_vip: g.is_vip,
  }));
  const availableRooms = roomRows
    .filter((r) => r.status === "available")
    .map((r) => ({
      id: r.id,
      room_number: r.room_number,
      room_type: r.room_type,
    }));
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `bookings-${stamp}.csv`;
  const todayYmd = staffTodayYmd();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
          Bookings
        </h1>
        <p className="mt-2 text-sm text-gray-500 md:text-base">
          Stays with optional date overlap filter (range applies to nights that touch the window).
        </p>
      </div>

      <BookingForm guests={guestOptions} availableRooms={availableRooms} />

      <Suspense
        fallback={
          <div className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white p-6 text-sm text-gray-500 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <span
              className="h-4 w-4 shrink-0 animate-pulse rounded-full bg-gray-200"
              aria-hidden
            />
            Loading filters…
          </div>
        }
      >
        <DateRangeFilter initialFrom={from} initialTo={to} />
      </Suspense>

      <section className="rounded-2xl border border-gray-100 bg-white p-6 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">All bookings</h2>
            <p className="mt-1 text-sm text-gray-500">
              {bookings.length} row{bookings.length === 1 ? "" : "s"} in this view.
            </p>
          </div>
          <DownloadCsvButton
            filename={filename}
            headers={headers}
            rows={rows}
            label="Download CSV"
          />
        </div>
        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-100 ring-1 ring-gray-900/5">
          <table className="min-w-full text-left text-sm text-gray-800">
            <thead className="bg-gray-50/80">
              <tr>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Guest
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Room
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Stay
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Status
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Total
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Booking ID
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Detail
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {bookings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-0">
                    <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
                      <div className="rounded-2xl bg-gray-50 p-4 text-gray-300 ring-1 ring-gray-900/5">
                        <svg
                          className="h-10 w-10"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          aria-hidden
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.5}
                            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                      </div>
                      <p className="text-sm font-medium text-gray-700">
                        No bookings in this range
                      </p>
                      <p className="max-w-xs text-xs text-gray-500">
                        Try widening the date range or clearing filters.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                bookings.map((b) => {
                  const { guest, room } = guestRoomFromBooking(b);
                  const canCheckIn =
                    b.status.toLowerCase() === "confirmed" &&
                    b.check_in_date === todayYmd;
                  const canCheckOut = b.status.toLowerCase() === "checked_in";
                  return (
                    <tr
                      key={b.id}
                      className="border-b border-gray-50 transition-all duration-200 last:border-b-0 hover:bg-gray-50/80"
                    >
                      <td className="px-4 py-3">
                        <Link
                          className="text-english-name font-medium text-cyan-700 transition-all duration-200 hover:text-cyan-900 hover:underline"
                          href={withStaffCurrencyQuery(
                            `/guests/${b.guest_id}`,
                            currency,
                          )}
                        >
                          {guest}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-gray-700">{room}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-700">
                        {b.check_in_date} → {b.check_out_date}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-medium capitalize ${bookingStatusClass(b.status)}`}
                        >
                          {b.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3 tabular-nums text-gray-900">
                        {b.total_amount != null
                          ? formatMoney(Number(b.total_amount), currency)
                          : "—"}
                      </td>
                      <td className="max-w-[11rem] px-4 py-3 font-mono text-[11px] leading-snug text-gray-600">
                        <span className="break-all">{b.id}</span>
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          className="text-sm font-medium text-gray-700 underline-offset-2 hover:text-cyan-800 hover:underline"
                          href={withStaffCurrencyQuery(
                            `/bookings/${encodeURIComponent(b.id)}`,
                            currency,
                          )}
                          scroll={false}
                        >
                          View
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          {canCheckIn ? (
                            <BookingCheckInOutButtons
                              bookingId={b.id}
                              mode="check-in"
                              currency={currency}
                            />
                          ) : null}
                          {canCheckOut ? (
                            <BookingCheckInOutButtons
                              bookingId={b.id}
                              mode="check-out"
                              scheduledCheckOutDate={b.check_out_date}
                              staffTodayYmd={todayYmd}
                              currency={currency}
                            />
                          ) : null}
                          {!canCheckIn && !canCheckOut ? (
                            <span className="text-xs text-gray-400">—</span>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
