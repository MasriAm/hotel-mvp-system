"use client";

import { useTransition } from "react";
import { generateInvoicePdfAction } from "@/lib/invoices-actions";
import { triggerPdfDownload } from "@/lib/csv-export";

/**
 * D1 - DESCRIBE: Primary CTA that requests a Puppeteer-generated PDF for the current invoice id and triggers download.
 * D2 - DECIDE: Keeps secrets server-side; client only receives base64 + filename after session-gated action.
 * D3 - DESIGN: Slate primary for contrast on teal header; `active:scale-[0.98]`; pending state disables double-submit.
 */
export function DownloadInvoicePdfButton({ invoiceId }: { invoiceId: string }) {
  const [pending, startTransition] = useTransition();

  function onClick() {
    startTransition(async () => {
      const r = await generateInvoicePdfAction(invoiceId);
      if (!r.ok) {
        window.alert(r.message);
        return;
      }
      triggerPdfDownload(r.filename, r.base64);
    });
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_30px_rgb(0,0,0,0.2)] transition-all duration-200 hover:bg-slate-800 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-teal-700 disabled:opacity-60"
    >
      {pending ? "Preparing PDF…" : "Download PDF"}
    </button>
  );
}
