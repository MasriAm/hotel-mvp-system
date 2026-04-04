"use client";

import { rowsToCsvString, triggerCsvDownload } from "@/lib/csv-export";

/**
 * D1 - DESCRIBE: Renders a slate-styled button that serializes the provided rows to CSV and triggers a browser download.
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
      className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2"
    >
      {label}
    </button>
  );
}
