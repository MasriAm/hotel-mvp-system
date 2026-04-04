import Link from "next/link";
import { Suspense } from "react";
import { DateRangeFilter } from "@/components/DateRangeFilter";
import { ExportBillingCsvButton } from "@/components/billing/ExportBillingCsvButton";
import {
  getInvoicesForList,
  guestRoomFromInvoice,
  parseInvoiceDateRangeParams,
  type InvoiceListRow,
} from "@/lib/invoices-list-queries";

type Search = { from?: string; to?: string };

/**
 * D1 - DESCRIBE: Billing hub with issued-invoice ledger, date filter, CSV export, and links to the visual billing invoice.
 * D2 - DECIDE: CSV uses `exportBillingDataCsvAction` (all pending/paid); table respects URL date bounds like the invoices page.
 * D3 - DESIGN: Bento card header with `ExportBillingCsvButton`; `Suspense` for filters; links to `/billing/invoice/[id]`.
 */
export default async function BillingPage({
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

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
          Billing
        </h1>
        <p className="mt-2 text-sm text-gray-500 md:text-base">
          Visual invoices, folio exports, and payment-aware CSV for finance.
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
            <h2 className="text-lg font-semibold text-gray-900">
              Invoice register
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {invoices.length} row{invoices.length === 1 ? "" : "s"} in this
              date view. Export includes all pending and paid invoices
              system-wide.
            </p>
          </div>
          <ExportBillingCsvButton />
        </div>
        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-100 ring-1 ring-gray-900/5">
          <BillingInvoiceTable rows={invoices} />
        </div>
      </section>
    </div>
  );
}

/**
 * D1 - DESCRIBE: Maps invoice rows to a compact table with links to the billing invoice view and legacy receipt.
 * D2 - DECIDE: Reuses `guestRoomFromInvoice` for guest/room labels to match the invoices ledger.
 * D3 - DESIGN: Uppercase headers; tabular totals; dual “Billing” / “Receipt” actions.
 */
function BillingInvoiceTable({ rows }: { rows: InvoiceListRow[] }) {
  return (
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
            Actions
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={6} className="p-0">
              <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
                <p className="text-sm font-medium text-gray-700">
                  No invoices in this range
                </p>
                <p className="max-w-xs text-xs text-gray-500">
                  Adjust the issued date range or clear filters.
                </p>
              </div>
            </td>
          </tr>
        ) : (
          rows.map((inv) => {
            const { guest, room } = guestRoomFromInvoice(inv);
            return (
              <tr
                key={inv.id}
                className="border-b border-gray-50 transition-all duration-200 last:border-b-0 hover:bg-gray-50/80"
              >
                <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                  {inv.issued_at
                    ? new Date(inv.issued_at).toLocaleString()
                    : "—"}
                </td>
                <td className="px-4 py-3 font-medium text-gray-900">{guest}</td>
                <td className="px-4 py-3 text-gray-700">{room}</td>
                <td className="px-4 py-3 tabular-nums text-gray-900">
                  AED {Number(inv.grand_total).toFixed(2)}
                </td>
                <td className="px-4 py-3 text-gray-700">
                  {inv.payment_status ?? "—"}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-3">
                    <Link
                      className="text-sm font-medium text-teal-600 transition-all duration-200 hover:text-teal-800 hover:underline"
                      href={`/billing/invoice/${inv.id}`}
                    >
                      View invoice
                    </Link>
                    <Link
                      className="text-sm font-medium text-indigo-600 transition-all duration-200 hover:underline"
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
  );
}
