import Link from "next/link";
import { DashboardArrivalDepartureCards } from "@/components/dashboard/DashboardArrivalDepartureCards";
import { DashboardFloorPlan } from "@/components/dashboard/DashboardFloorPlan";
import { DashboardWidgetCharts } from "@/components/dashboard/DashboardWidgetCharts";
import { MaterialIcon } from "@/components/MaterialIcon";
import { RefreshPageButton } from "@/components/RefreshPageButton";
import { MetricTile } from "@/components/staff/MetricTile";
import { growthVsBenchmark } from "@/lib/dashboard-chart-utils";
import {
  getTodayArrivalsAndDepartures,
  getVipsCurrentlyInHouse,
} from "@/lib/dashboard-arrivals-queries";
import {
  getDashboardBundle,
  parseDashboardTimeframe,
  type DashboardTimeframe,
} from "@/lib/dashboard-bundle-queries";
import {
  formatMoney,
  withStaffCurrencyQuery,
  type StaffCurrency,
} from "@/lib/currency-utils";
import { getStaffCurrency } from "@/lib/currency-server";
import { getRoomsForStaffTable } from "@/lib/rooms-queries";
import { CARD_SHELL, PAGE_SECTION_TITLE } from "@/lib/ui-classes";

function TimeframeToggle({
  current,
  currency,
}: {
  current: DashboardTimeframe;
  currency: StaffCurrency;
}) {
  const items: { id: DashboardTimeframe; label: string }[] = [
    { id: "daily", label: "Daily" },
    { id: "weekly", label: "Weekly" },
    { id: "monthly", label: "Monthly" },
    { id: "all", label: "All-Time" },
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {items.map(({ id, label }) => {
        const active = current === id;
        const href = withStaffCurrencyQuery(`/dashboard?tf=${encodeURIComponent(id)}`, currency);
        return (
          <Link
            key={id}
            href={href}
            scroll={false}
            className={[
              "rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 ring-1",
              active
                ? "bg-cyan-600 text-white shadow-sm ring-cyan-600"
                : "bg-white text-gray-600 ring-gray-200 hover:bg-gray-50 hover:text-gray-900",
            ].join(" ")}
          >
            {label}
          </Link>
        );
      })}
    </div>
  );
}

type Search = { tf?: string };

/**
 * D1 - DESCRIBE: Live operations hub with timeframe filter, metric tiles, and dual Recharts widgets.
 * D2 - DECIDE: `?tf=` drives `getDashboardBundle`; show-up and revenue-today stay calendar-day accurate; growth hints use `growthVsBenchmark` deltas.
 * D3 - DESIGN: Order: timeframe → metrics → VIPs in-house → arrivals/departures → live floor plan (primary room grid) → charts; bento sections use `CARD_SHELL` / `PAGE_SECTION_TITLE`.
 */
