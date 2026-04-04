import Link from "next/link";
import { notFound } from "next/navigation";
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
  if (s === "cancelled") return "bg-gray-200 text-gray-800";
  if (s === "pending") return "bg-yellow-100 text-yellow-800";
  if (s === "confirmed") return "bg-green-100 text-green-800";
  if (s === "checked_in") return "bg-green-100 text-green-900";
  if (s === "checked_out") return "bg-gray-100 text-gray-700";
  return "bg-indigo-50 text-indigo-800";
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

  const [guest, timeline, lifetimePaid, completedStays] = await Promise.all([
    getGuestProfile(id),
    getGuestBookingsTimeline(id),
    getGuestLifetimePaidTotal(id),
    countGuestCompletedStays(id),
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
            href="/guests"
            className="text-sm font-medium text-indigo-600 hover:underline"
          >
            ← Guests
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
            {guest.full_name}
          </h1>
          <p className="mt-1 text-sm text-gray-500">{guest.email}</p>
          {returning ? (
            <span className="mt-3 inline-flex rounded-full bg-indigo-100 px-3 py-1 text-xs font-medium text-indigo-800">
              Returning guest
            </span>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
            Lifetime spent (paid invoices)
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-gray-900">
            ${lifetimePaid.toFixed(2)}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
            Completed stays
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-gray-900">
            {completedStays}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
            National ID
          </p>
          <p className="mt-2 text-lg font-medium text-gray-900">
            {guest.national_id ?? "—"}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-lg font-semibold text-gray-900">Booking timeline</h2>
        <p className="mt-1 text-sm text-gray-500">
          Chronological order by check-in date.
        </p>
        {timeline.length === 0 ? (
          <p className="mt-6 text-sm text-gray-500">No bookings yet.</p>
        ) : (
          <ul className="mt-6 space-y-4">
            {timeline.map((row) => (
              <li
                key={row.id}
                className="flex flex-col gap-2 border-b border-gray-50 pb-4 last:border-b-0"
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
                    Booking total: ${Number(row.total_amount).toFixed(2)}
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
