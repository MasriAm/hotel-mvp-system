/**
 * D1 - DESCRIBE: Maps normalized `payment_status` values to premium pill Tailwind classes for Invoices and Billing tables.
 * D2 - DECIDE: Paid, pending, and terminal failure states must be scannable without reading raw enum strings from Supabase.
 * D3 - DESIGN: Case-insensitive; `rounded-full px-3 py-1` + `inline-flex w-fit items-center justify-center`; emerald / amber / rose / slate tiers.
 */
export function paymentStatusPillClass(
  status: string | null | undefined,
): string {
  const base =
    "inline-flex w-fit items-center justify-center rounded-full border px-3 py-1 text-xs font-medium";
  const s = String(status ?? "").toLowerCase().trim();
  if (s === "paid") {
    return `${base} border-emerald-200 bg-emerald-50 text-emerald-700`;
  }
  if (s === "pending") {
    return `${base} border-amber-200 bg-amber-50 text-amber-700`;
  }
  if (s === "cancelled" || s === "failed") {
    return `${base} border-rose-200 bg-rose-50 text-rose-700`;
  }
  return `${base} border-slate-200 bg-slate-50 text-slate-700`;
}

/**
 * D1 - DESCRIBE: Normalizes guest cell text when `guestLookup` and embed still yield a placeholder dash.
 * D2 - DECIDE: Blank or em-dash cells read as data bugs; “Unknown guest” keeps the row scannable without implying a failed join silently.
 * D3 - DESIGN: Trims whitespace; treats `—` as missing; leaves real names untouched.
 */
export function invoiceGuestCellLabel(guest: string): string {
  const t = guest.trim();
  if (t === "" || t === "—") {
    return "Unknown guest";
  }
  return guest;
}
