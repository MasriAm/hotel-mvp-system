import Link from "next/link";
import { VipGoldBadge } from "@/components/guests/VipGoldBadge";
import { MaterialIcon } from "@/components/MaterialIcon";
import {
  createRoomAction,
  logMaintenanceAction,
  resolveMaintenanceAction,
  updateRoomAction,
} from "@/lib/rooms-actions";
import { RoomRowActions } from "@/components/rooms/RoomRowActions";
import {
  formatMoney,
  withStaffCurrencyQuery,
  type StaffCurrency,
} from "@/lib/currency-utils";
import {
  formatMaintenanceDurationDays,
  type MaintenanceHistoryRow,
  type RoomRecord,
  type RoomStaffRow,
} from "@/lib/rooms-queries";
import {
  ACTION_CANCEL,
  BTN_PRIMARY_CYAN,
  BTN_PRIMARY_EMERALD,
  CARD_SHELL,
  INPUT_FIELD,
  TABLE_BODY_ROW,
  TABLE_HEADER_TH,
} from "@/lib/ui-classes";

const inputClass = INPUT_FIELD;
const labelClass = "text-xs font-medium text-gray-600";
const cardClass = `${CARD_SHELL} p-6 transition-all duration-200 sm:p-8`;
const btnPrimary = BTN_PRIMARY_CYAN;
/** Primary resolve CTA in the maintenance card (not the All Rooms table). */
const btnResolveMaintenance = BTN_PRIMARY_EMERALD;

/**
 * D1 - DESCRIBE: Maps a room status string to Tailwind pill classes for the rooms table (visual only).
 * D2 - DECIDE: Color-coded occupancy/maintenance is faster to scan than plain text during demos.
 * D3 - DESIGN: Normalizes with `toLowerCase()`; falls back to neutral gray for unknown values.
 */
function RoomStatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  const styles: Record<string, string> = {
    available: "border border-emerald-200 bg-emerald-50 text-emerald-800",
    occupied: "border border-blue-200 bg-blue-50 text-blue-800",
    maintenance: "border border-amber-200 bg-amber-50 text-amber-800",
    cleaning: "border border-slate-200 bg-slate-50 text-slate-800",
  };
  const cls =
    styles[s] ?? "border border-gray-200 bg-gray-50 text-gray-700";
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-medium capitalize ${cls}`}
    >
      {status}
    </span>
  );
}

/**
 * D1 - DESCRIBE: Form to add a new room with number, type, rate, occupancy, and status fields.
 * D2 - DECIDE: Inventory entry must happen in-app so rates stay aligned with the booking calculator.
 * D3 - DESIGN: Posts to `createRoomAction`; uncontrolled inputs inside white bento card; primary CTA slate-900.
 */
export function RoomCreateForm() {
  return (
    <section className={cardClass}>
      <h2 className="mb-6 text-lg font-semibold text-gray-900">Add room</h2>
      <form action={createRoomAction} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-2">
          <label className={labelClass} htmlFor="new-room_number">
            Room number
          </label>
          <input
            className={inputClass}
            id="new-room_number"
            name="room_number"
            required
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className={labelClass} htmlFor="new-room_type">
            Type
          </label>
          <select
            className={inputClass}
            id="new-room_type"
            name="room_type"
            defaultValue="single"
          >
            <option value="single">Single</option>
            <option value="double">Double</option>
            <option value="suite">Suite</option>
            <option value="deluxe">Deluxe</option>
            <option value="standard">Standard</option>
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label className={labelClass} htmlFor="new-floor">
            Floor
          </label>
          <input
            className={inputClass}
            id="new-floor"
            name="floor"
            type="number"
            placeholder="optional"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className={labelClass} htmlFor="new-status">
            Status
          </label>
          <select
            className={inputClass}
            id="new-status"
            name="status"
            defaultValue="available"
          >
            <option value="available">available</option>
            <option value="occupied">occupied</option>
            <option value="maintenance">maintenance</option>
            <option value="cleaning">cleaning</option>
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label className={labelClass} htmlFor="new-nightly_rate">
            Nightly rate
          </label>
          <input
            className={inputClass}
            id="new-nightly_rate"
            name="nightly_rate"
            type="number"
            step="0.01"
            min="0"
            required
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className={labelClass} htmlFor="new-max_occupancy">
            Max occupancy
          </label>
          <input
            className={inputClass}
            id="new-max_occupancy"
            name="max_occupancy"
            type="number"
            min="1"
            defaultValue={2}
            required
          />
        </div>
        <div className="flex flex-col gap-2 sm:col-span-2">
          <label className={labelClass} htmlFor="new-notes">
            Notes
          </label>
          <input className={inputClass} id="new-notes" name="notes" />
        </div>
        <div className="flex items-end">
          <button type="submit" className={BTN_PRIMARY_EMERALD}>
            Add room
          </button>
        </div>
      </form>
    </section>
  );
}

/**
 * D1 - DESCRIBE: Pre-filled form to update an existing room row identified by hidden `id`.
 * D2 - DECIDE: Staff must correct typos in room numbers or change status when housekeeping finishes cleaning.
 * D3 - DESIGN: Posts to `updateRoomAction`; left accent border distinguishes edit mode; same input system as create.
 */
export function RoomEditForm({
  room,
  currency,
}: {
  room: RoomRecord;
  currency: StaffCurrency;
}) {
  return (
    <section
      className={`${cardClass} border-l-4 border-l-cyan-500`}
    >
      <h2 className="mb-6 text-lg font-semibold text-gray-900">
        Edit room {room.room_number}
      </h2>
      <form action={updateRoomAction} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <input type="hidden" name="id" value={room.id} />
        <div className="flex flex-col gap-2">
          <label className={labelClass} htmlFor="edit-room_number">
            Room number
          </label>
          <input
            className={inputClass}
            id="edit-room_number"
            name="room_number"
            required
            defaultValue={room.room_number}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className={labelClass} htmlFor="edit-room_type">
            Type
          </label>
          <select
            className={inputClass}
            id="edit-room_type"
            name="room_type"
            defaultValue={room.room_type}
          >
            <option value="single">Single</option>
            <option value="double">Double</option>
            <option value="suite">Suite</option>
            <option value="deluxe">Deluxe</option>
            <option value="standard">Standard</option>
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label className={labelClass} htmlFor="edit-floor">
            Floor
          </label>
          <input
            className={inputClass}
            id="edit-floor"
            name="floor"
            type="number"
            defaultValue={room.floor ?? ""}
            placeholder="optional"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className={labelClass} htmlFor="edit-status">
            Status
          </label>
          <select
            className={inputClass}
            id="edit-status"
            name="status"
            defaultValue={room.status}
          >
            <option value="available">available</option>
            <option value="occupied">occupied</option>
            <option value="maintenance">maintenance</option>
            <option value="cleaning">cleaning</option>
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label className={labelClass} htmlFor="edit-nightly_rate">
            Nightly rate
          </label>
          <input
            className={inputClass}
            id="edit-nightly_rate"
            name="nightly_rate"
            type="number"
            step="0.01"
            min="0"
            required
            defaultValue={Number(room.nightly_rate)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className={labelClass} htmlFor="edit-max_occupancy">
            Max occupancy
          </label>
          <input
            className={inputClass}
            id="edit-max_occupancy"
            name="max_occupancy"
            type="number"
            min="1"
            required
            defaultValue={room.max_occupancy}
          />
        </div>
        <div className="flex flex-col gap-2 sm:col-span-2">
          <label className={labelClass} htmlFor="edit-notes">
            Notes
          </label>
          <input
            className={inputClass}
            id="edit-notes"
            name="notes"
            defaultValue={room.notes ?? ""}
          />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <button type="submit" className={btnPrimary}>
            Save changes
          </button>
          <a
            className={`${ACTION_CANCEL} py-2.5`}
            href={withStaffCurrencyQuery("/rooms", currency)}
          >
            Cancel
          </a>
        </div>
      </form>
    </section>
  );
}

/**
 * D1 - DESCRIBE: Table listing all rooms; row actions use `RoomRowActions` (modal maintenance + soft refresh).
 * D2 - DECIDE: Staff must see status at a glance and remove stray test rooms without leaving the page flow.
 * D3 - DESIGN: Receives `rooms` array; header row uses gray-50 + uppercase labels; row dividers `border-gray-50`; status as pills.
 */
export function RoomsTable({
  rooms,
  currency,
}: {
  rooms: RoomStaffRow[];
  currency: StaffCurrency;
}) {
  if (rooms.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-gray-200 bg-gray-50/50 px-6 py-14 text-center">
        <div className="rounded-2xl bg-white p-4 text-gray-300 shadow-[0_8px_30px_rgb(0,0,0,0.04)] ring-1 ring-gray-900/5">
          <svg
            className="h-10 w-10"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
            />
          </svg>
        </div>
        <p className="text-sm font-medium text-gray-700">No rooms yet</p>
        <p className="max-w-xs text-xs text-gray-500">
          Create a room above to start tracking inventory and rates.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-100 ring-1 ring-gray-900/5">
      <table className="min-w-full text-left text-sm text-gray-800">
        <thead className="bg-gray-50">
          <tr>
            <th className={TABLE_HEADER_TH}>Room</th>
            <th className={TABLE_HEADER_TH}>Type</th>
            <th className={TABLE_HEADER_TH}>Status</th>
            <th className={TABLE_HEADER_TH}>Guest</th>
            <th className={TABLE_HEADER_TH}>Floor</th>
            <th className={TABLE_HEADER_TH}>Rate</th>
            <th className={TABLE_HEADER_TH}>Max</th>
            <th className={TABLE_HEADER_TH}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {rooms.map((r) => (
            <tr
              key={r.id}
              className={`${TABLE_BODY_ROW} last:border-b-0`}
            >
              <td className="px-4 py-3 font-medium text-gray-900">
                {r.room_number}
              </td>
              <td className="px-4 py-3 capitalize text-gray-700">{r.room_type}</td>
              <td className="px-4 py-3">
                <RoomStatusBadge status={r.status} />
              </td>
              <td className="px-4 py-3 text-gray-700">
                {r.occupantGuestId && r.occupantName ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      className="font-medium text-cyan-700 transition-all duration-200 hover:text-cyan-900 hover:underline"
                      href={withStaffCurrencyQuery(
                        `/guests/${encodeURIComponent(r.occupantGuestId)}`,
                        currency,
                      )}
                    >
                      {r.occupantName}
                    </Link>
                    {r.occupantIsVip ? <VipGoldBadge /> : null}
                    {r.occupantCompletedStaysCount != null &&
                    r.occupantCompletedStaysCount > 1 ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-800 shadow-sm ring-1 ring-violet-100/80"
                        title="More than one completed stay"
                      >
                        <MaterialIcon
                          name="replay"
                          className="!text-xl text-violet-700"
                          aria-hidden
                        />
                        Returning guest
                      </span>
                    ) : null}
                  </div>
                ) : (
                  <span className="text-gray-400">—</span>
                )}
              </td>
              <td className="px-4 py-3 text-gray-600">{r.floor ?? "—"}</td>
              <td className="px-4 py-3 tabular-nums text-gray-700">
                {formatMoney(Number(r.nightly_rate), currency)}
              </td>
              <td className="px-4 py-3 tabular-nums text-gray-700">
                {r.max_occupancy}
              </td>
              <td className="px-4 py-3">
                <RoomRowActions
                  roomId={r.id}
                  roomNumber={r.room_number}
                  status={r.status}
                  currency={currency}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * D1 - DESCRIBE: Either logs new `maintenance_logs` via `logMaintenanceAction` or closes an open ticket via `resolveMaintenanceAction` when the room is already `maintenance`.
 * D2 - DECIDE: No duplicate “log” while a room is offline; resolve path syncs logs + inventory in one RPC-backed transaction.
 * D3 - DESIGN: Bento card; `lockedRoom` in maintenance shows emerald resolve CTA only; picker excludes maintenance rows; read-only room number when filtered by `?logMaintenance=`.
 */
export function RoomMaintenanceForm({
  rooms,
  lockedRoom,
}: {
  rooms: RoomRecord[];
  lockedRoom?: RoomRecord | null;
}) {
  const showPicker = !lockedRoom;
  const roomsEligibleForNewLog = rooms.filter((r) => r.status !== "maintenance");

  if (lockedRoom?.status === "maintenance") {
    return (
      <section className={cardClass}>
        <h2 className="mb-2 text-lg font-semibold text-gray-900">
          Resolve maintenance
        </h2>
        <p className="mb-6 text-sm text-gray-500">
          Work is finished on room {lockedRoom.room_number}. Close this ticket
          to return the room to inventory and complete the maintenance log.
        </p>
        <form
          action={resolveMaintenanceAction.bind(null, lockedRoom.id)}
          className="flex max-w-2xl flex-col gap-5"
        >
          <div>
            <button type="submit" className={btnResolveMaintenance}>
              Resolve maintenance
            </button>
          </div>
        </form>
      </section>
    );
  }

  return (
    <section className={cardClass}>
      <h2 className="mb-2 text-lg font-semibold text-gray-900">Log maintenance</h2>
      <p className="mb-6 text-sm text-gray-500">
        {showPicker
          ? "Choose a room, describe the issue, and optionally when work should finish. The room is marked unavailable for new bookings; today is recorded as the start date automatically."
          : "Describe the issue and optionally when work should finish. Today is recorded as the start date automatically."}
      </p>
      {roomsEligibleForNewLog.length === 0 ? (
        <p className="text-sm text-gray-500">
          No rooms are available for a new maintenance log (all rooms are either
          in maintenance or the list is empty).
        </p>
      ) : (
        <form action={logMaintenanceAction} className="flex max-w-2xl flex-col gap-5">
          <div className="flex flex-col gap-2">
            <span className={labelClass}>Room number</span>
            {lockedRoom ? (
              <>
                <input type="hidden" name="roomId" value={lockedRoom.id} />
                <div
                  className={`${inputClass} cursor-default bg-gray-100/90 text-gray-800`}
                  role="status"
                  aria-label={`Room number ${lockedRoom.room_number}`}
                >
                  {lockedRoom.room_number}
                </div>
              </>
            ) : (
              <select
                className={`${inputClass} cursor-pointer`}
                id="maint-roomId"
                name="roomId"
                required
                defaultValue=""
              >
                <option value="" disabled>
                  Select room number
                </option>
                {roomsEligibleForNewLog.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.room_number}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <label className={labelClass} htmlFor="maint-reason">
              Reason
            </label>
            <textarea
              className={`${inputClass} min-h-[160px] resize-y`}
              id="maint-reason"
              name="reason"
              required
              placeholder="e.g. Plumbing leak in bathroom"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className={labelClass} htmlFor="maint-end_date">
              Estimated Completion Date (Optional)
            </label>
            <input
              className={inputClass}
              id="maint-end_date"
              name="end_date"
              type="date"
            />
          </div>
          <div>
            <button type="submit" className={btnPrimary}>
              Log maintenance
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

/**
 * D1 - DESCRIBE: Read-only table of past maintenance tickets with inclusive calendar duration per row.
 * D2 - DECIDE: Open logs use today as the end so “in progress” duration is visible without extra state.
 * D3 - DESIGN: Newest-first; `formatMaintenanceDurationDays` keeps copy consistent with the brief (“X Days”).
 */
export function MaintenanceHistoryTable({
  logs,
}: {
  logs: MaintenanceHistoryRow[];
}) {
  if (logs.length === 0) {
    return (
      <section className={cardClass}>
        <h2 className="mb-2 text-lg font-semibold text-gray-900">
          Maintenance history
        </h2>
        <p className="text-sm text-gray-500">
          No maintenance logs yet. When you log work on a room, completed entries
          appear here with duration.
        </p>
      </section>
    );
  }

  return (
    <section className={cardClass}>
      <h2 className="mb-2 text-lg font-semibold text-gray-900">
        Maintenance history
      </h2>
      <p className="mb-6 text-sm text-gray-500">
        Past tickets and how long each stayed open (calendar days).
      </p>
      <div className="overflow-x-auto rounded-xl border border-gray-100 ring-1 ring-gray-900/5">
        <table className="min-w-full text-left text-sm text-gray-800">
          <thead className="bg-gray-50">
            <tr>
              <th className={TABLE_HEADER_TH}>Room</th>
              <th className={TABLE_HEADER_TH}>Reason</th>
              <th className={TABLE_HEADER_TH}>Start</th>
              <th className={TABLE_HEADER_TH}>End</th>
              <th className={TABLE_HEADER_TH}>Status</th>
              <th className={TABLE_HEADER_TH}>Duration</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr
                key={log.id}
                className={`${TABLE_BODY_ROW} last:border-b-0`}
              >
                <td className="px-4 py-3 font-medium tabular-nums text-gray-900">
                  {log.room_number}
                </td>
                <td className="max-w-xs px-4 py-3 text-gray-700">
                  {log.reason}
                </td>
                <td className="px-4 py-3 tabular-nums text-gray-600">
                  {log.start_date}
                </td>
                <td className="px-4 py-3 tabular-nums text-gray-600">
                  {log.end_date ?? (
                    <span className="font-medium text-amber-800">In progress</span>
                  )}
                </td>
                <td className="px-4 py-3 capitalize text-gray-700">
                  {log.log_status.replace(/_/g, " ")}
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-gray-800">
                    {formatMaintenanceDurationDays(
                      log.start_date,
                      log.end_date,
                    )}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
