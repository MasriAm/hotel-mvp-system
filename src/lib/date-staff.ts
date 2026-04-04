/**
 * D1 - DESCRIBE: Today’s calendar date in `YYYY-MM-DD` using the server’s local timezone.
 * D2 - DECIDE: Check-in eligibility and “today” dashboards align with front-desk wall clocks, not UTC midnight surprises.
 * D3 - DESIGN: Pure helper; safe for staff route loaders and server actions.
 */
export function staffTodayYmd(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * D1 - DESCRIBE: Whole calendar days between two `YYYY-MM-DD` strings (start exclusive of end-night model: Jan1→Jan5 = 4 days).
 * D2 - DECIDE: Same day => 0; used for early-checkout remaining nights and stay length.
 * D3 - DESIGN: Local noon anchors avoid DST edge cases in single-region deployments.
 */
export function daysBetween(aYmd: string, bYmd: string): number {
  try {
    const a = new Date(`${aYmd}T12:00:00`);
    const b = new Date(`${bYmd}T12:00:00`);
    const d = Math.round((b.getTime() - a.getTime()) / 86400000);
    return Math.max(0, d);
  } catch {
    return 0;
  }
}

/**
 * D1 - DESCRIBE: Booked stay length in nights (check-out date is departure morning, not a slept night).
 * D2 - DECIDE: Minimum 1 night when dates collapse; matches invoice `nightsBetween` behavior.
 * D3 - DESIGN: Delegates to `daysBetween`.
 */
export function stayNightsBooked(checkInYmd: string, checkOutYmd: string): number {
  const d = daysBetween(checkInYmd, checkOutYmd);
  return d > 0 ? d : 1;
}
