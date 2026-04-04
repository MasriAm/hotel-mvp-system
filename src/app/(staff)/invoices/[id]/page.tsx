import { notFound } from "next/navigation";
import { InvoiceReceipt } from "@/components/invoices/InvoiceReceipt";
import { getStaffCurrency } from "@/lib/currency-server";
import { firstAppParam } from "@/lib/next-app-params";
import { withStaffCurrencyQuery } from "@/lib/currency-utils";
import { getInvoiceReceiptById } from "@/lib/invoices-receipt-queries";

export const dynamic = "force-dynamic";

/**
 * D1 - DESCRIBE: Staff-facing invoice receipt view with line-item breakdown (room + resolved services + tax).
 * D2 - DECIDE: Finance validates checkout totals against this screen during the demo storyline.
 * D3 - DESIGN: Loads `getInvoiceReceiptById`; `notFound` when missing; link back to ledger.
 */
export default async function InvoiceReceiptPage({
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
    getInvoiceReceiptById(id),
    getStaffCurrency(),
  ]);
  if (!data) {
    notFound();
  }

  return (
    <div className="space-y-8">
      <div>
        <a
          href={withStaffCurrencyQuery("/invoices", currency)}
          className="text-sm font-medium text-indigo-600 transition-all duration-200 hover:underline"
        >
          ← Invoices
        </a>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
          Invoice receipt
        </h1>
        <p className="mt-2 text-sm text-gray-500 md:text-base">
          Line items include the room folio plus resolved guest services.
        </p>
      </div>
      <InvoiceReceipt data={data} currency={currency} />
    </div>
  );
}
