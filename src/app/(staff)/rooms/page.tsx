import { QueryAlerts } from "@/components/QueryAlerts";
import {
  RoomCreateForm,
  RoomEditForm,
  RoomMaintenanceForm,
  RoomsTable,
} from "@/components/rooms/RoomForms";
import { getRoomById, getRooms } from "@/lib/rooms-queries";

type Search = {
  error?: string;
  saved?: string;
  edit?: string;
  deleted?: string;
  maintenance?: string;
  resolvedMaintenance?: string;
  logMaintenance?: string;
};

/**
 * D1 - DESCRIBE: Full rooms management view: add form, optional edit form, data table, and maintenance logger.
 * D2 - DECIDE: Front desk spends most time here; maintenance ties into the existing server action for the storyline.
 * D3 - DESIGN: Loads `getRooms()`; `edit` / `logMaintenance` query each load `getRoomById` for the respective form; surfaces flash messages from action redirects; page chrome is typography + spacing only.
 */
export default async function RoomsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const rooms = await getRooms();
  const editingId = params.edit ?? "";
  const editRoom = editingId ? await getRoomById(editingId) : null;
  const logMaintId = params.logMaintenance?.trim() ?? "";
  const lockedMaintenanceRoom = logMaintId
    ? await getRoomById(logMaintId)
    : null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
          Rooms
        </h1>
        <p className="mt-2 text-sm text-gray-500 md:text-base">
          Manage inventory. Room numbers must stay unique.
        </p>
      </div>

      <QueryAlerts
        error={params.error}
        saved={params.saved === "1"}
        deleted={params.deleted === "1"}
        maintenance={params.maintenance === "1"}
        resolvedMaintenance={params.resolvedMaintenance === "1"}
      />

      {editingId && !editRoom ? (
        <div
          className="rounded-2xl border border-amber-100 bg-white p-4 text-sm text-amber-900 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200"
          role="alert"
        >
          Room not found for edit.{" "}
          <a
            className="font-medium text-indigo-600 transition-all duration-200 hover:underline"
            href="/rooms"
          >
            Clear filter
          </a>
        </div>
      ) : null}

      {!editRoom ? <RoomCreateForm /> : <RoomEditForm room={editRoom} />}

      {params.logMaintenance && !lockedMaintenanceRoom ? (
        <div
          className="rounded-2xl border border-amber-100 bg-white p-4 text-sm text-amber-900 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200"
          role="alert"
        >
          That room could not be found for maintenance logging.{" "}
          <a
            className="font-medium text-indigo-600 transition-all duration-200 hover:underline"
            href="/rooms"
          >
            Clear filter
          </a>
        </div>
      ) : null}

      <section className="rounded-2xl border border-gray-100 bg-white p-6 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200 sm:p-8">
        <h2 className="text-lg font-semibold text-gray-900">All rooms</h2>
        <p className="mt-1 text-sm text-gray-500">
          Live inventory and nightly rates.
        </p>
        <div className="mt-6">
          <RoomsTable rooms={rooms} />
        </div>
      </section>

      <RoomMaintenanceForm
        rooms={rooms}
        lockedRoom={lockedMaintenanceRoom}
      />
    </div>
  );
}
