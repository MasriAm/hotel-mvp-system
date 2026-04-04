import { getSupabaseServer } from "./supabase-server";

export type DashboardTimeframe = "daily" | "weekly" | "monthly" | "all";

/**
 * D1 - DESCRIBE: Normalizes `?tf=` from the dashboard URL into a supported timeframe token.
 * D2 - DECIDE: Invalid or missing values default to `daily` so the page never errors on bad query strings.
 * D3 - DESIGN: Pure function; safe for server components.
 */
export function parseDashboardTimeframe(
  tf: string | undefined,
): DashboardTimeframe {
  if (tf === "weekly" || tf === "monthly" || tf === "all") return tf;
  return "daily";
}

export type RevenueByRoomTypeRow = { roomType: string; revenue: number };

export type OccupancyTrendPoint = { label: string; occupancyPct: number };

export type DashboardBundle = {
  timeframe: DashboardTimeframe;
  rooms: {
    available: number;
    occupied: number;
    maintenance: number;
    cleaning: number;
    total: number;
  };
  /** Bookings with check-in date falling inside the selected timeframe (local dates). */
  reservationsInPeriod: number;
  revenuePeriod: {
    invoiced: number;
    paid: number;
    pending: number;
  };
  /** Expected arrivals today vs guests actually checked in today (same calendar day). */
  showUp: {
    expectedToday: number;
    actualCheckedInToday: number;
    ratePct: number;
  };
  revenueByRoomType: RevenueByRoomTypeRow[];
  occupancyTrend: OccupancyTrendPoint[];
  /** Invoices issued today (local calendar day); always “today” for the revenue metric card. */
  revenueToday: {
    invoiced: number;
    paid: number;
    pending: number;
  };
};

/**
 * D1 - DESCRIBE: Formats a `Date` as `YYYY-MM-DD` in local time for comparing to Postgres `date` columns.
 * D2 - DECIDE: Dashboard ranges must follow the property wall clock.
 * D3 - DESIGN: Pure function; no I/O.
 */
function formatLocalDateYMD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * D1 - DESCRIBE: Returns inclusive local date bounds for the dashboard timeframe selector.
 * D2 - DECIDE: `all` still caps the occupancy trend window to avoid huge payloads.
 * D3 - DESIGN: `daily` is start/end of today; `weekly` is last 7 days including today.
 */
function getTimeframeRange(tf: DashboardTimeframe): { start: Date; end: Date } {
  const now = new Date();
  const end = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999,
  );
  const startToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    0,
  );
  if (tf === "daily") {
    return { start: startToday, end };
  }
  if (tf === "weekly") {
    const s = new Date(startToday);
    s.setDate(s.getDate() - 6);
    return { start: s, end };
  }
  if (tf === "monthly") {
    return {
      start: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0),
      end,
    };
  }
  const s = new Date(now);
  s.setDate(s.getDate() - 179);
  s.setHours(0, 0, 0, 0);
  return { start: s, end };
}

/**
 * D1 - DESCRIBE: Loads the full dashboard snapshot for a timeframe: room counts, reservations, revenue, show-up, and Recharts datasets.
 * D2 - DECIDE: Show-up always uses “today” regardless of slider so front desk sees live arrival fidelity; charts respect the range.
 * D3 - DESIGN: Parallel Supabase reads where possible; aggregates revenue by `rooms.room_type` from invoice→booking joins; occupancy trend is night-overlap based.
 */
