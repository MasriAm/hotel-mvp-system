import { Suspense } from "react";
import { DateRangeFilter } from "@/components/DateRangeFilter";
import { ExportBillingCsvButton } from "@/components/billing/ExportBillingCsvButton";
import { MetricTile } from "@/components/staff/MetricTile";
import {
  formatMoney,
  withStaffCurrencyQuery,
  type StaffCurrency,
} from "@/lib/currency-utils";
import { getStaffCurrency } from "@/lib/currency-server";
import {
  invoiceGuestCellLabel,
  paymentStatusPillClass,
} from "@/lib/invoice-payment-status-styles";
import {
  getInvoicesForList,
  guestRoomFromInvoice,
  parseInvoiceDateRangeParams,
  type InvoiceListRow,
} from "@/lib/invoices-list-queries";
import { firstAppParam } from "@/lib/next-app-params";
import {
  CARD_SHELL,
  TABLE_BODY_ROW,
  TABLE_HEADER_TH,
} from "@/lib/ui-classes";

export const dynamic = "force-dynamic";

type Search = { from?: string | string[]; to?: string | string[] };

function invoiceRangeAedTotals(rows: InvoiceListRow[]): {
  invoiced: number;
  paid: number;
  pending: number;
} {
  let invoiced = 0;
  let paid = 0;
  let pending = 0;
  for (const r of rows) {
    const gt = Number(r.grand_total);
    if (!Number.isFinite(gt)) continue;
    invoiced += gt;
    const s = (r.payment_status ?? "").toLowerCase().trim();
    if (s === "paid") paid += gt;
    else if (s === "pending") pending += gt;
  }
  return { invoiced, paid, pending };
}

/**
 * D1 - DESCRIBE: Billing hub with issued-invoice ledger, date filter, CSV export, and links to the visual billing invoice.
 * D2 - DECIDE: CSV uses `exportBillingDataCsvAction` (all pending/paid); table respects URL date bounds like the invoices page.
 * D3 - DESIGN: Bento card header with `ExportBillingCsvButton`; `Suspense` for filters; status pills + `guestLookup` on `BillingInvoiceTable`.
 */
export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const from = firstAppParam(params.from);
  const to = firstAppParam(params.to);
  const range = parseInvoiceDateRangeParams(
    from || undefined,
    to || undefined,
  );
  const [bundle, currency] = await Promise.all([
    getInvoicesForList(range),
    getStaffCurrency(),
  ]);
  const { invoices, guestLookup } = bundle;
  const aed = invoiceRangeAedTotals(invoices);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">
          Finance
        </p>
        <h1 className="mt-1">Billing</h1>
        <p className="mt-2 text-sm text-gray-500 md:text-base">
          Visual invoices, folio exports, and payment-aware CSV for finance.
        </p>
        <p className="mt-3 text-sm">
          <a
            href={withStaffCurrencyQuery("/invoices", currency)}
            className="font-medium text-indigo-600 transition-all duration-200 hover:underline"
          >
            Open invoices ledger →
          </a>
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricTile
          label="Invoices in view"
          value={invoices.length}
          hint="Rows matching the issued date range"
          tone="slate"
        />
        <MetricTile
          label="Total invoiced (range)"
          value={formatMoney(aed.invoiced, currency)}
          tone="indigo"
        />
        <MetricTile
          label="Paid (range)"
          value={formatMoney(aed.paid, currency)}
          tone="emerald"
        />
        <MetricTile
          label="Pending (range)"
          value={formatMoney(aed.pending, currency)}
          tone="amber"
        />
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

      <section
        className={`${CARD_SHELL} border-cyan-100 bg-gradient-to-br from-cyan-50/25 to-white p-6 sm:p-8`}
      >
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
          <BillingInvoiceTable
            rows={invoices}
            guestLookup={guestLookup}
            currency={currency}
          />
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
function BillingInvoiceTable({
  rows,
  guestLookup,
  currency,
}: {
  rows: InvoiceListRow[];
  guestLookup: Map<string, string>;
  currency: StaffCurrency;
}) {
  return (
    <table className="min-w-full text-left text-sm text-gray-800">
      <thead className="bg-gray-50">
        <tr>
          <th className={TABLE_HEADER_TH}>Issued</th>
          <th className={TABLE_HEADER_TH}>Guest</th>
          <th className={TABLE_HEADER_TH}>Room</th>
          <th className={TABLE_HEADER_TH}>Grand total</th>
          <th className={TABLE_HEADER_TH}>Status</th>
          <th className={TABLE_HEADER_TH}>Actions</th>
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
            const { guest, room } = guestRoomFromInvoice(inv, guestLookup);
            return (
              <tr
                key={inv.id}
                className={`${TABLE_BODY_ROW} last:border-b-0`}
              >
                <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                  {inv.issued_at
                    ? new Date(inv.issued_at).toLocaleString()
                    : "—"}
                </td>
                <td className="px-4 py-3 font-medium text-gray-900">
                  {invoiceGuestCellLabel(guest)}
                </td>
                <td className="px-4 py-3 text-gray-700">{room}</td>
                <td className="px-4 py-3 font-medium tabular-nums text-indigo-900">
                  {formatMoney(Number(inv.grand_total), currency)}
                </td>
                <td className="px-4 py-3 text-gray-700">
                  <span className={paymentStatusPillClass(inv.payment_status)}>
                    {inv.payment_status?.trim() || "—"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-3">
                    <a
                      className="text-sm font-medium text-cyan-700 transition-all duration-200 hover:text-cyan-900 hover:underline"
                      href={withStaffCurrencyQuery(
                        `/billing/invoice/${inv.id}`,
                        currency,
                      )}
                    >
                      View invoice
                    </a>
                    <a
                      className="text-sm font-medium text-gray-700 transition-all duration-200 hover:text-cyan-800 hover:underline"
                      href={withStaffCurrencyQuery(`/invoices/${inv.id}`, currency)}
                    >
                      Receipt
                    </a>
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
