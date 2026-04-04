"use client";

import type { ReactNode } from "react";
import { Fragment, useMemo, useState } from "react";
import Link from "next/link";
import {
  formatMonthQuery,
  shiftCalendarMonth,
  type CalendarBookingRow,
} from "@/lib/calendar-queries";
import {
  withStaffCurrencyQuery,
  type StaffCurrency,
} from "@/lib/currency-utils";
import { MaterialIcon } from "@/components/MaterialIcon";

/**
 * D1 - DESCRIBE: Maps a booking `status` to Tailwind pill classes for legend chips (aligned with staff tables).
 * D2 - DECIDE: Same semantic colors as invoices and guest timeline for a single visual language.
 * D3 - DESIGN: Case-insensitive; unknown statuses fall back to indigo-tinted neutral.
 */
export function bookingStatusPillClass(status: string): string {
  const s = status.toLowerCase();
  if (s === "cancelled")
    return "border border-slate-200 bg-slate-50 text-slate-600";
  if (s === "pending")
    return "border border-amber-200 bg-amber-50 text-amber-700";
  if (s === "confirmed" || s === "checked_in")
    return "border border-emerald-200 bg-emerald-50 text-emerald-700";
  if (s === "checked_out")
    return "border border-gray-200 bg-gray-50 text-gray-700";
  return "border border-indigo-200 bg-indigo-50 text-indigo-800";
}

/**
 * D1 - DESCRIBE: Booking bar fill/border (horizontal edges) aligned with status; vertical check-in/out accents stay on the button.
 * D2 - DECIDE: Matches Task 8 brief (emerald / amber / slate) while keeping emerald/rose vertical markers readable.
 * D3 - DESIGN: Composes with `border-l-[4px] border-l-emerald-500 border-r-[4px] border-r-rose-500` on the bar.
 */
export function bookingBarSurfaceClass(status: string): string {
  const s = status.toLowerCase();
  if (s === "cancelled")
    return "border-y border-slate-200 bg-slate-50 text-slate-700";
  if (s === "pending")
    return "border-y border-amber-200 bg-amber-50 text-amber-800";
  if (s === "confirmed" || s === "checked_in")
    return "border-y border-emerald-200 bg-emerald-50 text-emerald-800";
  if (s === "checked_out")
    return "border-y border-gray-200 bg-gray-50 text-gray-800";
  return "border-y border-indigo-200 bg-indigo-50 text-indigo-900";
}

/**
 * D1 - DESCRIBE: Parses `YYYY-MM-DD` into a local `Date` at midnight for timeline math.
 * D2 - DECIDE: Hotel dates are calendar days without timezone shifts in the MVP.
 * D3 - DESIGN: Pure helper; throws no—invalid strings yield Invalid Date (caller checks overlap).
 */
