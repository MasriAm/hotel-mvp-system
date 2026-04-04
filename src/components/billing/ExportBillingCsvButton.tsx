"use client";

import { useTransition } from "react";
import { exportBillingDataCsvAction } from "@/lib/invoices-actions";
import { triggerCsvDownload } from "@/lib/csv-export";

/**
 * D1 - DESCRIBE: Staff control that runs `exportBillingDataCsvAction` and downloads the UTF-8 CSV with billing columns.
 * D2 - DECIDE: Server aggregates all pending/paid invoices—no client-side row tampering before export.
 * D3 - DESIGN: Matches slate bento buttons; `active:scale-[0.98]`; loading state for slow queries.
 */
export function ExportBillingCsvButton() {
  const [pending, startTransition] = useTransition();

  function onClick() {
    startTransition(async () => {
      const r = await exportBillingDataCsvAction();
      if (!r.ok) {
        window.alert(r.message);
        return;
      }
      triggerCsvDownload(r.filename, r.csv);
    });
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all duration-200 hover:bg-slate-800 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2 disabled:opacity-60"
    >
      {pending ? "Exporting…" : "Export to CSV"}
    </button>
  );
}
