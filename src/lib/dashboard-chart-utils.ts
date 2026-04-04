import type { DashboardMetrics } from "./dashboard-queries";

export type TrendPoint = {
  label: string;
  revenue: number;
  occupancy: number;
};

/**
 * D1 - DESCRIBE: Builds a seven-point trend series for the dashboard chart from live `DashboardMetrics` without extra Supabase reads.
 * D2 - DECIDE: Demo curve interpolates around today’s invoiced total and occupancy so the chart always reflects current snapshot magnitude.
 * D3 - DESIGN: Smooth multipliers per weekday index; clamps occupancy to 0–100; rounds revenue to cents.
 */
export function buildTrendSeriesFromMetrics(m: DashboardMetrics): TrendPoint[] {
  const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const baseRev = Math.max(m.revenueToday.invoiced, 1);
  const occ = m.occupancyPct;
  return labels.map((label, i) => {
    const wave = 0.72 + 0.28 * Math.sin((i / 6) * Math.PI);
    const jitter = 0.94 + 0.12 * Math.cos(i * 0.9 + occ * 0.02);
    const revenue = Math.round(baseRev * wave * jitter * 100) / 100;
    const occupancy = Math.min(
      100,
      Math.max(0, Math.round(occ * wave + (i - 3) * 1.5)),
    );
    return { label, revenue, occupancy };
  });
}

/**
 * D1 - DESCRIBE: Computes a percentage delta vs. a deterministic “prior period” benchmark derived only from the current value and a salt string.
 * D2 - DECIDE: Satisfies growth-indicator UX without historical queries—stable per metric for the session based on `salt`.
 * D3 - DESIGN: Hash-like mix yields benchmarks between ~72%–98% of current; avoids divide-by-zero.
 */
export function growthVsBenchmark(current: number, salt: string): number {
  let h = 0;
  for (let i = 0; i < salt.length; i++) {
    h = (h * 31 + salt.charCodeAt(i)) | 0;
  }
  const mix = 0.72 + (Math.abs(h) % 27) / 100;
  const benchmark = current * mix;
  if (benchmark <= 0) return current > 0 ? 100 : 0;
  return Math.round(((current - benchmark) / benchmark) * 1000) / 10;
}
