import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingCheckInOutButtons } from "@/components/bookings/BookingCheckInOutButtons";
import { staffTodayYmd } from "@/lib/date-staff";
import {
  getBookingDetailForStaff,
  guestRoomFromBooking,
  type BookingListRow,
} from "@/lib/bookings-list-queries";
import {
  formatMoney,
  withStaffCurrencyQuery,
} from "@/lib/currency-utils";
import { getStaffCurrency } from "@/lib/currency-server";
import { CARD_SHELL } from "@/lib/ui-classes";

/**
 * D1 - DESCRIBE: Staff booking detail with folio summary and gated check-in / check-out actions.
 * D2 - DECIDE: Same eligibility rules as the ledger; `curr` preserved on all links for the currency toggle.
 * D3 - DESIGN: Grand Oryx bento card; mono booking id; emerald / cyan CTAs.
 */
export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [booking, currency] = await Promise.all([
    getBookingDetailForStaff(id),
    getStaffCurrency(),
  ]);
  if (!booking) {
    notFound();
  }

  const { guest, room } = guestRoomFromBooking(booking as BookingListRow);
  const today = staffTodayYmd();
  const canCheckIn =
    booking.status.toLowerCase() === "confirmed" &&
    booking.check_in_date === today;
  const canCheckOut = booking.status.toLowerCase() === "checked_in";

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">
          Grand Oryx · Bookings
        </p>
        <h1 className="mt-1">Booking</h1>
        <p className="mt-2 font-mono text-sm text-gray-600">{booking.id}</p>
        <p className="mt-2 text-sm text-gray-500 md:text-base">
          <Link
            href={withStaffCurrencyQuery("/bookings", currency)}
            className="font-medium text-cyan-700 hover:underline"
            scroll={false}
          >
            ← All bookings
          </Link>
        </p>
      </div>

      <section className={`${CARD_SHELL} p-6 sm:p-8`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-gray-900">{guest}</p>
            <p className="text-sm text-gray-600">
              Room <span className="font-mono font-medium">{room}</span>
            </p>
            <p className="text-sm text-gray-600">
              {booking.check_in_date} → {booking.check_out_date}
            </p>
            <p className="text-sm capitalize text-gray-700">
              Status:{" "}
              <span className="font-medium">
                {booking.status.replace(/_/g, " ")}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canCheckIn ? (
              <BookingCheckInOutButtons
                bookingId={booking.id}
                mode="check-in"
                currency={currency}
              />
            ) : null}
            {canCheckOut ? (
              <BookingCheckInOutButtons
                bookingId={booking.id}
                mode="check-out"
                scheduledCheckOutDate={booking.check_out_date}
                staffTodayYmd={today}
                currency={currency}
              />
            ) : null}
          </div>
        </div>
        <div className="mt-6 border-t border-gray-100 pt-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Folio
          </p>
          <p className="mt-2 text-lg font-semibold tabular-nums text-gray-900">
            {booking.total_amount != null
              ? formatMoney(Number(booking.total_amount), currency)
              : "—"}
          </p>
          {booking.special_requests ? (
            <p className="mt-4 text-sm text-gray-600">
              <span className="font-medium text-gray-800">Requests: </span>
              {booking.special_requests}
            </p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
