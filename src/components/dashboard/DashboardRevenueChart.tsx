"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TrendPoint } from "@/lib/dashboard-chart-utils";
import { CARD_SHELL } from "@/lib/ui-classes";
import { MaterialIcon } from "@/components/MaterialIcon";

/**
 * D1 - DESCRIBE: Client-side dual-axis line chart for revenue and occupancy trends on the staff dashboard.
 * D2 - DECIDE: Uses `recharts` only in this island so the rest of the app stays server-first; data is pre-shaped on the server.
 * D3 - DESIGN: Cyan revenue line + indigo occupancy; light grid; tooltip with formatted currency; card matches `CARD_SHELL`.
 */
export function DashboardRevenueChart({ data }: { data: TrendPoint[] }) {
  return (
    <section className={`${CARD_SHELL} p-6 sm:p-8`}>
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-700">
            <MaterialIcon name="show_chart" className="!text-lg text-cyan-600" />
            Performance
          </p>
          <h2 className="mt-1 text-lg font-semibold text-gray-900">
            Revenue & occupancy trend
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Seven-day curve anchored to today&apos;s live snapshot (demo projection).
          </p>
        </div>
      </div>
      <div className="h-[min(22rem,50vh)] w-full min-h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: "#9ca3af" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              yAxisId="left"
              tick={{ fontSize: 11, fill: "#9ca3af" }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `$${v}`}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fontSize: 11, fill: "#9ca3af" }}
              axisLine={false}
              tickLine={false}
              domain={[0, 100]}
              tickFormatter={(v) => `${v}%`}
            />
            <Tooltip
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #f3f4f6",
                boxShadow: "0 8px 30px rgb(0,0,0,0.06)",
              }}
              formatter={(value, name) => {
                const v = Number(value ?? 0);
                if (String(name) === "revenue") {
                  return [`$${v.toFixed(2)}`, "Revenue"];
                }
                return [`${v}%`, "Occupancy"];
              }}
            />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="revenue"
              name="revenue"
              stroke="#0891b2"
              strokeWidth={2.5}
              dot={{ r: 3, fill: "#0891b2" }}
              activeDot={{ r: 5 }}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="occupancy"
              name="occupancy"
              stroke="#6366f1"
              strokeWidth={2.5}
              dot={{ r: 3, fill: "#6366f1" }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-6 text-xs text-gray-500">
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-8 rounded-full bg-cyan-600" aria-hidden />
          Revenue ($)
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-8 rounded-full bg-indigo-500" aria-hidden />
          Occupancy (%)
        </span>
      </div>
    </section>
  );
}
