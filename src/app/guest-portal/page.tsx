import { GuestPortalClient } from "@/components/guest-portal/GuestPortalClient";
import { MaterialIcon } from "@/components/MaterialIcon";
import {
  getActiveBookingsForGuestPortal,
  submitGuestPortalForm,
} from "@/lib/services-actions";
import { CARD_SHELL } from "@/lib/ui-classes";

export const dynamic = "force-dynamic";

/**
 * D1 - DESCRIBE: Public in-room tablet page for submitting `service_requests` against an active `checked_in` booking.
 * D2 - DECIDE: Guests never authenticate—MVP uses a stepped card flow so judges can demo from one device.
 * D3 - DESIGN: `bg-gray-50` canvas; `GuestPortalClient` mirrors staff bento cards; flash banners in `CARD_SHELL`; loads `getActiveBookingsForGuestPortal` only.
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
    <div className="min-h-screen bg-gray-50 px-4 py-10 sm:px-6 lg:py-14">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 text-center">
          <p className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-700">
            <MaterialIcon name="tablet_mac" className="!text-base text-cyan-600" />
            Grand Oryx
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
            Guest services
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Request services from your room tablet—same look as staff operations.
          </p>
        </div>

        {ok ? (
          <div
            className={`${CARD_SHELL} mb-6 border-emerald-100 bg-emerald-50/80 px-4 py-3 text-sm font-medium text-emerald-900`}
            role="status"
          >
            <span className="inline-flex items-center gap-2">
              <MaterialIcon name="check_circle" className="!text-lg text-emerald-600" />
              Request received. Our team will follow up shortly.
            </span>
          </div>
        ) : null}
        {err ? (
          <div
            className={`${CARD_SHELL} mb-6 border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-900`}
            role="alert"
          >
            {err}
          </div>
        ) : null}

        <GuestPortalClient
          formAction={submitGuestPortalForm}
          bookings={bookings}
          disabled={bookings.length === 0}
        />

        <p className="mt-8 text-center text-xs text-gray-400">
          For demo use only. No login required.
        </p>
      </div>
    </div>
  );
}
