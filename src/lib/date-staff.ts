/**
 * D1 - DESCRIBE: Today’s calendar date in `YYYY-MM-DD` using the server’s local timezone.
 * D2 - DECIDE: Check-in eligibility and “today” dashboards align with front-desk wall clocks, not UTC midnight surprises.
 * D3 - DESIGN: Pure helper; safe for staff route loaders and server actions.
 */
export function staffTodayYmd(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
