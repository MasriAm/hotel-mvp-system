/**
 * D1 - DESCRIBE: Escapes a single CSV cell so commas, quotes, and newlines cannot break RFC-style comma-separated rows.
 * D2 - DECIDE: Finance exports must open cleanly in Excel during the demo without manual cleanup.
 * D3 - DESIGN: Wraps in double quotes when needed; doubles internal quotes per CSV rules.
 */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return "";
  const s = String(value);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * D1 - DESCRIBE: Builds a CSV string from header labels and row tuples aligned by column index.
 * D2 - DECIDE: Staff download matches what they see in the filtered table—no surprise columns.
 * D3 - DESIGN: Joins rows with CRLF for Windows-friendly downloads; UTF-8 with optional BOM added by caller.
 */
export function rowsToCsvString(headers: string[], rows: (string | number | boolean | null | undefined)[][]): string {
  const lines: string[] = [];
  lines.push(headers.map(escapeCsvCell).join(","));
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(","));
  }
  return lines.join("\r\n");
}

/**
 * D1 - DESCRIBE: Triggers a browser download of CSV text using a temporary Blob URL and anchor click.
 * D2 - DECIDE: No server round-trip for export—only the already-rendered filtered dataset leaves the browser.
 * D3 - DESIGN: Prepends UTF-8 BOM for Excel; revokes object URL after click; `filename` should end in `.csv`.
 */
export function triggerCsvDownload(filename: string, csvBody: string): void {
  const bom = "\uFEFF";
  const blob = new Blob([bom + csvBody], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * D1 - DESCRIBE: Triggers a browser download of a PDF from a base64-encoded buffer returned by server-side Puppeteer.
 * D2 - DECIDE: Mirrors `triggerCsvDownload` ergonomics so billing PDFs never require an extra API route.
 * D3 - DESIGN: Decodes base64 to `Uint8Array`; `application/pdf` MIME; revokes blob URL after click.
 */
export function triggerPdfDownload(filename: string, base64: string): void {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
