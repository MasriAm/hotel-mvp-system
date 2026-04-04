import { QueryAlerts } from "@/components/QueryAlerts";
import {
  GuestCreateForm,
  GuestEditForm,
  GuestsTable,
} from "@/components/guests/GuestForms";
import { getGuestById, getGuests } from "@/lib/guests-queries";

type Search = {
  error?: string;
  saved?: string;
  edit?: string;
  deleted?: string;
};

/**
 * D1 - DESCRIBE: Guest registry with add/edit flows and duplicate-safe email and national ID fields.
 * D2 - DECIDE: Reception must capture government ID next to contact info for audit and booking linkage.
 * D3 - DESIGN: Loads all guests; optional `edit` query hydrates `GuestEditForm`; flash messages from actions; list wrapped in white card.
 */
export default async function GuestsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const guests = await getGuests();
  const editingId = params.edit ?? "";
  const editGuest = editingId ? await getGuestById(editingId) : null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
          Guests
        </h1>
        <p className="mt-2 text-sm text-gray-500 md:text-base">
          Emails and national IDs must remain unique across the registry.
        </p>
      </div>

      <QueryAlerts
        error={params.error}
        saved={params.saved === "1"}
        deleted={params.deleted === "1"}
      />

      {editingId && !editGuest ? (
        <div
          className="rounded-2xl border border-amber-100 bg-white p-4 text-sm text-amber-900 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200"
          role="alert"
        >
          Guest not found for edit.{" "}
          <a
            className="font-medium text-indigo-600 transition-all duration-200 hover:underline"
            href="/guests"
          >
            Clear filter
          </a>
        </div>
      ) : null}

      {!editGuest ? <GuestCreateForm /> : <GuestEditForm guest={editGuest} />}

      <section className="rounded-2xl border border-gray-100 bg-white p-6 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200 sm:p-8">
        <h2 className="text-lg font-semibold text-gray-900">All guests</h2>
        <p className="mt-1 text-sm text-gray-500">
          Registry for check-in and bookings.
        </p>
        <div className="mt-6">
          <GuestsTable guests={guests} />
        </div>
      </section>
    </div>
  );
}