export async function getDashboardBundle(
  timeframe: DashboardTimeframe,
): Promise<DashboardBundle> {
  const supabase = getSupabaseServer();
  const { start, end } = getTimeframeRange(timeframe);
  const startStr = formatLocalDateYMD(start);
  const endStr = formatLocalDateYMD(end);
  const todayStr = formatLocalDateYMD(new Date());

  const startIso = start.toISOString();
  const endIso = new Date(end.getTime() + 1).toISOString();

  const now = new Date();
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    0,
  );
  const todayEnd = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999,
  );
  const todayStartIso = todayStart.toISOString();
  const todayEndIso = new Date(todayEnd.getTime() + 1).toISOString();

  const [
    availableRes,
    occupiedRes,
    maintenanceRes,
    cleaningRes,
    reservationsRes,
    invoicesRes,
    invoicesTodayRes,
    expectedTodayRes,
    actualTodayRes,
    totalRoomsRes,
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
      .gte("check_in_date", startStr)
      .lte("check_in_date", endStr),
    supabase
      .from("invoices")
      .select("grand_total, payment_status, bookings(rooms(room_type))")
      .gte("issued_at", startIso)
      .lt("issued_at", endIso),
    supabase
      .from("invoices")
      .select("grand_total, payment_status")
      .gte("issued_at", todayStartIso)
      .lt("issued_at", todayEndIso),
    supabase
      .from("bookings")
      .select("*", { count: "exact", head: true })
      .eq("check_in_date", todayStr)
      .in("status", ["pending", "confirmed", "checked_in"]),
    supabase
      .from("bookings")
      .select("*", { count: "exact", head: true })
      .eq("check_in_date", todayStr)
      .eq("status", "checked_in"),
    supabase.from("rooms").select("*", { count: "exact", head: true }),
  ]);

  if (availableRes.error)
    console.error("getDashboardBundle: available", availableRes.error);
  if (occupiedRes.error)
    console.error("getDashboardBundle: occupied", occupiedRes.error);
  if (maintenanceRes.error)
    console.error("getDashboardBundle: maintenance", maintenanceRes.error);
  if (cleaningRes.error)
    console.error("getDashboardBundle: cleaning", cleaningRes.error);
  if (reservationsRes.error)
    console.error("getDashboardBundle: reservations", reservationsRes.error);
  if (invoicesRes.error)
    console.error("getDashboardBundle: invoices", invoicesRes.error);
  if (invoicesTodayRes.error)
    console.error("getDashboardBundle: invoicesToday", invoicesTodayRes.error);
  if (expectedTodayRes.error)
    console.error("getDashboardBundle: expectedToday", expectedTodayRes.error);
  if (actualTodayRes.error)
    console.error("getDashboardBundle: actualToday", actualTodayRes.error);
  if (totalRoomsRes.error)
    console.error("getDashboardBundle: totalRooms", totalRoomsRes.error);

  const available = availableRes.count ?? 0;
  const occupied = occupiedRes.count ?? 0;
  const maintenance = maintenanceRes.count ?? 0;
  const cleaning = cleaningRes.count ?? 0;
  const total = totalRoomsRes.count ?? 0;

  const expectedToday = expectedTodayRes.count ?? 0;
  const actualCheckedInToday = actualTodayRes.count ?? 0;
  const ratePct =
    expectedToday > 0
      ? Math.round((actualCheckedInToday / expectedToday) * 1000) / 10
      : 0;

  let invoiced = 0;
  let paid = 0;
  let pending = 0;
  const byType = new Map<string, number>();

  for (const row of invoicesRes.data ?? []) {
    const gt = Number(row.grand_total);
    if (!Number.isFinite(gt)) continue;
    invoiced += gt;
    const ps = String(row.payment_status ?? "").toLowerCase();
    if (ps === "paid") paid += gt;
    else if (ps === "pending") pending += gt;

    const b = row.bookings as
      | { rooms?: { room_type?: string } | { room_type?: string }[] }
      | { rooms?: { room_type?: string } | { room_type?: string }[] }[]
      | null;
    let roomType = "standard";
    if (b) {
      const b0 = Array.isArray(b) ? b[0] : b;
      const r = b0?.rooms;
      const r0 = Array.isArray(r) ? r[0] : r;
      if (r0 && typeof r0 === "object" && "room_type" in r0) {
        roomType = String((r0 as { room_type: string }).room_type || "standard");
      }
    }
    const key = roomType.trim().toLowerCase() || "standard";
    byType.set(key, (byType.get(key) ?? 0) + gt);
  }

  invoiced = Math.round(invoiced * 100) / 100;
  paid = Math.round(paid * 100) / 100;
  pending = Math.round(pending * 100) / 100;

  let revTodayInv = 0;
  let revTodayPaid = 0;
  let revTodayPen = 0;
  for (const row of invoicesTodayRes.data ?? []) {
    const gt = Number(row.grand_total);
    if (!Number.isFinite(gt)) continue;
    revTodayInv += gt;
    const ps = String(row.payment_status ?? "").toLowerCase();
    if (ps === "paid") revTodayPaid += gt;
    else if (ps === "pending") revTodayPen += gt;
  }
  const revenueToday = {
    invoiced: Math.round(revTodayInv * 100) / 100,
    paid: Math.round(revTodayPaid * 100) / 100,
    pending: Math.round(revTodayPen * 100) / 100,
  };

  const revenueByRoomType: RevenueByRoomTypeRow[] = Array.from(
    byType.entries(),
  )
    .map(([roomType, revenue]) => ({
      roomType: roomType.charAt(0).toUpperCase() + roomType.slice(1),
      revenue: Math.round(revenue * 100) / 100,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  const trendDays =
    timeframe === "daily"
      ? 7
      : timeframe === "weekly"
        ? 7
        : timeframe === "monthly"
          ? 14
          : 14;
  const occupancyTrend: OccupancyTrendPoint[] = [];
  const trendStart = new Date();
  trendStart.setDate(trendStart.getDate() - (trendDays - 1));
  const trendStartStr = formatLocalDateYMD(trendStart);
  const { data: trendBookings, error: tbErr } = await supabase
    .from("bookings")
    .select("check_in_date, check_out_date, status")
    .lte("check_in_date", endStr)
    .gt("check_out_date", trendStartStr)
    .not("status", "eq", "cancelled");

  if (tbErr) console.error("getDashboardBundle: trendBookings", tbErr);

  const rows = trendBookings ?? [];
  for (let i = trendDays - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = formatLocalDateYMD(d);
    let active = 0;
    for (const b of rows) {
      if (b.status === "cancelled") continue;
      const ci = String(b.check_in_date);
      const co = String(b.check_out_date);
      if (ci <= ds && ds < co) active++;
    }
    const pct =
      total > 0 ? Math.round((active / total) * 1000) / 10 : 0;
    occupancyTrend.push({
      label: d.toLocaleDateString("default", { weekday: "short", month: "2-digit", day: "2-digit" }),
      occupancyPct: pct,
    });
  }

  return {
    timeframe,
    rooms: {
      available,
      occupied,
      maintenance,
      cleaning,
      total,
    },
    reservationsInPeriod: reservationsRes.count ?? 0,
    revenuePeriod: { invoiced, paid, pending },
    showUp: {
      expectedToday,
      actualCheckedInToday,
      ratePct,
    },
    revenueByRoomType,
    occupancyTrend,
    revenueToday,
  };
}
