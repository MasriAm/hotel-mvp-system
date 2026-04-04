"use client";

import { rowsToCsvString, triggerCsvDownload } from "@/lib/csv-export";
import { BTN_PRIMARY_CYAN } from "@/lib/ui-classes";

/**
 * D1 - DESCRIBE: Renders a primary cyan button that serializes the provided rows to CSV and triggers a browser download.
 * D2 - DECIDE: Exports reflect the current table filter only—no surprise extra rows from a second server query.
 * D3 - DESIGN: Props are serializable primitives; `filename` must end in `.csv`; uses shared `rowsToCsvString` + `triggerCsvDownload`.
 */
export function DownloadCsvButton({
  filename,
  headers,
  rows,
  label = "Download CSV",
}: {
  filename: string;
  headers: string[];
  rows: (string | number | boolean | null | undefined)[][];
  label?: string;
}) {
  function onClick() {
    const csv = rowsToCsvString(headers, rows);
    triggerCsvDownload(filename, csv);
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={BTN_PRIMARY_CYAN}
    >
      {label}
    </button>
  );
}
