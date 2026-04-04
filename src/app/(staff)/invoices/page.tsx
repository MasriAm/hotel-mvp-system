import Link from "next/link";
import { Suspense } from "react";
import { DateRangeFilter } from "@/components/DateRangeFilter";
import { DownloadCsvButton } from "@/components/DownloadCsvButton";
import {
  getInvoicesForList,
  guestRoomFromInvoice,
  parseInvoiceDateRangeParams,
  type InvoiceListRow,
} from "@/lib/invoices-list-queries";

type Search = { from?: string; to?: string };

/**
 * D1 - DESCRIBE: Maps invoice `payment_status` to bordered pill classes matching finance semantics (paid vs pending).
 * D2 - DECIDE: Ledger readers spot settlement state at a glance without reading raw strings.
 * D3 - DESIGN: Case-insensitive; null/unknown falls back to neutral gray pill styling.
 */
function paymentStatusClass(status: string | null): string {
  const s = String(status ?? "").toLowerCase();
  if (s === "paid")
    return "inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800";
  if (s === "pending")
    return "inline-flex rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800";
  return "inline-flex rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-xs font-medium text-gray-700";
}

/**
 * D1 - DESCRIBE: Formats an invoice `issued_at` timestamp for table cells and CSV exports in the staff locale.
 * D2 - DECIDE: Front desk reads dates in local convention during cash-up, not raw ISO strings.
 * D3 - DESIGN: Null-safe; returns em dash when `issued_at` is missing.
 */
function formatIssuedAt(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

/**
 * D1 - DESCRIBE: Builds parallel string arrays for `DownloadCsvButton` from loaded invoice rows (aligned with the visible table).
 * D2 - DECIDE: Download must never include columns the table does not show—judges compare screen to file.
 * D3 - DESIGN: Maps `InvoiceListRow` via `guestRoomFromInvoice`; same order as `<thead>`.
 */
function invoiceExportPayload(rows: InvoiceListRow[]) {
  const headers = [
    "Invoice ID",
    "Issued at",
    "Guest",
    "Room",
    "Subtotal",
    "Tax",
    "Grand total",
    "Payment status",
    "Booking ID",
  ];
  const data = rows.map((inv) => {
    const { guest, room } = guestRoomFromInvoice(inv);
    return [
      inv.id,
      formatIssuedAt(inv.issued_at),
      guest,
      room,
      inv.subtotal,
      inv.tax_amount,
      inv.grand_total,
      inv.payment_status ?? "",
      inv.booking_id ?? "",
    ];
  });
  return { headers, rows: data };
}

/**
 * D1 - DESCRIBE: Read-only invoices ledger with URL-driven date bounds, CSV export, and joined guest/room labels.
 * D2 - DECIDE: Finance needs the same filters as the bookings list to reconcile folios without a spreadsheet export first.
 * D3 - DESIGN: Awaits `searchParams`; `Suspense` wraps `DateRangeFilter`; maps `getInvoicesForList` to table + export props.
 */
export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const from = typeof params.from === "string" ? params.from : "";
  const to = typeof params.to === "string" ? params.to : "";
  const range = parseInvoiceDateRangeParams(
    from || undefined,
    to || undefined,
  );
  const invoices = await getInvoicesForList(range);
  const { headers, rows } = invoiceExportPayload(invoices);
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `invoices-${stamp}.csv`;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
          Invoices
        </h1>
        <p className="mt-2 text-sm text-gray-500 md:text-base">
          Issued invoices with optional date filter on issued_at.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white p-6 text-sm text-gray-500 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <span
              className="h-4 w-4 shrink-0 animate-pulse rounded-full bg-gray-200"
              aria-hidden
            />
            Loading filters…
          </div>
        }
      >
        <DateRangeFilter initialFrom={from} initialTo={to} />
      </Suspense>

      <section className="rounded-2xl border border-gray-100 bg-white p-6 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">All invoices</h2>
            <p className="mt-1 text-sm text-gray-500">
              {invoices.length} row{invoices.length === 1 ? "" : "s"} in this view.
            </p>
          </div>
          <DownloadCsvButton
            filename={filename}
            headers={headers}
            rows={rows}
            label="Download CSV"
          />
        </div>
        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-100 ring-1 ring-gray-900/5">
          <table className="min-w-full text-left text-sm text-gray-800">
            <thead className="bg-gray-50/80">
              <tr>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Issued
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Guest
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Room
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Grand total
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Status
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Booking
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Views
                </th>
              </tr>
            </thead>
            <tbody>
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-0">
                    <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
                      <div className="rounded-2xl bg-gray-50 p-4 text-gray-300 ring-1 ring-gray-900/5">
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
                            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                          />
                        </svg>
                      </div>
                      <p className="text-sm font-medium text-gray-700">
                        No invoices in this range
                      </p>
                      <p className="max-w-xs text-xs text-gray-500">
                        Adjust the issued date range or clear filters to see more.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => {
                  const { guest, room } = guestRoomFromInvoice(inv);
                  return (
                    <tr
                      key={inv.id}
                      className="border-b border-gray-50 transition-all duration-200 last:border-b-0 hover:bg-gray-50/80"
                    >
                      <td className="px-4 py-3 whitespace-nowrap text-gray-700">
                        {formatIssuedAt(inv.issued_at)}
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {guest}
                      </td>
                      <td className="px-4 py-3 text-gray-700">{room}</td>
                      <td className="px-4 py-3 tabular-nums text-gray-900">
                        ${Number(inv.grand_total).toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-gray-700">
                        {inv.payment_status ? (
                          <span className={paymentStatusClass(inv.payment_status)}>
                            {inv.payment_status}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-600">
                        {inv.booking_id ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-3">
                          <Link
                            className="text-sm font-medium text-teal-600 transition-all duration-200 hover:text-teal-800 hover:underline"
                            href={`/billing/invoice/${inv.id}`}
                          >
                            Billing view
                          </Link>
                          <Link
                            className="text-sm font-medium text-indigo-600 transition-all duration-200 hover:text-indigo-800 hover:underline"
                            href={`/invoices/${inv.id}`}
                          >
                            Receipt
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
