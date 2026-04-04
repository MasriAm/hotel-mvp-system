import { DownloadCsvButton } from "@/components/DownloadCsvButton";
import { QueryAlerts } from "@/components/QueryAlerts";
import {
  GuestCreateForm,
  GuestEditForm,
  GuestsTable,
} from "@/components/guests/GuestForms";
import { MetricTile } from "@/components/staff/MetricTile";
import { getStaffCurrency } from "@/lib/currency-server";
import { getGuestById, getGuestsForStaffTable } from "@/lib/guests-queries";
import { exportGuestsCsvAction } from "@/lib/registry-export-actions";
import { CARD_SHELL } from "@/lib/ui-classes";

type Search = {
  error?: string;
  saved?: string;
  vip?: string;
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
  const [guests, currency, guestsCsv] = await Promise.all([
    getGuestsForStaffTable(),
    getStaffCurrency(),
    exportGuestsCsvAction(),
  ]);
  const stamp = new Date().toISOString().slice(0, 10);
  const guestsFilename = `guests-${stamp}.csv`;
  const editingId = params.edit ?? "";
  const editGuest = editingId ? await getGuestById(editingId) : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">
            Registry
          </p>
          <h1 className="mt-1">Guests</h1>
          <p className="mt-2 text-sm text-gray-500 md:text-base">
            Emails and national IDs must remain unique across the registry.
          </p>
        </div>
        <DownloadCsvButton
          filename={guestsFilename}
          headers={guestsCsv.headers}
          rows={guestsCsv.rows}
          label="Download CSV"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MetricTile
          label="Registered guests"
          value={guests.length}
          hint="Total profiles in this property"
          tone="cyan"
        />
      </div>

      <QueryAlerts
        error={params.error}
        saved={params.saved === "1"}
        vipSaved={params.vip === "1"}
        deleted={params.deleted === "1"}
      />

      {editingId && !editGuest ? (
        <div
          className="rounded-2xl border border-amber-100 bg-white p-4 text-sm text-amber-900 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200"
          role="alert"
        >
          Guest not found for edit.{" "}
          <a
            className="font-medium text-cyan-700 transition-all duration-200 hover:underline"
            href="/guests"
          >
            Clear filter
          </a>
        </div>
      ) : null}

      {!editGuest ? (
        <GuestCreateForm />
      ) : (
        <GuestEditForm guest={editGuest} currency={currency} />
      )}

      <section
        className={`${CARD_SHELL} border-cyan-100 bg-gradient-to-br from-cyan-50/30 to-white p-6 sm:p-8`}
      >
        <h2 className="text-lg font-semibold text-gray-900">All guests</h2>
        <p className="mt-1 text-sm text-gray-500">
          Registry for check-in and bookings.
        </p>
        <div className="mt-6">
          <GuestsTable guests={guests} currency={currency} />
        </div>
      </section>
    </div>
  );
}
