import {
  getActiveBookingsForGuestPortal,
  submitGuestPortalForm,
} from "@/lib/services-actions";

export const dynamic = "force-dynamic";

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white/90 px-3 py-2.5 text-sm text-gray-900 shadow-[0_4px_20px_rgb(0,0,0,0.06)] outline-none ring-1 ring-gray-900/5 transition-all duration-200 placeholder:text-gray-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-600";

const labelClass = "text-xs font-semibold uppercase tracking-wider text-gray-400";

/**
 * D1 - DESCRIBE: Public in-room tablet page for submitting `service_requests` against an active `checked_in` booking.
 * D2 - DECIDE: Guests never authenticate—MVP uses a booking picker so judges can demo from one device.
 * D3 - DESIGN: Awaits `searchParams` flash flags; loads `getActiveBookingsForGuestPortal`; posts to `submitGuestPortalForm`; glass/bento shell outside staff layout.
 */
export default async function GuestPortalPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const bookings = await getActiveBookingsForGuestPortal();
  const err = sp.error ? decodeURIComponent(sp.error) : null;
  const ok = sp.submitted === "1";

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 px-4 py-12 sm:px-6">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.15),_transparent_50%)]"
        aria-hidden
      />
      <div className="relative mx-auto max-w-lg">
        <div className="mb-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
            Grand Oryx
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white">
            Guest services
          </h1>
          <p className="mt-2 text-sm text-indigo-200/80">
            Request services from your room tablet.
          </p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-white/80 p-6 shadow-[0_24px_80px_rgb(0,0,0,0.25)] ring-1 ring-white/20 backdrop-blur-md sm:p-8">
          {ok ? (
            <div
              className="mb-6 rounded-2xl border border-emerald-200/80 bg-emerald-50/90 px-4 py-3 text-sm font-medium text-emerald-900 ring-1 ring-emerald-900/5"
              role="status"
            >
              Request received. Our team will follow up shortly.
            </div>
          ) : null}
          {err ? (
            <div
              className="mb-6 rounded-2xl border border-red-200/80 bg-red-50/90 px-4 py-3 text-sm text-red-900 ring-1 ring-red-900/5"
              role="alert"
            >
              {err}
            </div>
          ) : null}

          <form action={submitGuestPortalForm} className="space-y-5">
            <div className="flex flex-col gap-2">
              <label className={labelClass} htmlFor="booking_id">
                Your stay
              </label>
              <select
                id="booking_id"
                name="booking_id"
                required
                className={inputClass}
                defaultValue=""
              >
                <option value="" disabled>
                  {bookings.length === 0
                    ? "No active stays (check in at front desk first)"
                    : "Select your reservation"}
                </option>
                {bookings.map((b) => (
                  <option key={b.id} value={b.id}>
                    Room {b.roomLabel} · {b.guestLabel} · {b.check_in_date} →{" "}
                    {b.check_out_date}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <label className={labelClass} htmlFor="category">
                Category
              </label>
              <select
                id="category"
                name="category"
                required
                className={inputClass}
                defaultValue=""
              >
                <option value="" disabled>
                  Select a category...
                </option>
                <option value="food">Food & Beverage</option>
                <option value="laundry">Laundry</option>
                <option value="cleaning">Housekeeping</option>
                <option value="maintenance">Maintenance</option>
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <label className={labelClass} htmlFor="note">
                Note
              </label>
              <textarea
                id="note"
                name="note"
                required
                rows={4}
                placeholder="e.g. Extra towels, dinner for two, press shirt by 6pm"
                className={`${inputClass} min-h-[120px] resize-y`}
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-[0_8px_30px_rgb(0,0,0,0.2)] transition-all duration-200 hover:bg-slate-800 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50"
              disabled={bookings.length === 0}
            >
              Submit request
            </button>
          </form>
        </div>

        <p className="mt-8 text-center text-xs text-indigo-200/60">
          For demo use only. No login required.
        </p>
      </div>
    </div>
  );
}
