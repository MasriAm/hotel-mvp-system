import { MaterialIcon } from "@/components/MaterialIcon";
import { guestShortName } from "@/lib/guest-display-name";
import type { RoomStaffRow } from "@/lib/rooms-queries";
import { CARD_SHELL, PAGE_SECTION_TITLE } from "@/lib/ui-classes";

function statusVisual(status: string): {
  icon: string;
  label: string;
  glass: string;
  iconColor: string;
} {
  const s = status.toLowerCase();
  if (s === "available") {
    return {
      icon: "check_circle",
      label: "Available",
      glass:
        "border-emerald-500 bg-emerald-400/35 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.55)] ring-emerald-600/25",
      iconColor: "text-emerald-800",
    };
  }
  if (s === "occupied") {
    return {
      icon: "person",
      label: "Occupied",
      glass:
        "border-blue-600 bg-blue-500/35 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.5)] ring-blue-700/25",
      iconColor: "text-blue-900",
    };
  }
  if (s === "cleaning") {
    return {
      icon: "cleaning_services",
      label: "Cleaning",
      glass:
        "border-sky-500 bg-sky-400/40 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.5)] ring-sky-600/30",
      iconColor: "text-sky-800",
    };
  }
  if (s === "maintenance") {
    return {
      icon: "build",
      label: "Maintenance",
      glass:
        "border-amber-500 bg-amber-400/40 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.5)] ring-amber-600/30",
      iconColor: "text-amber-900",
    };
  }
  return {
    icon: "help",
    label: status,
    glass:
      "border-gray-300/40 bg-gray-500/[0.1] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.45)] ring-gray-500/10",
    iconColor: "text-gray-500",
  };
}

const LEGEND = [
  { key: "available", label: "Available", icon: "check_circle" as const, swatch: "bg-emerald-500" },
  { key: "occupied", label: "Occupied", icon: "person" as const, swatch: "bg-blue-600" },
  { key: "maintenance", label: "Maintenance", icon: "build" as const, swatch: "bg-amber-500" },
  { key: "cleaning", label: "Cleaning", icon: "cleaning_services" as const, swatch: "bg-sky-500" },
];

/**
 * D1 - DESCRIBE: Collapsible responsive “visual floor plan” grid from live `RoomStaffRow` inventory.
 * D2 - DECIDE: Same status semantics as `DashboardRoomStatus`; hover reveals type + in-house guest when occupied.
 * D3 - DESIGN: Glassmorphism tiles, Material Rounded status glyphs, Grand Oryx teal section framing.
 */
export function DashboardFloorPlan({ rooms }: { rooms: RoomStaffRow[] }) {
  const sorted = [...rooms].sort((a, b) =>
    a.room_number.localeCompare(b.room_number, undefined, { numeric: true }),
  );

  return (
    <section className={`${CARD_SHELL} overflow-hidden p-0`}>
      <details open className="group/details">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 border-b border-gray-100/80 bg-gradient-to-r from-white/90 to-cyan-50/30 px-5 py-4 backdrop-blur-sm [&::-webkit-details-marker]:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-cyan-100 bg-white/80 shadow-sm">
              <MaterialIcon name="grid_view" className="!text-xl text-cyan-600" />
            </span>
            <div className="min-w-0">
              <h2 className={`${PAGE_SECTION_TITLE} mb-0`}>Live Floor Plan View</h2>
              <p className="mt-0.5 text-xs text-gray-500 sm:text-sm">
                At-a-glance inventory — hover a room for type and guest.
              </p>
            </div>
          </div>
          <MaterialIcon
            name="expand_more"
            className="!text-2xl shrink-0 text-cyan-600 transition group-open/details:rotate-180"
          />
        </summary>

        <div className="space-y-4 px-4 py-5 sm:px-6 sm:py-6">
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-[11px] font-medium text-gray-600 sm:text-xs">
            {LEGEND.map((item) => (
              <span key={item.key} className="inline-flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${item.swatch}`} aria-hidden />
                <MaterialIcon name={item.icon} className="!text-sm text-gray-500" />
                {item.label}
              </span>
            ))}
          </div>

          {sorted.length === 0 ? (
            <p className="text-sm text-gray-500">No rooms in the system yet.</p>
          ) : (
            <div className="max-h-[min(75vh,880px)] min-h-[12rem] overflow-auto rounded-2xl border border-gray-100/80 bg-gradient-to-b from-gray-50/50 to-white/30 p-3 shadow-inner sm:p-4">
              <div className="grid min-w-0 grid-cols-3 gap-2 sm:gap-2.5 md:grid-cols-6 lg:grid-cols-9">
                {sorted.map((r) => {
                  const v = statusVisual(r.status);
                  const showGuest =
                    r.status === "occupied" && r.occupantName && String(r.occupantName).trim() !== "";
                  const shortGuest = showGuest ? guestShortName(r.occupantName) : "";
                  const titleText = showGuest
                    ? `${r.room_type} · ${r.occupantName}`
                    : `${r.room_type} · ${v.label}`;
                  return (
                    <div
                      key={r.id}
                      title={titleText}
                      className={[
                        "group/fp relative flex min-h-[5.25rem] flex-col items-center justify-center gap-0.5 overflow-hidden rounded-xl border p-1.5 text-center shadow-[0_8px_32px_rgba(15,118,110,0.06)] backdrop-blur-md transition duration-200 sm:min-h-[5.5rem] sm:p-2",
                        "ring-1 ring-inset",
                        v.glass,
                        "hover:z-10 hover:scale-[1.02] hover:shadow-[0_12px_40px_rgba(15,118,110,0.12)]",
                      ].join(" ")}
                    >
                      <div className="flex min-h-[3.25rem] flex-col items-center justify-center transition duration-200 group-hover/fp:pointer-events-none group-hover/fp:opacity-0 group-hover/fp:scale-95 sm:min-h-[3.5rem]">
                        <span className="font-mono text-xs font-bold tabular-nums text-gray-900 sm:text-sm">
                          {r.room_number}
                        </span>
                        {showGuest && shortGuest ? (
                          <span className="text-english-name line-clamp-1 max-w-full px-0.5 text-[9px] font-semibold leading-tight text-blue-900 sm:text-[10px]">
                            {shortGuest}
                          </span>
                        ) : null}
                        <MaterialIcon
                          name={v.icon}
                          className={`!mt-0.5 !text-[15px] ${v.iconColor}`}
                          aria-label={v.label}
                        />
                      </div>
                      <div
                        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-white/75 px-1.5 py-1 text-center opacity-0 backdrop-blur-[2px] transition duration-200 group-hover/fp:pointer-events-auto group-hover/fp:opacity-100"
                        role="presentation"
                      >
                        <p className="line-clamp-2 text-[10px] font-semibold leading-tight text-gray-900 sm:text-[11px]">
                          {r.room_type}
                        </p>
                        {showGuest ? (
                          <p className="text-english-name line-clamp-2 text-[9px] leading-tight text-cyan-800 sm:text-[10px]">
                            {r.occupantName}
                          </p>
                        ) : (
                          <p className="text-[9px] text-gray-500 sm:text-[10px]">{v.label}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </details>
    </section>
  );
}
