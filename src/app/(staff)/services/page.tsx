import {
  fetchPendingServiceRequests,
  fetchResolvedServiceRequests,
  resolveServiceRequestFromForm,
} from "@/lib/services-actions";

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

      <section className="rounded-2xl border border-gray-100 bg-white p-6 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200 sm:p-8">
        <h2 className="text-lg font-semibold text-gray-900">Pending</h2>
        <p className="mt-1 text-sm text-gray-500">
          Oldest first. Enter the agreed charge when closing the ticket.
        </p>
        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-100 ring-1 ring-gray-900/5">
          <table className="min-w-full text-left text-sm text-gray-800">
            <thead className="bg-gray-50/80">
              <tr>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Guest
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Room
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Category
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Note
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Time
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Resolve
                </th>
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
                    className="border-b border-gray-50 transition-all duration-200 last:border-b-0 hover:bg-gray-50/80"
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
                        className="flex flex-wrap items-end gap-2"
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
                          className="w-28 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm tabular-nums shadow-sm ring-1 ring-gray-900/5"
                        />
                        <button
                          type="submit"
                          className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all duration-200 hover:bg-slate-800 active:scale-[0.98]"
                        >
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

      <section className="rounded-2xl border border-gray-100 bg-white p-6 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200 sm:p-8">
        <h2 className="text-lg font-semibold text-gray-900">Resolved logs</h2>
        <p className="mt-1 text-sm text-gray-500">
          Charges feed into checkout subtotal + tax.
        </p>
        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-100 ring-1 ring-gray-900/5">
          <table className="min-w-full text-left text-sm text-gray-800">
            <thead className="bg-gray-50/80">
              <tr>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Guest
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Room
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Category
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Note
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Charge
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Resolved
                </th>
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
                    className="border-b border-gray-50 transition-all duration-200 last:border-b-0 hover:bg-gray-50/80"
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
                        ? `$${Number(row.charge_amount).toFixed(2)}`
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
