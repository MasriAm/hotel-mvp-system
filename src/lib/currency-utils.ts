/**
 * D1 - DESCRIBE: Pure helpers for displaying stored **local (AED)** amounts in either AED or USD using the fixed 1 USD = 3.75 AED rate.
 * D2 - DECIDE: Database values stay in local currency; USD is always derived so reporting stays single-source-of-truth.
 * D3 - DESIGN: `Intl.NumberFormat` for commas/decimals; `formatDualGrandTotal` pairs AED + USD for folios and PDFs.
 */

export type StaffCurrency = "local" | "usd";

/** Property exchange rate: 1 USD = 3.75 AED (local). */
export const LOCAL_PER_USD = 3.75;

const usdFmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const aedFmt = new Intl.NumberFormat("en-AE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * D1 - DESCRIBE: Converts a local-currency amount to USD using the fixed rate.
 * D2 - DECIDE: Division by `LOCAL_PER_USD` matches “1 USD = 3.75 Local”.
 * D3 - DESIGN: Returns a finite number; non-finite inputs yield 0.
 */
export function localToUsd(amountLocal: number): number {
  if (!Number.isFinite(amountLocal)) return 0;
  return amountLocal / LOCAL_PER_USD;
}

/**
 * D1 - DESCRIBE: Formats a **local-stored** numeric amount for the active staff display currency.
 * D2 - DECIDE: USD view divides by 3.75; local view keeps the raw amount with an AED suffix.
 * D3 - DESIGN: Uses `Intl` for professional grouping; USD uses currency style with `$`.
 */
export function formatMoney(
  amountLocal: number,
  targetCurrency: StaffCurrency,
): string {
  if (!Number.isFinite(amountLocal)) {
    return targetCurrency === "usd" ? usdFmt.format(0) : `${aedFmt.format(0)} AED`;
  }
  if (targetCurrency === "usd") {
    return usdFmt.format(localToUsd(amountLocal));
  }
  return `${aedFmt.format(amountLocal)} AED`;
}

/**
 * D1 - DESCRIBE: Single-line dual display for grand totals: `3,750.00 AED ($1,000.00 USD)`.
 * D2 - DECIDE: Always shows both legs so finance and international guests see parity regardless of toggle.
 * D3 - DESIGN: AED first (property currency), USD in parentheses.
 */
export function formatDualGrandTotal(amountLocal: number): string {
  const aed = `${aedFmt.format(Number.isFinite(amountLocal) ? amountLocal : 0)} AED`;
  const usd = usdFmt.format(localToUsd(amountLocal));
  return `${aed} (${usd})`;
}

/**
 * D1 - DESCRIBE: Sets `?curr=usd` or `?curr=local` on internal staff paths so the URL and middleware `hms_currency` stay aligned.
 * D2 - DECIDE: Omitting `curr` on Local left the old `usd` cookie in place—explicit `curr=local` fixes the toggle and SSR.
 * D3 - DESIGN: Merges with existing `?` on `path` using `URLSearchParams`.
 */
export function withStaffCurrencyQuery(
  path: string,
  currency: StaffCurrency,
): string {
  const q = path.indexOf("?");
  const pathname = q >= 0 ? path.slice(0, q) : path;
  const params = new URLSearchParams(q >= 0 ? path.slice(q + 1) : "");
  params.set("curr", currency === "usd" ? "usd" : "local");
  const tail = params.toString();
  return tail ? `${pathname}?${tail}` : pathname;
}
