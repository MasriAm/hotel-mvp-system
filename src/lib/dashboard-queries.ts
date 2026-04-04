import { getSupabaseServer } from "./supabase-server";

export type DashboardMetrics = {
  rooms: {
    available: number;
    occupied: number;
    maintenance: number;
    cleaning: number;
    total: number;
  };
  occupancyPct: number;
  todayCheckIns: number;
  todayCheckOuts: number;
  revenueToday: {
    invoiced: number;
    paid: number;
    pending: number;
  };
};

/**
 * D1 - DESCRIBE: Formats a `Date` as `YYYY-MM-DD` in local time for comparing to Postgres `date` columns.
 * D2 - DECIDE: "Today" for check-ins must match what staff see on the wall clock, not only UTC midnight.
 * D3 - DESIGN: Pure function; no I/O.
 */
function formatLocalDateYMD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * D1 - DESCRIBE: Returns start/end ISO timestamps for the local calendar day (for filtering `issued_at` timestamptz).
 * D2 - DECIDE: Invoice totals for "today" must align with the hotel's business day, not split across UTC.
 * D3 - DESIGN: Input: `Date` (typically `new Date()`); output: `{ startIso, endIso }` for `.gte` / `.lt` filters.
 */
function getLocalDayBounds(d: Date): { startIso: string; endIso: string } {
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  const end = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0);
  return { startIso: start.toISOString(), endIso: end.toISOString() };
}

/**
 * D1 - DESCRIBE: Loads room inventory counts by status, today’s arrivals/departures, and invoice revenue buckets for the current local day.
 * D2 - DECIDE: The dashboard is the single operational snapshot for the hackathon pitch; all figures come straight from Supabase.
 * D3 - DESIGN: Parallel `count` queries for rooms; date equality on `bookings` for today; `invoices` filtered by `issued_at` day bounds; sums rounded to cents.
 */
export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  const supabase = getSupabaseServer();
  const today = formatLocalDateYMD(new Date());
  const { startIso, endIso } = getLocalDayBounds(new Date());

  const [
    availableRes,
    occupiedRes,
    maintenanceRes,
    cleaningRes,
    checkInsRes,
    checkOutsRes,
    invoicesRes,
  ] = await Promise.all([
    supabase
      .from("rooms")
      .select("*", { count: "exact", head: true })
      .eq("status", "available"),
    supabase
      .from("rooms")
      .select("*", { count: "exact", head: true })
      .eq("status", "occupied"),
    supabase
      .from("rooms")
      .select("*", { count: "exact", head: true })
      .eq("status", "maintenance"),
    supabase
      .from("rooms")
      .select("*", { count: "exact", head: true })
      .eq("status", "cleaning"),
    supabase
      .from("bookings")
      .select("*", { count: "exact", head: true })
      .eq("check_in_date", today),
    supabase
      .from("bookings")
      .select("*", { count: "exact", head: true })
      .eq("check_out_date", today),
    supabase
      .from("invoices")
      .select("grand_total, payment_status")
      .gte("issued_at", startIso)
      .lt("issued_at", endIso),
  ]);

  if (availableRes.error)
    console.error("getDashboardMetrics: available count", availableRes.error);
  if (occupiedRes.error)
    console.error("getDashboardMetrics: occupied count", occupiedRes.error);
  if (maintenanceRes.error)
    console.error("getDashboardMetrics: maintenance count", maintenanceRes.error);
  if (cleaningRes.error)
    console.error("getDashboardMetrics: cleaning count", cleaningRes.error);
  if (checkInsRes.error)
    console.error("getDashboardMetrics: check-ins", checkInsRes.error);
  if (checkOutsRes.error)
    console.error("getDashboardMetrics: check-outs", checkOutsRes.error);
  if (invoicesRes.error)
    console.error("getDashboardMetrics: invoices", invoicesRes.error);

  const available = availableRes.count ?? 0;
  const occupied = occupiedRes.count ?? 0;
  const maintenance = maintenanceRes.count ?? 0;
  const cleaning = cleaningRes.count ?? 0;
  const total = available + occupied + maintenance + cleaning;

  const occupancyPct =
    total > 0 ? Math.round((occupied / total) * 1000) / 10 : 0;

  let invoiced = 0;
  let paid = 0;
  let pending = 0;
  for (const row of invoicesRes.data ?? []) {
    const gt = Number(row.grand_total);
    if (!Number.isFinite(gt)) continue;
    invoiced += gt;
    const ps = String(row.payment_status ?? "").toLowerCase();
    if (ps === "paid") paid += gt;
    else if (ps === "pending") pending += gt;
  }
  invoiced = Math.round(invoiced * 100) / 100;
  paid = Math.round(paid * 100) / 100;
  pending = Math.round(pending * 100) / 100;

  return {
    rooms: {
      available,
      occupied,
      maintenance,
      cleaning,
      total,
    },
    occupancyPct,
    todayCheckIns: checkInsRes.count ?? 0,
    todayCheckOuts: checkOutsRes.count ?? 0,
    revenueToday: {
      invoiced,
      paid,
      pending,
    },
  };
}
