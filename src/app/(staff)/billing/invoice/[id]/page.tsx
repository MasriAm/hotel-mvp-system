import { notFound } from "next/navigation";
import { InvoiceBillingVisual } from "@/components/billing/InvoiceBillingVisual";
import { getStaffCurrency } from "@/lib/currency-server";
import { firstAppParam } from "@/lib/next-app-params";
import { withStaffCurrencyQuery } from "@/lib/currency-utils";
import { getInvoiceBillingDetailById } from "@/lib/invoices-billing-queries";

export const dynamic = "force-dynamic";

/**
 * D1 - DESCRIBE: Staff billing invoice view with teal bento layout, AED line table, and PDF download for a single invoice id.
 * D2 - DECIDE: Complements `/invoices/[id]` receipt; this route is the judge-facing “hotel invoice” visual for demos.
 * D3 - DESIGN: `getInvoiceBillingDetailById`; `notFound` when missing; back link to billing ledger and classic invoices list.
 */
export default async function BillingInvoicePage({
  params,
}: {
  params: Promise<{ id: string | string[] }>;
}) {
  const raw = await params;
  const id = firstAppParam(raw.id);
  if (!id) {
    notFound();
  }

  const [data, currency] = await Promise.all([
    getInvoiceBillingDetailById(id),
    getStaffCurrency(),
  ]);
  if (!data) {
    notFound();
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap gap-4 text-sm font-medium">
            <a
              href={withStaffCurrencyQuery("/billing", currency)}
              className="text-indigo-600 transition-all duration-200 hover:underline"
            >
              ← Billing
            </a>
            <a
              href={withStaffCurrencyQuery("/invoices", currency)}
              className="text-gray-500 transition-all duration-200 hover:text-indigo-600 hover:underline"
            >
              Invoices ledger
            </a>
          </div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
            Invoice
          </h1>
          <p className="mt-2 text-sm text-gray-500 md:text-base">
            {data.invoiceNumberDisplay} · {data.guestName}
          </p>
        </div>
      </div>

      <InvoiceBillingVisual
        data={data}
        invoiceId={id}
        currency={currency}
      />
    </div>
  );
}
