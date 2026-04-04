import Link from "next/link";
import { BookingCheckInOutButtons } from "@/components/bookings/BookingCheckInOutButtons";
import { VipGoldBadge } from "@/components/guests/VipGoldBadge";
import { MaterialIcon } from "@/components/MaterialIcon";
import { guestShortName } from "@/lib/guest-display-name";
import type { RoomStaffRow } from "@/lib/rooms-queries";
import {
  withStaffCurrencyQuery,
  type StaffCurrency,
} from "@/lib/currency-utils";
import { staffTodayYmd } from "@/lib/date-staff";
import { CARD_SHELL, PAGE_SECTION_TITLE } from "@/lib/ui-classes";

/**
 * D1 - DESCRIBE: Live grid of every room with number, semantic status chip + Material Rounded icon, and guest when occupied.
 * D2 - DECIDE: Uses the same occupant join as the rooms table so names match front-desk reality.
 * D3 - DESIGN: Available = emerald, Occupied = blue, Cleaning = cyan, Maintenance = amber; guest links preserve `curr`.
 */
function statusVisual(status: string): {
  icon: string;
  label: string;
  chip: string;
  iconColor: string;
} {
  const s = status.toLowerCase();
  if (s === "available") {
    return {
      icon: "check_circle",
      label: "Available",
      chip: "border-emerald-200 bg-emerald-50 text-emerald-800",
      iconColor: "text-emerald-600",
    };
  }
  if (s === "occupied") {
    return {
      icon: "person",
      label: "Occupied",
      chip: "border-blue-200 bg-blue-50 text-blue-900",
      iconColor: "text-blue-600",
    };
  }
  if (s === "cleaning") {
    return {
      icon: "cleaning_services",
      label: "Cleaning",
      chip: "border-cyan-200 bg-cyan-50 text-cyan-900",
      iconColor: "text-cyan-600",
    };
  }
  if (s === "maintenance") {
    return {
      icon: "build",
      label: "Maintenance",
      chip: "border-amber-200 bg-amber-50 text-amber-900",
      iconColor: "text-amber-600",
    };
  }
  return {
    icon: "help",
    label: status,
    chip: "border-gray-200 bg-gray-50 text-gray-800",
    iconColor: "text-gray-500",
  };
}

export function DashboardRoomStatus({
  rooms,
  currency,
}: {
  rooms: RoomStaffRow[];
  currency: StaffCurrency;
}) {
  const today = staffTodayYmd();
  const sorted = [...rooms].sort((a, b) =>
    a.room_number.localeCompare(b.room_number, undefined, { numeric: true }),
  );

  return (
    <section className={`${CARD_SHELL} p-6 sm:p-8`}>
      <h2 className={`${PAGE_SECTION_TITLE} mb-1`}>Room status</h2>
      <p className="mb-6 text-sm text-gray-500">
        Live inventory — number, status, and in-house guest when the room is occupied.
      </p>
      {sorted.length === 0 ? (
        <p className="text-sm text-gray-500">No rooms in the system yet.</p>
      ) : (
        <ul className="grid max-h-[min(70vh,720px)] gap-3 overflow-y-auto overscroll-contain pr-1 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((r) => {
            const v = statusVisual(r.status);
            return (
              <li
                key={r.id}
                className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white/90 px-4 py-3 shadow-[0_4px_20px_rgb(0,0,0,0.04)] ring-1 ring-gray-900/5"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold tabular-nums text-gray-900">
                      {r.room_number}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${v.chip}`}
                    >
                      <MaterialIcon
                        name={v.icon}
                        className={`!text-[14px] ${v.iconColor}`}
                      />
                      {v.label}
                    </span>
                  </div>
                  {r.status === "occupied" &&
                  r.occupantGuestId &&
                  r.occupantName ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-english-name text-sm font-semibold leading-snug text-gray-900">
                        <Link
                          href={withStaffCurrencyQuery(
                            `/guests/${encodeURIComponent(r.occupantGuestId)}`,
                            currency,
                          )}
                          title={r.occupantName}
                          className="text-cyan-800 hover:text-cyan-950 hover:underline"
                          scroll={false}
                        >
                          {guestShortName(r.occupantName)}
                        </Link>
                      </p>
                      {r.occupantIsVip ? <VipGoldBadge /> : null}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400">—</p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {r.pendingCheckInBookingId ? (
                      <BookingCheckInOutButtons
                        bookingId={r.pendingCheckInBookingId}
                        mode="check-in"
                        currency={currency}
                      />
                    ) : null}
                    {r.status === "occupied" && r.occupantBookingId ? (
                      <BookingCheckInOutButtons
                        bookingId={r.occupantBookingId}
                        mode="check-out"
                        scheduledCheckOutDate={r.occupantScheduledCheckOut}
                        staffTodayYmd={today}
                        currency={currency}
                      />
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