function parseYMD(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/**
 * D1 - DESCRIBE: Computes the inclusive night span `[startDay..endDay]` within a visible month for a booking bar.
 * D2 - DECIDE: Stays use `[check_in, check_out)` nights; last occupied night is the day before check-out.
 * D3 - DESIGN: Returns `null` when the stay does not intersect the month.
 */
function nightSpanInMonth(
  checkIn: string,
  checkOut: string,
  year: number,
  month: number,
): { startDay: number; endDay: number } | null {
  const monthStart = new Date(year, month - 1, 1);
  const lastD = new Date(year, month, 0).getDate();
  const monthEnd = new Date(year, month - 1, lastD);
  const ci = parseYMD(checkIn);
  const co = parseYMD(checkOut);
  const lastNight = new Date(co);
  lastNight.setDate(lastNight.getDate() - 1);
  const firstNight = ci > monthStart ? ci : monthStart;
  const lastNightInMonth = lastNight < monthEnd ? lastNight : monthEnd;
  if (firstNight > lastNightInMonth) return null;
  return {
    startDay: firstNight.getDate(),
    endDay: lastNightInMonth.getDate(),
  };
}

/**
 * D1 - DESCRIBE: Resolves `rooms.room_number` from a booking row for bar labels.
 * D2 - DECIDE: Defensive against PostgREST object vs one-element array shapes.
 * D3 - DESIGN: Returns `"?"` when embed is missing.
 */
function calendarRoomNumber(b: CalendarBookingRow): string {
  const r = b.rooms;
  if (Array.isArray(r) && r[0] && typeof r[0] === "object") {
    return String((r[0] as { room_number: string }).room_number);
  }
  if (r && typeof r === "object" && !Array.isArray(r) && "room_number" in r) {
    return String((r as { room_number: string }).room_number);
  }
  return "?";
}

/**
 * D1 - DESCRIBE: Resolves optional `room_type` from the embedded `rooms` relation for detail modal copy.
 * D2 - DECIDE: Optional field; empty string when absent.
 * D3 - DESIGN: Mirrors `calendarRoomNumber` embed handling.
 */
function calendarRoomType(b: CalendarBookingRow): string {
  const r = b.rooms;
  const r0 = Array.isArray(r) ? r[0] : r;
  if (r0 && typeof r0 === "object" && "room_type" in r0) {
    return String((r0 as { room_type?: string }).room_type ?? "");
  }
  return "";
}

/**
 * D1 - DESCRIBE: Resolves `guests.full_name` for labels and modals.
 * D2 - DECIDE: Fallback `"Guest"` keeps UI safe when embed is missing.
 * D3 - DESIGN: Same defensive unwrap as other calendar helpers.
 */
function calendarGuestName(b: CalendarBookingRow): string {
  const g = b.guests;
  if (Array.isArray(g) && g[0] && typeof g[0] === "object") {
    return String((g[0] as { full_name: string }).full_name);
  }
  if (g && typeof g === "object" && !Array.isArray(g) && "full_name" in g) {
    return String((g as { full_name: string }).full_name);
  }
  return "Guest";
}

/**
 * D1 - DESCRIBE: Greedy lane assignment for overlapping stays on the same room row so bars stack with a vertical offset.
 * D2 - DECIDE: Non-overlapping stays reuse a lane; overlap increments lane index—O(n log n) after sort.
 * D3 - DESIGN: Inclusive `endDay` compared to next `startDay` using `laneEnds[l] >= startDay` overlap rule.
 */
function assignLanes(
  items: { id: string; startDay: number; endDay: number }[],
): Map<string, number> {
  const sorted = [...items].sort(
    (a, b) => a.startDay - b.startDay || a.endDay - b.endDay,
  );
  const laneEnds: number[] = [];
  const map = new Map<string, number>();
  for (const it of sorted) {
    let L = 0;
    while (L < laneEnds.length && laneEnds[L] >= it.startDay) {
      L += 1;
    }
    if (L === laneEnds.length) {
      laneEnds.push(it.endDay);
    } else {
      laneEnds[L] = it.endDay;
    }
    map.set(it.id, L);
  }
  return map;
}

function formatDayLabel(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString("default", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

const BAR_LANE_H = 26;
const BAR_PAD = 6;

type RoomRow = { id: string; room_number: string };

/**
 * D1 - DESCRIBE: Month-scoped room timeline: one row per room, horizontal bars for stays with emerald/rose borders and booking/day modals.
 * D2 - DECIDE: Bars use absolute % placement within a day grid; lane stacking prevents visual collisions when overlaps exist.
 * D3 - DESIGN: Labels `[Room #] - Guest`; interactive mode wires day headers + bar clicks to modals; nav links preserve `?m=`.
 */
export function BookingCalendar({
  year,
  month,
  bookings,
  rooms,
  className,
  interactive = false,
  calendarBasePath = "/calendar",
  currency,
}: {
  year: number;
  month: number;
  bookings: CalendarBookingRow[];
  rooms: RoomRow[];
  className?: string;
  interactive?: boolean;
  calendarBasePath?: string;
  currency: StaffCurrency;
}) {
  const [dayModalDate, setDayModalDate] = useState<string | null>(null);
  const [detailBooking, setDetailBooking] = useState<CalendarBookingRow | null>(
    null,
  );

  const daysInMonth = new Date(year, month, 0).getDate();
  const prev = shiftCalendarMonth(year, month, -1);
  const next = shiftCalendarMonth(year, month, 1);
  const prevQ = formatMonthQuery(prev.year, prev.month);
  const nextQ = formatMonthQuery(next.year, next.month);
  const title = new Date(year, month - 1, 1).toLocaleString("default", {
    month: "long",
    year: "numeric",
  });

  const sortedRooms = useMemo(
    () =>
      [...rooms].sort((a, b) =>
        a.room_number.localeCompare(b.room_number, undefined, {
          numeric: true,
        }),
      ),
    [rooms],
  );

  const byRoom = useMemo(() => {
    const m = new Map<string, CalendarBookingRow[]>();
    for (const b of bookings) {
      const k = String(b.room_id);
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(b);
    }
    return m;
  }, [bookings]);

  const gridTemplateColumns = `minmax(7.5rem,9rem) repeat(${daysInMonth}, minmax(0,1fr))`;

  const dayHeaders: ReactNode[] = [
    <div
      key="rh"
      className="sticky left-0 z-10 border-b border-gray-100 bg-gray-50/95 py-2 pl-2 text-xs font-semibold uppercase tracking-wider text-gray-400 backdrop-blur-sm"
    >
      Room
    </div>,
  ];
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    dayHeaders.push(
      <div
        key={dateStr}
        className="border-b border-l border-gray-100 bg-gray-50/80 py-2 text-center"
      >
        {interactive ? (
          <button
            type="button"
            className="w-full text-xs font-semibold text-gray-500 transition-colors hover:text-cyan-700"
            onClick={() => setDayModalDate(dateStr)}
          >
            {d}
          </button>
        ) : (
          <span className="text-xs font-semibold text-gray-500">{d}</span>
        )}
      </div>,
    );
  }

  const rows: ReactNode[] = [];
  for (const room of sortedRooms) {
    const list = byRoom.get(room.id) ?? [];
    const segments = list
      .map((b) => {
        const span = nightSpanInMonth(
          b.check_in_date,
          b.check_out_date,
          year,
          month,
        );
        if (!span) return null;
        return {
          id: b.id,
          booking: b,
          startDay: span.startDay,
          endDay: span.endDay,
        };
      })
      .filter(Boolean) as {
      id: string;
      booking: CalendarBookingRow;
      startDay: number;
      endDay: number;
    }[];

    const laneMap = assignLanes(
      segments.map((s) => ({
        id: s.id,
        startDay: s.startDay,
        endDay: s.endDay,
      })),
    );
    const maxLane = segments.reduce(
      (m, s) => Math.max(m, laneMap.get(s.id) ?? 0),
      -1,
    );
    const rowH = Math.max(
      BAR_PAD * 2 + BAR_LANE_H,
      BAR_PAD * 2 + (maxLane + 1) * BAR_LANE_H,
    );

    rows.push(
      <Fragment key={room.id}>
        <div className="sticky left-0 z-10 flex items-center border-b border-gray-100 bg-white/95 py-2 pl-2 text-sm font-semibold text-gray-800 backdrop-blur-sm">
          {room.room_number}
        </div>
        <div
          className="relative border-b border-gray-100 bg-white"
          style={{
            gridColumn: `2 / -1`,
            minHeight: rowH,
          }}
        >
          <div
            className="pointer-events-none absolute inset-0 grid h-full"
            style={{
              gridTemplateColumns: `repeat(${daysInMonth}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: daysInMonth }, (_, i) => (
              <div
                key={i}
                className="border-l border-gray-100/80"
                aria-hidden
              />
            ))}
          </div>
          {segments.map((s) => {
            const lane = laneMap.get(s.id) ?? 0;
            const span = s.endDay - s.startDay + 1;
            const leftPct = ((s.startDay - 1) / daysInMonth) * 100;
            const widthPct = (span / daysInMonth) * 100;
            const rn = calendarRoomNumber(s.booking);
            const gn = calendarGuestName(s.booking);
            const label = `[${rn}] - ${gn}`;
            return (
              <button
                key={s.id}
                type="button"
                className={`absolute flex cursor-pointer items-center overflow-hidden rounded-md px-1.5 text-left text-[10px] font-semibold leading-tight shadow-sm ring-1 ring-gray-900/5 transition-all hover:ring-cyan-200/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 border-l-[4px] border-l-emerald-500 border-r-[4px] border-r-rose-500 ${bookingBarSurfaceClass(s.booking.status)}`}
                style={{
                  left: `${leftPct}%`,
                  width: `${widthPct}%`,
                  top: BAR_PAD + lane * BAR_LANE_H,
                  height: BAR_LANE_H - 4,
                }}
                title={`${label} · ${s.booking.check_in_date} → ${s.booking.check_out_date}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setDetailBooking(s.booking);
                }}
              >
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </Fragment>,
    );
  }

  return (
    <>
      <div
        className={`rounded-2xl border border-gray-100 bg-white p-6 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200 sm:p-8 ${className ?? ""}`}
      >
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          <div className="flex gap-2">
            <Link
              href={withStaffCurrencyQuery(
                `${calendarBasePath}?m=${prevQ}`,
                currency,
              )}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-[0_4px_20px_rgb(0,0,0,0.04)] ring-1 ring-gray-900/5 transition-all duration-200 hover:bg-gray-50 active:scale-[0.98]"
            >
              Previous
            </Link>
            <Link
              href={withStaffCurrencyQuery(
                `${calendarBasePath}?m=${nextQ}`,
                currency,
              )}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-[0_4px_20px_rgb(0,0,0,0.04)] ring-1 ring-gray-900/5 transition-all duration-200 hover:bg-gray-50 active:scale-[0.98]"
            >
              Next
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div
            className="min-w-[720px] rounded-xl border border-gray-100 bg-white"
            style={{
              display: "grid",
              gridTemplateColumns: gridTemplateColumns,
            }}
          >
            {dayHeaders}
            {rows}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 text-[10px] text-gray-500">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-3 w-1 rounded-sm bg-emerald-500"
              aria-hidden
            />
            Check-in edge
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-1 rounded-sm bg-rose-500" aria-hidden />
            Check-out edge
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <span
            className={`inline-flex max-w-full items-center rounded-full px-2.5 py-1 text-[10px] font-medium ${bookingStatusPillClass("confirmed")}`}
          >
            Confirmed / In
          </span>
          <span
            className={`inline-flex max-w-full items-center rounded-full px-2.5 py-1 text-[10px] font-medium ${bookingStatusPillClass("pending")}`}
          >
            Pending
          </span>
          <span
            className={`inline-flex max-w-full items-center rounded-full px-2.5 py-1 text-[10px] font-medium ${bookingStatusPillClass("cancelled")}`}
          >
            Cancelled
          </span>
          <span
            className={`inline-flex max-w-full items-center rounded-full px-2.5 py-1 text-[10px] font-medium ${bookingStatusPillClass("checked_out")}`}
          >
            Checked out
          </span>
        </div>
      </div>

      {interactive && dayModalDate ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/40 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cal-day-modal-title"
          onClick={() => setDayModalDate(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-6 shadow-[0_24px_80px_rgb(0,0,0,0.12)] ring-1 ring-gray-900/5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p
                  id="cal-day-modal-title"
                  className="text-lg font-semibold text-gray-900"
                >
                  {formatDayLabel(dayModalDate)}
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  Choose how you want to work this date.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDayModalDate(null)}
                className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
                aria-label="Close"
              >
                <MaterialIcon name="close" className="!text-xl" />
              </button>
            </div>
            <div className="mt-6 flex flex-col gap-3">
              <Link
                href={withStaffCurrencyQuery(
                  `/rooms?bookDate=${encodeURIComponent(dayModalDate)}`,
                  currency,
                )}
                className="flex items-center justify-center gap-2 rounded-xl border border-cyan-200 bg-cyan-50/80 px-4 py-3 text-sm font-semibold text-cyan-900 shadow-sm ring-1 ring-cyan-100/80 transition-all hover:bg-cyan-50"
                onClick={() => setDayModalDate(null)}
              >
                <MaterialIcon name="hotel" className="!text-lg text-cyan-700" />
                Book room for {dayModalDate}
              </Link>
              <Link
                href={withStaffCurrencyQuery(
                  `/bookings?from=${encodeURIComponent(dayModalDate)}&to=${encodeURIComponent(dayModalDate)}`,
                  currency,
                )}
                className="flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/80 px-4 py-3 text-sm font-semibold text-indigo-900 shadow-sm ring-1 ring-indigo-100/80 transition-all hover:bg-indigo-50"
                onClick={() => setDayModalDate(null)}
              >
                <MaterialIcon name="list_alt" className="!text-lg text-indigo-700" />
                View reservations for {dayModalDate}
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      {detailBooking ? (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-gray-900/40 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-detail-title"
          onClick={() => setDetailBooking(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-6 shadow-[0_24px_80px_rgb(0,0,0,0.12)] ring-1 ring-gray-900/5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p
                  id="booking-detail-title"
                  className="text-lg font-semibold text-gray-900"
                >
                  Booking details
                </p>
                <p className="mt-1 text-sm text-gray-600">
                  {calendarGuestName(detailBooking)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailBooking(null)}
                className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
                aria-label="Close"
              >
                <MaterialIcon name="close" className="!text-xl" />
              </button>
            </div>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">Room</dt>
                <dd className="text-right font-medium text-gray-900">
                  {calendarRoomNumber(detailBooking)}
                  {calendarRoomType(detailBooking)
                    ? ` · ${calendarRoomType(detailBooking)}`
                    : ""}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">Check-in</dt>
                <dd className="text-right font-medium text-gray-900">
                  {parseYMD(detailBooking.check_in_date).toLocaleString(
                    "default",
                    {
                      dateStyle: "medium",
                    },
                  )}{" "}
                  <span className="text-gray-500">· 3:00 PM</span>
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">Check-out</dt>
                <dd className="text-right font-medium text-gray-900">
                  {parseYMD(detailBooking.check_out_date).toLocaleString(
                    "default",
                    {
                      dateStyle: "medium",
                    },
                  )}{" "}
                  <span className="text-gray-500">· 11:00 AM</span>
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">Status</dt>
                <dd>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${bookingStatusPillClass(detailBooking.status)}`}
                  >
                    {detailBooking.status.replace("_", " ")}
                  </span>
                </dd>
              </div>
            </dl>
            <div className="mt-6 flex flex-col gap-2">
              <Link
                href={withStaffCurrencyQuery(
                  `/guests/${encodeURIComponent(detailBooking.guest_id)}`,
                  currency,
                )}
                className="flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-cyan-700"
                onClick={() => setDetailBooking(null)}
              >
                <MaterialIcon name="person" className="!text-lg" />
                Go to guest profile
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