export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const tf = parseDashboardTimeframe(
    typeof params.tf === "string" ? params.tf : undefined,
  );
  const [currency, bundle, roomRows, movements, vipsInHouse] =
    await Promise.all([
      getStaffCurrency(),
      getDashboardBundle(tf),
      getRoomsForStaffTable(),
      getTodayArrivalsAndDepartures(),
      getVipsCurrentlyInHouse(),
    ]);

  const g = {
    avail: growthVsBenchmark(bundle.rooms.available, "avail"),
    res: growthVsBenchmark(bundle.reservationsInPeriod, "resv"),
    maint: growthVsBenchmark(bundle.rooms.maintenance, "maint"),
    clean: growthVsBenchmark(bundle.rooms.cleaning, "clean"),
    showUp: growthVsBenchmark(bundle.showUp.ratePct, "show"),
    revT: growthVsBenchmark(bundle.revenueToday.invoiced, "revT"),
  };

  const resLabel =
    tf === "daily"
      ? "Daily reservations"
      : tf === "weekly"
        ? "Weekly reservations"
        : tf === "monthly"
          ? "Monthly reservations"
          : "Reservations (period)";

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-700">
            <MaterialIcon name="dashboard" className="!text-base text-cyan-600" />
            Operations
          </p>
          <h1 className="mt-1">Dashboard</h1>
          <p className="mt-2 text-sm text-gray-500 md:text-base">
            Live snapshot of rooms, arrivals, and revenue — scoped by timeframe.
          </p>
        </div>
        <RefreshPageButton />
      </div>

      <section className={`${CARD_SHELL} p-6 sm:p-8`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className={`${PAGE_SECTION_TITLE} mb-0`}>Timeframe</h2>
            <p className="mt-1 text-sm text-gray-500">
              Filter charts and period reservations; room counts and show-up stay live.
            </p>
          </div>
          <TimeframeToggle current={tf} currency={currency} />
        </div>
      </section>

      <div>
        <h2 className={`${PAGE_SECTION_TITLE} mb-3`}>Top metrics</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <MetricTile
            label="Available rooms"
            value={`${bundle.rooms.available} / ${bundle.rooms.total}`}
            hint="Inventory currently bookable"
            tone="emerald"
            growth={{ pct: g.avail, label: "vs. prior week (est.)" }}
          />
          <MetricTile
            label={resLabel}
            value={`${bundle.reservationsInPeriod} / ${bundle.rooms.total}`}
            hint="Stays with check-in inside the selected window"
            tone="cyan"
            growth={{ pct: g.res, label: "vs. prior week (est.)" }}
          />
          <MetricTile
            label="Rooms needing maintenance"
            value={bundle.rooms.maintenance}
            tone="amber"
            growth={{ pct: g.maint, label: "vs. prior week (est.)" }}
          />
          <MetricTile
            label="Rooms needing cleaning"
            value={bundle.rooms.cleaning}
            tone="slate"
            growth={{ pct: g.clean, label: "vs. prior week (est.)" }}
          />
          <MetricTile
            label="Show-up rate"
            value={
              bundle.showUp.expectedToday > 0
                ? `${bundle.showUp.ratePct}%`
                : "—"
            }
            hint={
              bundle.showUp.expectedToday > 0
                ? `${bundle.showUp.actualCheckedInToday} checked in of ${bundle.showUp.expectedToday} expected today`
                : "No arrivals scheduled for today"
            }
            tone="indigo"
            growth={
              bundle.showUp.expectedToday > 0
                ? { pct: g.showUp, label: "vs. prior week (est.)" }
                : undefined
            }
          />
          <MetricTile
            label="Revenue today"
            value={formatMoney(bundle.revenueToday.invoiced, currency)}
            hint={`Paid ${formatMoney(bundle.revenueToday.paid, currency)} · Pending ${formatMoney(bundle.revenueToday.pending, currency)}`}
            tone="violet"
            growth={{ pct: g.revT, label: "vs. prior week (est.)" }}
          />
        </div>
      </div>

      <section className={`${CARD_SHELL} p-6 sm:p-8`}>
        <div className="flex items-center gap-2">
          <MaterialIcon
            name="star"
            className="!text-xl text-[#D4AF37]"
            aria-hidden
          />
          <h2 className={`${PAGE_SECTION_TITLE} mb-0`}>
            VIPs Currently In-House
          </h2>
        </div>
        {vipsInHouse.length === 0 ? (
          <p className="mt-3 text-sm text-gray-500">
            No VIP guests are checked in right now.
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {vipsInHouse.map((v) => (
              <li
                key={v.bookingId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D4AF37]/30 bg-amber-50/90 px-4 py-2.5 text-sm ring-1 ring-[#D4AF37]/20"
              >
                <Link
                  href={withStaffCurrencyQuery(
                    `/guests/${encodeURIComponent(v.guestId)}`,
                    currency,
                  )}
                  className="font-semibold text-gray-900 hover:text-cyan-800 hover:underline"
                >
                  {v.guestName}
                </Link>
                <span className="font-mono text-xs tabular-nums text-gray-600">
                  Room {v.roomNumber}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <DashboardArrivalDepartureCards
        arrivals={movements.arrivals}
        departures={movements.departures}
        currency={currency}
      />

      <DashboardFloorPlan rooms={roomRows} />

      <DashboardWidgetCharts
        revenueByRoomType={bundle.revenueByRoomType}
        occupancyTrend={bundle.occupancyTrend}
        currency={currency}
      />
    </div>
  );
}
