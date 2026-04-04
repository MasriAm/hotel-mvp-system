import { formatMoney } from "@/lib/currency-utils";
import { getStaffCurrency } from "@/lib/currency-server";
import {
  fetchPendingServiceRequests,
  fetchResolvedServiceRequests,
  resolveServiceRequestFromForm,
} from "@/lib/services-actions";
import {
  ACTION_RESOLVE,
  CARD_SHELL,
  INPUT_FIELD,
  TABLE_BODY_ROW,
  TABLE_HEADER_TH,
} from "@/lib/ui-classes";

export const dynamic = "force-dynamic";

/**
 * D1 - DESCRIBE: Maps stored category codes to display labels in the operations queue.
 * D2 - DECIDE: Staff scan Title Case labels faster than lowercase enum keys.
 * D3 - DESIGN: Lowercases input; passthrough for unknown values.
 */
function categoryLabel(code: string): string {
  const m: Record<string, string> = {
    food: "Food & Beverage",
    laundry: "Laundry",
    cleaning: "Housekeeping",
    maintenance: "Maintenance",
  };
  return m[code.toLowerCase()] ?? code;
}

/**
 * D1 - DESCRIBE: Formats `created_at` ISO timestamps for the pending queue “Time” column.
 * D2 - DECIDE: Relative time is unnecessary—absolute local time matches front-desk clocks.
 * D3 - DESIGN: Try/catch around `Date` parsing; falls back to raw string.
 */
function formatRequestTime(iso: string): string {
  if (!iso || !iso.trim()) return "—";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return "—";
  }
}

/**
 * D1 - DESCRIBE: Staff services hub: pending queue with inline resolve forms and a resolved audit log.
 * D2 - DECIDE: One screen closes the guest-tablet storyline without opening Supabase.
 * D3 - DESIGN: Parallel-fetch pending + resolved; URL flash params for success/error; `resolveServiceRequestFromForm` posts per row.
 */
export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; resolved?: string }>;
}) {
  const sp = await searchParams;
  const currency = await getStaffCurrency();
  let pending: Awaited<ReturnType<typeof fetchPendingServiceRequests>> = [];
  let resolved: Awaited<ReturnType<typeof fetchResolvedServiceRequests>> = [];
  let loadError: string | null = null;
  try {
    const pair = await Promise.all([
      fetchPendingServiceRequests(),
      fetchResolvedServiceRequests(),
    ]);
    pending = pair[0];
    resolved = pair[1];
  } catch (e) {
    console.error("ServicesPage: failed to load queues", e);
    loadError =
      e instanceof Error ? e.message : "Could not load service requests.";
  }
  const err = sp.error ? decodeURIComponent(sp.error) : null;
  const ok = sp.resolved === "1";

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
          Guest services
        </h1>
        <p className="mt-2 text-sm text-gray-500 md:text-base">
          Resolve tablet requests and record charges before check-out invoicing.
        </p>
      </div>

      {ok ? (
        <div
          className="rounded-2xl border border-emerald-100 bg-white px-4 py-3 text-sm font-medium text-emerald-800 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]"
          role="status"
        >
          Request marked resolved.
        </div>
      ) : null}
      {err ? (
        <div
          className="rounded-2xl border border-red-100 bg-white px-4 py-3 text-sm text-red-800 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]"
          role="alert"
        >
          {err}
        </div>
      ) : null}
      {loadError ? (
        <div
          className="rounded-2xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.04)]"
          role="alert"
        >
          {loadError}
        </div>
      ) : null}

      <section className={`${CARD_SHELL} p-6 sm:p-8`}>
        <h2 className="text-lg font-semibold text-gray-900">Pending</h2>
        <p className="mt-1 text-sm text-gray-500">
          Oldest first. Enter the agreed charge when closing the ticket.
        </p>
        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-100 ring-1 ring-gray-900/5">
          <table className="min-w-full text-left text-sm text-gray-800">
            <thead className="bg-gray-50">
              <tr>
                <th className={TABLE_HEADER_TH}>Guest</th>
                <th className={TABLE_HEADER_TH}>Room</th>
                <th className={TABLE_HEADER_TH}>Category</th>
                <th className={TABLE_HEADER_TH}>Note</th>
                <th className={TABLE_HEADER_TH}>Time</th>
                <th className={TABLE_HEADER_TH}>Resolve</th>
              </tr>
            </thead>
            <tbody>
              {loadError ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-sm text-gray-500"
                  >
                    Unable to load pending queue.
                  </td>
                </tr>
              ) : pending.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-sm text-gray-500"
                  >
                    No pending requests.
                  </td>
                </tr>
              ) : (
                pending.map((row) => (
                  <tr
                    key={row.id}
                    className={`${TABLE_BODY_ROW} last:border-b-0`}
                  >
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {row.guestDisplayName}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {row.roomDisplayLabel}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {categoryLabel(row.category)}
                    </td>
                    <td className="max-w-xs px-4 py-3 text-gray-600">
                      {row.note}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                      {formatRequestTime(row.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <form
                        action={resolveServiceRequestFromForm}
                        className="flex flex-wrap items-center gap-2"
                      >
                        <input type="hidden" name="request_id" value={row.id} />
                        <label className="sr-only" htmlFor={`amt-${row.id}`}>
                          Charge amount
                        </label>
                        <input
                          id={`amt-${row.id}`}
                          name="charge_amount"
                          type="number"
                          step="0.01"
                          min="0"
                          required
                          placeholder="0.00"
                          className={`${INPUT_FIELD} w-28 px-2 py-1.5 tabular-nums`}
                        />
                        <button type="submit" className={ACTION_RESOLVE}>
                          Resolve
                        </button>
                      </form>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`${CARD_SHELL} p-6 sm:p-8`}>
        <h2 className="text-lg font-semibold text-gray-900">Resolved logs</h2>
        <p className="mt-1 text-sm text-gray-500">
          Charges feed into checkout subtotal + tax.
        </p>
        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-100 ring-1 ring-gray-900/5">
          <table className="min-w-full text-left text-sm text-gray-800">
            <thead className="bg-gray-50">
              <tr>
                <th className={TABLE_HEADER_TH}>Guest</th>
                <th className={TABLE_HEADER_TH}>Room</th>
                <th className={TABLE_HEADER_TH}>Category</th>
                <th className={TABLE_HEADER_TH}>Note</th>
                <th className={TABLE_HEADER_TH}>Charge</th>
                <th className={TABLE_HEADER_TH}>Resolved</th>
              </tr>
            </thead>
            <tbody>
              {loadError ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-sm text-gray-500"
                  >
                    Unable to load resolved log.
                  </td>
                </tr>
              ) : resolved.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-sm text-gray-500"
                  >
                    No resolved requests yet.
                  </td>
                </tr>
              ) : (
                resolved.map((row) => (
                  <tr
                    key={row.id}
                    className={`${TABLE_BODY_ROW} last:border-b-0`}
                  >
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {row.guestDisplayName}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {row.roomDisplayLabel}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {categoryLabel(row.category)}
                    </td>
                    <td className="max-w-xs px-4 py-3 text-gray-600">
                      {row.note}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-gray-900">
                      {row.charge_amount != null
                        ? formatMoney(Number(row.charge_amount), currency)
                        : "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                      {row.resolved_at
                        ? formatRequestTime(row.resolved_at)
                        : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
