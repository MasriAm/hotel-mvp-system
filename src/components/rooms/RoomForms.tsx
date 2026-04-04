import {
  createRoomAction,
  deleteRoomAction,
  logMaintenanceAction,
  updateRoomAction,
} from "@/lib/rooms-actions";
import type { RoomRecord } from "@/lib/rooms-queries";

const inputClass =
  "rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-slate-100 outline-none focus:ring-2 focus:ring-sky-600";
const labelClass = "text-xs font-medium text-slate-400";

/**
 * D1 - DESCRIBE: Form to add a new room with number, type, rate, occupancy, and status fields.
 * D2 - DECIDE: Inventory entry must happen in-app so rates stay aligned with the booking calculator.
 * D3 - DESIGN: Posts to `createRoomAction`; uncontrolled inputs; Tailwind-only layout in a bordered card.
 */
export function RoomCreateForm() {
  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900/40 p-4">
      <h2 className="mb-3 text-base font-semibold text-white">Add room</h2>
      <form action={createRoomAction} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-1">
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
        <div className="flex flex-col gap-1">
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
        <div className="flex flex-col gap-1">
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
        <div className="flex flex-col gap-1">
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
        <div className="flex flex-col gap-1">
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
        <div className="flex flex-col gap-1">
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
        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className={labelClass} htmlFor="new-notes">
            Notes
          </label>
          <input className={inputClass} id="new-notes" name="notes" />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            className="rounded-md bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500"
          >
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
 * D3 - DESIGN: Posts to `updateRoomAction`; receives `RoomRecord` from the server page loader.
 */
export function RoomEditForm({ room }: { room: RoomRecord }) {
  return (
    <section className="rounded-lg border border-sky-900/60 bg-sky-950/20 p-4">
      <h2 className="mb-3 text-base font-semibold text-sky-100">
        Edit room {room.room_number}
      </h2>
      <form action={updateRoomAction} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <input type="hidden" name="id" value={room.id} />
        <div className="flex flex-col gap-1">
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
        <div className="flex flex-col gap-1">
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
        <div className="flex flex-col gap-1">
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
        <div className="flex flex-col gap-1">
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
        <div className="flex flex-col gap-1">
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
        <div className="flex flex-col gap-1">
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
        <div className="flex flex-col gap-1 sm:col-span-2">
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
        <div className="flex items-end gap-2">
          <button
            type="submit"
            className="rounded-md bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500"
          >
            Save changes
          </button>
          <a
            className="text-sm text-slate-400 hover:text-slate-200"
            href="/rooms"
          >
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
 * D3 - DESIGN: Receives `rooms` array; each row is a mini-form with hidden `id`; edit link adds `?edit=` for the server page.
 */
export function RoomsTable({ rooms }: { rooms: RoomRecord[] }) {
  if (rooms.length === 0) {
    return (
      <p className="text-sm text-slate-400">No rooms yet. Add one above.</p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-800">
      <table className="min-w-full text-left text-sm text-slate-200">
        <thead className="bg-slate-900/80 text-xs uppercase text-slate-400">
          <tr>
            <th className="px-3 py-2">#</th>
            <th className="px-3 py-2">Type</th>
            <th className="px-3 py-2">Status</th>
            <th className="px-3 py-2">Floor</th>
            <th className="px-3 py-2">Rate</th>
            <th className="px-3 py-2">Max</th>
            <th className="px-3 py-2">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rooms.map((r) => (
            <tr key={r.id} className="border-t border-slate-800">
              <td className="px-3 py-2 font-medium">{r.room_number}</td>
              <td className="px-3 py-2">{r.room_type}</td>
              <td className="px-3 py-2">{r.status}</td>
              <td className="px-3 py-2">{r.floor ?? "—"}</td>
              <td className="px-3 py-2">{Number(r.nightly_rate).toFixed(2)}</td>
              <td className="px-3 py-2">{r.max_occupancy}</td>
              <td className="px-3 py-2">
                <div className="flex flex-wrap gap-2">
                  <a
                    className="text-sky-400 hover:underline"
                    href={`/rooms?edit=${encodeURIComponent(r.id)}`}
                  >
                    Edit
                  </a>
                  <form action={deleteRoomAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <button
                      type="submit"
                      className="text-red-400 hover:underline"
                    >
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
 * D1 - DESCRIBE: Room picker plus `reason`, date range, and `status` for `maintenance_logs` (matches live Supabase columns).
 * D2 - DECIDE: Operations need scheduled maintenance with `start_date` / optional `end_date`, not a single free-text description field.
 * D3 - DESIGN: Posts `roomId`, `reason`, `start_date`, `end_date`, `status` to `logMaintenanceAction`; default start date is today.
 */
export function RoomMaintenanceForm({ rooms }: { rooms: RoomRecord[] }) {
  const today = new Date().toISOString().slice(0, 10);

  return (
    <section className="rounded-lg border border-amber-900/50 bg-amber-950/20 p-4">
      <h2 className="mb-3 text-base font-semibold text-amber-100">
        Log maintenance
      </h2>
      <p className="mb-3 text-sm text-amber-100/80">
        Select a room, enter a reason, and dates. The room will be marked
        unavailable for new bookings.
      </p>
      <form
        action={logMaintenanceAction}
        className="grid max-w-2xl gap-3 sm:grid-cols-2"
      >
        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className={labelClass} htmlFor="maint-roomId">
            Room
          </label>
          <select
            className={inputClass}
            id="maint-roomId"
            name="roomId"
            required
            defaultValue=""
          >
            <option value="" disabled>
              Select a room
            </option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.room_number} ({r.status})
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className={labelClass} htmlFor="maint-reason">
            Reason
          </label>
          <textarea
            className={`${inputClass} min-h-[88px]`}
            id="maint-reason"
            name="reason"
            required
            placeholder="e.g. AC repair, broken lock"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className={labelClass} htmlFor="maint-start_date">
            Start date
          </label>
          <input
            className={inputClass}
            id="maint-start_date"
            name="start_date"
            type="date"
            required
            defaultValue={today}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className={labelClass} htmlFor="maint-end_date">
            End date (optional)
          </label>
          <input
            className={inputClass}
            id="maint-end_date"
            name="end_date"
            type="date"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className={labelClass} htmlFor="maint-status">
            Status
          </label>
          <select
            className={inputClass}
            id="maint-status"
            name="status"
            defaultValue="in_progress"
          >
            <option value="in_progress">in_progress</option>
            <option value="completed">completed</option>
            <option value="cancelled">cancelled</option>
          </select>
        </div>
        <div className="flex items-end sm:col-span-2">
          <button
            type="submit"
            className="rounded-md bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-500"
          >
            Log maintenance
          </button>
        </div>
      </form>
    </section>
  );
}
