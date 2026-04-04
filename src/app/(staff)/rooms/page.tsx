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
};

/**
 * D1 - DESCRIBE: Full rooms management view: add form, optional edit form, data table, and maintenance logger.
 * D2 - DECIDE: Front desk spends most time here; maintenance ties into the existing server action for the storyline.
 * D3 - DESIGN: Loads `getRooms()`; `edit` query loads `getRoomById`; surfaces flash messages from action redirects.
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

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-white">Rooms</h1>
        <p className="mt-1 text-sm text-slate-400">
          Manage inventory. Room numbers must stay unique.
        </p>
      </div>

      <QueryAlerts
        error={params.error}
        saved={params.saved === "1"}
        deleted={params.deleted === "1"}
        maintenance={params.maintenance === "1"}
      />

      {editingId && !editRoom ? (
        <div
          className="rounded-md border border-amber-500/40 bg-amber-950/30 px-3 py-2 text-sm text-amber-100"
          role="alert"
        >
          Room not found for edit.{" "}
          <a className="underline" href="/rooms">
            Clear filter
          </a>
        </div>
      ) : null}

      {!editRoom ? <RoomCreateForm /> : <RoomEditForm room={editRoom} />}

      <div className="space-y-2">
        <h2 className="text-lg font-medium text-white">All rooms</h2>
        <RoomsTable rooms={rooms} />
      </div>

      <RoomMaintenanceForm rooms={rooms} />
    </div>
  );
}
