import { DownloadCsvButton } from "@/components/DownloadCsvButton";
import { QueryAlerts } from "@/components/QueryAlerts";
import {
  MaintenanceHistoryTable,
  RoomCreateForm,
  RoomEditForm,
  RoomMaintenanceForm,
  RoomsTable,
} from "@/components/rooms/RoomForms";
import { getStaffCurrency } from "@/lib/currency-server";
import { exportRoomsCsvAction } from "@/lib/registry-export-actions";
import {
  getMaintenanceLogsHistory,
  getRoomById,
  getRoomsForStaffTable,
} from "@/lib/rooms-queries";
import { CARD_SHELL } from "@/lib/ui-classes";

/** Next.js may pass repeated keys as `string[]`; normalize for stable `getRoomById` lookups. */
function firstSearchParam(
  v: string | string[] | undefined,
): string | undefined {
  if (v === undefined) return undefined;
  return Array.isArray(v) ? v[0] : v;
}

export const dynamic = "force-dynamic";

type Search = {
  error?: string | string[];
  saved?: string | string[];
  edit?: string | string[];
  deleted?: string | string[];
  maintenance?: string | string[];
  resolvedMaintenance?: string | string[];
  logMaintenance?: string | string[];
  bookDate?: string | string[];
};

/**
 * D1 - DESCRIBE: Full rooms management view: add form, optional edit form, data table, and maintenance logger.
 * D2 - DECIDE: Front desk spends most time here; maintenance ties into the existing server action for the storyline.
 * D3 - DESIGN: Loads `getRoomsForStaffTable()`; optional `bookDate` shows booking intent; `edit` / `logMaintenance` query each load `getRoomById`; flash messages from action redirects.
 */
export default async function RoomsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const bookDateRaw = firstSearchParam(params.bookDate);
  const editingId = firstSearchParam(params.edit) ?? "";
  const logMaintId = (firstSearchParam(params.logMaintenance) ?? "").trim();

  const [rooms, currency, maintenanceLogs, roomsCsv] = await Promise.all([
    getRoomsForStaffTable(),
    getStaffCurrency(),
    getMaintenanceLogsHistory(),
    exportRoomsCsvAction(),
  ]);
  const stamp = new Date().toISOString().slice(0, 10);
  const roomsFilename = `rooms-${stamp}.csv`;
  const bookDate =
    typeof bookDateRaw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(bookDateRaw)
      ? bookDateRaw
      : "";
  const editRoom = editingId ? await getRoomById(editingId) : null;
  const lockedMaintenanceRoom = logMaintId
    ? await getRoomById(logMaintId)
    : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">
            Inventory
          </p>
          <h1 className="mt-1">Rooms</h1>
          <p className="mt-2 text-sm text-gray-500 md:text-base">
            Manage inventory. Room numbers must stay unique.
          </p>
        </div>
        <DownloadCsvButton
          filename={roomsFilename}
          headers={roomsCsv.headers}
          rows={roomsCsv.rows}
          label="Download CSV"
        />
      </div>

      <QueryAlerts
        error={firstSearchParam(params.error)}
        saved={firstSearchParam(params.saved) === "1"}
        deleted={firstSearchParam(params.deleted) === "1"}
        maintenance={firstSearchParam(params.maintenance) === "1"}
        resolvedMaintenance={
          firstSearchParam(params.resolvedMaintenance) === "1"
        }
      />

      {bookDate ? (
        <div
          className="rounded-2xl border border-cyan-100 bg-white p-4 text-sm text-cyan-900 ring-1 ring-gray-900/5 shadow-sm"
          role="status"
        >
          <span className="font-semibold">Booking intent:</span>{" "}
          <span className="tabular-nums">{bookDate}</span>. Select an available
          room and coordinate check-in with reception.
        </div>
      ) : null}

      {editingId && !editRoom ? (
        <div
          className="rounded-2xl border border-amber-100 bg-white p-4 text-sm text-amber-900 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200"
          role="alert"
        >
          Room not found for edit.{" "}
          <a
            className="font-medium text-cyan-700 transition-all duration-200 hover:underline"
            href="/rooms"
          >
            Clear filter
          </a>
        </div>
      ) : null}

      {!editRoom ? (
        <RoomCreateForm />
      ) : (
        <RoomEditForm room={editRoom} currency={currency} />
      )}

      {logMaintId && !lockedMaintenanceRoom ? (
        <div
          className="rounded-2xl border border-amber-100 bg-white p-4 text-sm text-amber-900 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200"
          role="alert"
        >
          That room could not be found for maintenance logging.{" "}
          <a
            className="font-medium text-cyan-700 transition-all duration-200 hover:underline"
            href="/rooms"
          >
            Clear filter
          </a>
        </div>
      ) : null}

      <section className={`${CARD_SHELL} p-6 sm:p-8`}>
        <h2 className="text-lg font-semibold text-gray-900">All rooms</h2>
        <p className="mt-1 text-sm text-gray-500">
          Live inventory and nightly rates.
        </p>
        <div className="mt-6">
          <RoomsTable rooms={rooms} currency={currency} />
        </div>
      </section>

      <MaintenanceHistoryTable logs={maintenanceLogs} />

      <RoomMaintenanceForm
        rooms={rooms}
        lockedRoom={lockedMaintenanceRoom}
      />
    </div>
  );
}
