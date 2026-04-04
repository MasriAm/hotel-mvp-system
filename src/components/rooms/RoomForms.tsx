import {
  createRoomAction,
  deleteRoomAction,
  logMaintenanceAction,
  resolveMaintenanceAction,
  updateRoomAction,
} from "@/lib/rooms-actions";
import type { RoomRecord } from "@/lib/rooms-queries";

const inputClass =
  "w-full rounded-xl border-0 bg-gray-50 px-3 py-2.5 text-sm text-gray-900 outline-none ring-1 ring-transparent transition-all duration-200 placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-indigo-600";
const labelClass = "text-xs font-medium text-gray-600";
const cardClass =
  "rounded-2xl border border-gray-100 bg-white p-6 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200 sm:p-8";
const btnPrimary =
  "rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all duration-200 hover:bg-slate-800 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2";
const linkMuted =
  "text-sm font-medium text-indigo-600 transition-all duration-200 hover:text-indigo-800 hover:underline";
const linkDanger =
  "text-sm font-medium text-red-600 transition-all duration-200 hover:text-red-800 hover:underline";
const btnResolveMaintenance =
  "rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all duration-200 hover:bg-emerald-700 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2";

/**
 * D1 - DESCRIBE: Maps a room status string to Tailwind pill classes for the rooms table (visual only).
 * D2 - DECIDE: Color-coded occupancy/maintenance is faster to scan than plain text during demos.
 * D3 - DESIGN: Normalizes with `toLowerCase()`; falls back to neutral gray for unknown values.
 */
function RoomStatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  const styles: Record<string, string> = {
    available:
      "border border-green-200 bg-green-50 text-green-800",
    occupied: "border border-red-200 bg-red-50 text-red-800",
    maintenance:
      "border border-yellow-200 bg-yellow-50 text-yellow-800",
    cleaning: "border border-blue-200 bg-blue-50 text-blue-800",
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
          <button type="submit" className={btnPrimary}>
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
export function RoomEditForm({ room }: { room: RoomRecord }) {
  return (
    <section
      className={`${cardClass} border-l-4 border-l-indigo-500`}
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
          <a className={`${linkMuted} py-2.5`} href="/rooms">
            Cancel
          </a>
        </div>
      </form>
    </section>
  );
}

/**
 * D1 - DESCRIBE: Table listing all rooms with a per-row delete control bound to `deleteRoomAction`.
 * D2 - DECIDE: Staff must see status at a glance and remove stray test rooms without leaving the page flow.
 * D3 - DESIGN: Receives `rooms` array; header row uses gray-50 + uppercase labels; row dividers `border-gray-50`; status as pills.
 */
export function RoomsTable({ rooms }: { rooms: RoomRecord[] }) {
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
        <thead className="bg-gray-50/80">
          <tr>
            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
              #
            </th>
            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
              Type
            </th>
            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
              Status
            </th>
            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
              Floor
            </th>
            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
              Rate
            </th>
            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
              Max
            </th>
            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {rooms.map((r) => (
            <tr
              key={r.id}
              className="border-b border-gray-50 transition-all duration-200 last:border-b-0 hover:bg-gray-50/80"
            >
              <td className="px-4 py-3 font-medium text-gray-900">
                {r.room_number}
              </td>
              <td className="px-4 py-3 capitalize text-gray-700">{r.room_type}</td>
              <td className="px-4 py-3">
                <RoomStatusBadge status={r.status} />
              </td>
              <td className="px-4 py-3 text-gray-600">{r.floor ?? "—"}</td>
              <td className="px-4 py-3 tabular-nums text-gray-700">
                {Number(r.nightly_rate).toFixed(2)}
              </td>
              <td className="px-4 py-3 tabular-nums text-gray-700">
                {r.max_occupancy}
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    className={linkMuted}
                    href={`/rooms?edit=${encodeURIComponent(r.id)}`}
                  >
                    Edit
                  </a>
                  {r.status === "maintenance" ? (
                    <form
                      action={resolveMaintenanceAction.bind(null, r.id)}
                      className="inline"
                    >
                      <button type="submit" className={btnResolveMaintenance}>
                        Resolve maintenance
                      </button>
                    </form>
                  ) : (
                    <a
                      className={linkMuted}
                      href={`/rooms?logMaintenance=${encodeURIComponent(r.id)}`}
                    >
                      Log maintenance
                    </a>
                  )}
                  <form action={deleteRoomAction} className="inline">
                    <input type="hidden" name="id" value={r.id} />
                    <button type="submit" className={linkDanger}>
                      Delete
                    </button>
                  </form>
                </div>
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
