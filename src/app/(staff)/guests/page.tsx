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
 * D3 - DESIGN: Loads all guests; optional `edit` query hydrates `GuestEditForm`; flash messages from actions.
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
        <h1 className="text-2xl font-semibold text-white">Guests</h1>
        <p className="mt-1 text-sm text-slate-400">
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
          className="rounded-md border border-amber-500/40 bg-amber-950/30 px-3 py-2 text-sm text-amber-100"
          role="alert"
        >
          Guest not found for edit.{" "}
          <a className="underline" href="/guests">
            Clear filter
          </a>
        </div>
      ) : null}

      {!editGuest ? <GuestCreateForm /> : <GuestEditForm guest={editGuest} />}

      <div className="space-y-2">
        <h2 className="text-lg font-medium text-white">All guests</h2>
        <GuestsTable guests={guests} />
      </div>
    </div>
  );
}
