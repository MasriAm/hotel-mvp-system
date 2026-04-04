"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  OccupancyTrendPoint,
  RevenueByRoomTypeRow,
} from "@/lib/dashboard-bundle-queries";
import { CARD_SHELL } from "@/lib/ui-classes";
import { MaterialIcon } from "@/components/MaterialIcon";

/**
 * D1 - DESCRIBE: Two compact Recharts widgets: revenue by room type (bars) and occupancy trend (line).
 * D2 - DECIDE: Client-only island so the dashboard server page stays a thin data loader; props are JSON-serializable.
 * D3 - DESIGN: Side-by-side on `lg`, stacked on small screens; matches global bento `CARD_SHELL`.
 */
export function DashboardWidgetCharts({
  revenueByRoomType,
  occupancyTrend,
}: {
  revenueByRoomType: RevenueByRoomTypeRow[];
  occupancyTrend: OccupancyTrendPoint[];
}) {
  const revData = revenueByRoomType.length
    ? revenueByRoomType
    : [{ roomType: "—", revenue: 0 }];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className={`${CARD_SHELL} p-6 sm:p-8`}>
        <div className="mb-4">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-700">
            <MaterialIcon name="bar_chart" className="!text-lg text-cyan-600" />
            Revenue by room type
          </p>
          <p className="mt-1 text-sm text-gray-500">
            Invoice totals in the selected period, grouped by room category.
          </p>
        </div>
        <div className="h-[min(18rem,42vh)] w-full min-h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={revData}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis
                dataKey="roomType"
                tick={{ fontSize: 11, fill: "#9ca3af" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#9ca3af" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `$${v}`}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #f3f4f6",
                  boxShadow: "0 8px 30px rgb(0,0,0,0.06)",
                }}
                formatter={(value) => [`$${Number(value).toFixed(2)}`, "Revenue"]}
              />
              <Bar dataKey="revenue" fill="#0891b2" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className={`${CARD_SHELL} p-6 sm:p-8`}>
        <div className="mb-4">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-700">
            <MaterialIcon name="area_chart" className="!text-lg text-indigo-600" />
            Occupancy trend
          </p>
          <p className="mt-1 text-sm text-gray-500">
            Share of rooms occupied by night (active stays / total inventory).
          </p>
        </div>
        <div className="h-[min(18rem,42vh)] w-full min-h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={occupancyTrend}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: "#9ca3af" }}
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fontSize: 11, fill: "#9ca3af" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `${v}%`}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #f3f4f6",
                  boxShadow: "0 8px 30px rgb(0,0,0,0.06)",
                }}
                formatter={(value) => [`${Number(value).toFixed(1)}%`, "Occupancy"]}
              />
              <Line
                type="monotone"
                dataKey="occupancyPct"
                name="occupancy"
                stroke="#6366f1"
                strokeWidth={2.5}
                dot={{ r: 3, fill: "#6366f1" }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
