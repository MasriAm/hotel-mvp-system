import { MaterialIcon } from "@/components/MaterialIcon";

export type MetricTone =
  | "emerald"
  | "blue"
  | "amber"
  | "rose"
  | "slate"
  | "indigo"
  | "violet"
  | "cyan"
  | "teal";

const metricToneClass: Record<
  MetricTone,
  { card: string; value: string; label: string }
> = {
  emerald: {
    card: "border-emerald-100 bg-gradient-to-br from-emerald-50/70 to-white ring-emerald-100/80",
    value: "text-emerald-900",
    label: "text-emerald-700/80",
  },
  blue: {
    card: "border-blue-100 bg-gradient-to-br from-blue-50/70 to-white ring-blue-100/80",
    value: "text-blue-900",
    label: "text-blue-700/80",
  },
  amber: {
    card: "border-amber-100 bg-gradient-to-br from-amber-50/70 to-white ring-amber-100/80",
    value: "text-amber-900",
    label: "text-amber-800/80",
  },
  rose: {
    card: "border-rose-100 bg-gradient-to-br from-rose-50/70 to-white ring-rose-100/80",
    value: "text-rose-900",
    label: "text-rose-800/80",
  },
  slate: {
    card: "border-slate-100 bg-gradient-to-br from-slate-50/70 to-white ring-slate-100/80",
    value: "text-slate-900",
    label: "text-slate-600",
  },
  indigo: {
    card: "border-indigo-100 bg-gradient-to-br from-indigo-50/70 to-white ring-indigo-100/80",
    value: "text-indigo-900",
    label: "text-indigo-700/80",
  },
  violet: {
    card: "border-violet-100 bg-gradient-to-br from-violet-50/70 to-white ring-violet-100/80",
    value: "text-violet-900",
    label: "text-violet-700/80",
  },
  cyan: {
    card: "border-cyan-100 bg-gradient-to-br from-cyan-50/70 to-white ring-cyan-100/80",
    value: "text-cyan-900",
    label: "text-cyan-800/80",
  },
  teal: {
    card: "border-teal-100 bg-gradient-to-br from-teal-50/70 to-white ring-teal-100/80",
    value: "text-teal-900",
    label: "text-teal-800/80",
  },
};

/**
 * D1 - DESCRIBE: Single stat tile with optional tone for color-coded staff metrics.
 * D2 - DECIDE: Hue matches semantic meaning for faster scanning across dashboard, guests, billing, calendar.
 * D3 - DESIGN: Gradient wash + border; `tabular-nums` on values; optional growth row uses Material trend icons.
 */
export function MetricTile({
  label,
  value,
  hint,
  tone = "slate",
  growth,
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: MetricTone;
  growth?: { pct: number; label: string };
}) {
  const t = metricToneClass[tone];
  return (
    <div
      className={`rounded-2xl border p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] ring-1 transition-all duration-200 ${t.card}`}
    >
      <p className={`text-xs font-semibold uppercase tracking-wider ${t.label}`}>
        {label}
      </p>
      <p
        className={`mt-2 break-words text-2xl font-bold tabular-nums sm:text-3xl ${t.value}`}
      >
        {value}
      </p>
      {hint ? (
        <p className="mt-1 text-xs text-gray-500">{hint}</p>
      ) : null}
      {growth ? (
        <p
          className={`mt-2 flex items-center gap-1 text-xs font-semibold ${
            growth.pct >= 0 ? "text-emerald-600" : "text-rose-600"
          }`}
        >
          <MaterialIcon
            name={growth.pct >= 0 ? "trending_up" : "trending_down"}
            className={`!text-base ${growth.pct >= 0 ? "text-emerald-600" : "text-rose-600"}`}
          />
          {growth.pct >= 0 ? "+" : ""}
          {growth.pct}% {growth.label}
        </p>
      ) : null}
    </div>
  );
}
