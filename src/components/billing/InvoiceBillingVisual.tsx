import {
  formatDualGrandTotal,
  formatMoney,
  type StaffCurrency,
} from "@/lib/currency-utils";
import type { InvoiceBillingDetail } from "@/lib/invoices-billing-queries";
import { DownloadInvoicePdfButton } from "./DownloadInvoicePdfButton";

/**
 * D1 - DESCRIBE: Pixel-aligned billing invoice layout (teal accent, bento cards, line table, summary) for `/billing/invoice/[id]`.
 * D2 - DECIDE: Same underlying `InvoiceBillingDetail` as PDF HTML so print and screen never disagree on amounts.
 * D3 - DESIGN: `rounded-2xl`/`rounded-3xl`, subtle rings, gradient header band; AED formatting; optional PDF CTA in header row.
 */
export function InvoiceBillingVisual({
  data,
  invoiceId,
  currency,
}: {
  data: InvoiceBillingDetail;
  invoiceId: string;
  currency: StaffCurrency;
}) {
  const issued =
    data.issuedAt != null
      ? new Date(data.issuedAt).toLocaleString()
      : "—";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-600 via-teal-700 to-teal-800 p-6 text-white shadow-[0_20px_60px_rgba(13,148,136,0.35)] ring-1 ring-white/10 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-lg font-extrabold text-teal-700 shadow-lg ring-1 ring-black/5">
              GO
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-teal-100/90">
                Billing
              </p>
              <h2 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">
                {data.hotelName}
              </h2>
              <p className="mt-1 text-xs text-teal-100/90">
                {data.hotelWebsite} · {data.hotelPhone}
              </p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-3 sm:flex-row sm:items-center">
            <span className="rounded-full bg-white/95 px-4 py-1.5 text-sm font-bold text-teal-700 shadow-md ring-1 ring-black/5">
              {data.invoiceNumberDisplay}
            </span>
            <DownloadInvoicePdfButton invoiceId={invoiceId} />
          </div>
        </div>
        <p className="mt-5 max-w-xl text-xs leading-relaxed text-teal-100/85">
          {data.hotelAddressLine1}
          <br />
          {data.hotelAddressLine2}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          <p className="text-[10px] font-bold uppercase tracking-wider text-teal-600">
            Bill from
          </p>
          <p className="mt-2 text-sm font-semibold text-gray-900">{data.hotelName}</p>
          <p className="mt-2 text-xs leading-relaxed text-gray-500">
            {data.hotelAddressLine1}
            <br />
            {data.hotelAddressLine2}
            <br />
            {data.hotelEmail}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-white p-5 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          <p className="text-[10px] font-bold uppercase tracking-wider text-teal-600">
            Bill to
          </p>
          <p className="mt-2 text-sm font-semibold text-gray-900">{data.guestName}</p>
          <p className="mt-2 text-xs leading-relaxed text-gray-500">
            {data.guestEmail}
            <br />
            {data.guestPhone}
            {data.guestIdDocument ? (
              <>
                <br />
                ID: {data.guestIdDocument}
              </>
            ) : null}
            <br />
            {data.guestCityCountry}
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-100 bg-gray-50/80 px-4 py-3 text-xs text-gray-600 ring-1 ring-gray-900/5">
          <span className="font-semibold text-gray-900">Issued: </span>
          {issued}
        </div>
        <div className="rounded-xl border border-gray-100 bg-gray-50/80 px-4 py-3 text-xs text-gray-600 ring-1 ring-gray-900/5">
          <span className="font-semibold text-gray-900">Stay: </span>
          {data.checkInFormatted} → {data.checkOutFormatted} · Room {data.roomNumber}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-teal-100 bg-teal-50/80">
                <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-teal-700">
                  #
                </th>
                <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-teal-700">
                  Description
                </th>
                <th className="px-4 py-3 text-right text-[10px] font-bold uppercase tracking-wider text-teal-700">
                  Qty
                </th>
                <th className="px-4 py-3 text-right text-[10px] font-bold uppercase tracking-wider text-teal-700">
                  Unit price
                </th>
                <th className="px-4 py-3 text-right text-[10px] font-bold uppercase tracking-wider text-teal-700">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {data.lineItems.map((line) => (
                <tr
                  key={line.rowNum}
                  className="border-b border-gray-50 last:border-b-0"
                >
                  <td className="px-4 py-3 tabular-nums text-gray-600">{line.rowNum}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{line.description}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-gray-700">
                    {line.qty}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-gray-700">
                    {formatMoney(line.unitPrice, currency)}
                  </td>
                  <td className="px-4 py-3 text-right text-base font-semibold tabular-nums text-gray-900">
                    {formatMoney(line.total, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-end">
        <div className="w-full max-w-sm rounded-2xl bg-gradient-to-br from-teal-600 to-teal-800 p-6 text-white shadow-[0_16px_40px_rgba(13,148,136,0.3)] ring-1 ring-white/10">
          <div className="flex justify-between text-sm">
            <span className="text-teal-100/90">Subtotal</span>
            <span className="font-semibold tabular-nums">
              {formatMoney(data.subtotal, currency)}
            </span>
          </div>
          <div className="mt-2 flex justify-between text-sm">
            <span className="text-teal-100/90">Tax ({data.taxPercent}%)</span>
            <span className="tabular-nums">
              {formatMoney(data.taxAmount, currency)}
            </span>
          </div>
          <div className="mt-4 border-t border-white/20 pt-4">
            <div className="flex flex-col items-end gap-1 text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-teal-100">
                Grand total
              </span>
              <span className="max-w-full text-base font-extrabold leading-snug tracking-tight">
                {formatDualGrandTotal(data.grandTotal)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-gray-100 bg-white p-5 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
        <p className="text-[10px] font-bold uppercase tracking-wider text-teal-600">
          Notes
        </p>
        <p className="mt-2 text-sm leading-relaxed text-gray-600">{data.notes}</p>
        {data.paymentStatus ? (
          <p className="mt-3 text-xs text-gray-400">
            Payment status: {data.paymentStatus}
          </p>
        ) : null}
      </div>

      <p className="text-center text-[10px] text-gray-400">
        {data.hotelName} · {data.hotelWebsite} · {data.hotelPhone}
      </p>
    </div>
  );
}
