import Link from "next/link";
import { notFound } from "next/navigation";
import { VipGoldBadge } from "@/components/guests/VipGoldBadge";
import { formatMoney, withStaffCurrencyQuery } from "@/lib/currency-utils";
import { getStaffCurrency } from "@/lib/currency-server";
import {
  countGuestCompletedStays,
  getGuestBookingsTimeline,
  getGuestLifetimePaidTotal,
  getGuestProfile,
  type GuestBookingRow,
} from "@/lib/guest-detail-queries";

/**
 * D1 - DESCRIBE: Maps a booking `status` to pill classes for the guest timeline (aligned with calendar semantics).
 * D2 - DECIDE: Staff recognize the same color language as the rooms table and calendar.
 * D3 - DESIGN: Case-insensitive; `checked_out` uses a muted slate pill.
 */
function timelineStatusClass(status: string): string {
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
 * D1 - DESCRIBE: Resolves nested `rooms` from a Supabase booking row for display.
 * D2 - DECIDE: Type shape varies slightly by PostgREST; we normalize to a single string.
 * D3 - DESIGN: Input: `GuestBookingRow`; output: room number or em dash.
 */
function roomLabel(row: GuestBookingRow): string {
  const r = row.rooms;
  if (Array.isArray(r) && r[0] && typeof r[0] === "object") {
    return String((r[0] as { room_number: string }).room_number);
  }
  if (r && typeof r === "object" && !Array.isArray(r) && "room_number" in r) {
    return String((r as { room_number: string }).room_number);
  }
  return "—";
}

/**
 * D1 - DESCRIBE: Guest profile with lifetime spend, returning-guest badge, and chronological booking timeline.
 * D2 - DECIDE: Reception needs one screen to justify upgrades and recognize repeat visitors during the demo.
 * D3 - DESIGN: Parallel `getGuestProfile`, timeline, lifetime totals, completed-stay count; `notFound` when id missing.
 */
export default async function GuestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [guest, timeline, lifetimePaid, completedStays, currency] =
    await Promise.all([
      getGuestProfile(id),
      getGuestBookingsTimeline(id),
      getGuestLifetimePaidTotal(id),
      countGuestCompletedStays(id),
      getStaffCurrency(),
    ]);

  if (!guest) {
    notFound();
  }

  const returning = completedStays >= 2;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href={withStaffCurrencyQuery("/guests", currency)}
            className="text-sm font-medium text-cyan-700 transition-all duration-200 hover:underline"
          >
            ← Guests
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
            {guest.full_name}
          </h1>
          <p className="mt-1 text-sm text-gray-500">{guest.email}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {guest.is_vip ? <VipGoldBadge /> : null}
            {returning ? (
              <span className="inline-flex rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-800">
                Returning guest
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl border border-gray-100 bg-white p-6 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Lifetime spent (paid invoices)
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-gray-900">
            {formatMoney(lifetimePaid, currency)}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-white p-6 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Completed stays
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-gray-900">
            {completedStays}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-white p-6 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            National ID
          </p>
          <p className="mt-2 text-lg font-medium text-gray-900">
            {guest.national_id ?? "—"}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-gray-100 bg-white p-6 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200 sm:p-8">
        <h2 className="text-lg font-semibold text-gray-900">Booking timeline</h2>
        <p className="mt-1 text-sm text-gray-500">
          Chronological order by check-in date.
        </p>
        {timeline.length === 0 ? (
          <div className="mt-8 flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-gray-200 bg-gray-50/50 px-6 py-12 text-center">
            <div className="rounded-2xl bg-white p-4 text-gray-300 shadow-[0_4px_20px_rgb(0,0,0,0.04)] ring-1 ring-gray-900/5">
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
            <p className="text-sm font-medium text-gray-700">No bookings yet</p>
            <p className="max-w-sm text-xs text-gray-500">
              New stays will appear here in chronological order.
            </p>
          </div>
        ) : (
          <ul className="mt-6 space-y-4">
            {timeline.map((row) => (
              <li
                key={row.id}
                className="flex flex-col gap-2 border-b border-gray-50 pb-4 transition-all duration-200 last:border-b-0 hover:bg-gray-50/30"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-medium capitalize ${timelineStatusClass(row.status)}`}
                  >
                    {row.status.replace("_", " ")}
                  </span>
                  <span className="text-sm font-semibold text-gray-900">
                    Room {roomLabel(row)}
                  </span>
                </div>
                <p className="text-sm text-gray-600">
                  {row.check_in_date} → {row.check_out_date}
                </p>
                {row.total_amount != null ? (
                  <p className="text-xs text-gray-500">
                    Booking total:{" "}
                    {formatMoney(Number(row.total_amount), currency)}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
