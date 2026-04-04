import Link from "next/link";
import { Suspense } from "react";
import { DateRangeFilter } from "@/components/DateRangeFilter";
import { DownloadCsvButton } from "@/components/DownloadCsvButton";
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
  if (s === "cancelled") return "bg-gray-200 text-gray-800";
  if (s === "pending") return "bg-yellow-100 text-yellow-800";
  if (s === "confirmed") return "bg-green-100 text-green-800";
  if (s === "checked_in") return "bg-green-100 text-green-900";
  if (s === "checked_out") return "bg-gray-100 text-gray-700";
  return "bg-indigo-50 text-indigo-800";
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
 * D3 - DESIGN: `searchParams` drives `parseBookingDateRangeParams`; `Suspense` wraps `DateRangeFilter`; exports `guestRoomFromBooking` labels.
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
  const bookings = await getBookingsForList(range);
  const { headers, rows } = bookingExportPayload(bookings);
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `bookings-${stamp}.csv`;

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

      <Suspense
        fallback={
          <div className="rounded-2xl border border-gray-100 bg-white p-6 text-sm text-gray-500 shadow-sm">
            Loading filters…
          </div>
        }
      >
        <DateRangeFilter initialFrom={from} initialTo={to} />
      </Suspense>

      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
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
        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-100">
          <table className="min-w-full text-left text-sm text-gray-800">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Guest
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Room
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Stay
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Status
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {bookings.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-6 text-center text-sm text-gray-500"
                  >
                    No bookings in this range.
                  </td>
                </tr>
              ) : (
                bookings.map((b) => {
                  const { guest, room } = guestRoomFromBooking(b);
                  return (
                    <tr
                      key={b.id}
                      className="border-b border-gray-50 last:border-b-0"
                    >
                      <td className="px-4 py-3">
                        <Link
                          className="font-medium text-indigo-600 hover:text-indigo-800 hover:underline"
                          href={`/guests/${b.guest_id}`}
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
                          ? `$${Number(b.total_amount).toFixed(2)}`
                          : "—"}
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
