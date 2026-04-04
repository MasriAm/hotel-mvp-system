"use client";

import { useTransition } from "react";
import { exportBillingDataCsvAction } from "@/lib/invoices-actions";
import { triggerCsvDownload } from "@/lib/csv-export";
import { BTN_PRIMARY_CYAN } from "@/lib/ui-classes";

/**
 * D1 - DESCRIBE: Staff control that runs `exportBillingDataCsvAction` and downloads the UTF-8 CSV with billing columns.
 * D2 - DECIDE: Server aggregates all pending/paid invoices—no client-side row tampering before export.
 * D3 - DESIGN: `BTN_PRIMARY_CYAN`; `active:scale-[0.98]`; loading state for slow queries.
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
      className={`${BTN_PRIMARY_CYAN} disabled:opacity-60`}
    >
      {pending ? "Exporting…" : "Export to CSV"}
    </button>
  );
}
