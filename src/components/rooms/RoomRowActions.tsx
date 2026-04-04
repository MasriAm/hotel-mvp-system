"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { MaterialIcon } from "@/components/MaterialIcon";
import {
  deleteRoomAction,
  submitMaintenanceLogAction,
  submitResolveMaintenanceAction,
} from "@/lib/rooms-actions";
import type { StaffCurrency } from "@/lib/currency-utils";
import { withStaffCurrencyQuery } from "@/lib/currency-utils";
import {
  ACTION_DELETE,
  ACTION_EDIT,
  ACTION_LOG,
  ACTION_RESOLVE,
  BTN_PRIMARY_CYAN,
  INPUT_FIELD,
} from "@/lib/ui-classes";

const inputClass = INPUT_FIELD;
const labelClass = "text-xs font-medium text-gray-600";

/**
 * D1 - DESCRIBE: Per-row room actions with `Link` (`scroll={false}`) and modal maintenance logging to avoid full navigations.
 * D2 - DECIDE: `submitMaintenanceLogAction` / `submitResolveMaintenanceAction` return JSON so `router.refresh()` runs without `redirect()` jumps.
 * D3 - DESIGN: Modal mirrors `RoomMaintenanceForm` fields; resolve uses `useTransition` for pending affordance.
 */
export function RoomRowActions({
  roomId,
  roomNumber,
  status,
  currency,
}: {
  roomId: string;
  roomNumber: string;
  status: string;
  currency: StaffCurrency;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function refreshInPlace() {
    router.refresh();
  }

  function resolveClick() {
    startTransition(async () => {
      setError(null);
      const r = await submitResolveMaintenanceAction(roomId);
      if (!r.ok) {
        setError(r.error ?? "Could not resolve.");
        return;
      }
      refreshInPlace();
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/*
        Full document navigation: client <Link> to the same route with new ?edit=
        can skip re-running the server component in the App Router; <a> guarantees
        a fresh RSC load so the edit form always appears.
      */}
      <a
        className={ACTION_EDIT}
        href={withStaffCurrencyQuery(
          `/rooms?edit=${encodeURIComponent(roomId)}`,
          currency,
        )}
      >
        Edit
      </a>
      {status === "maintenance" ? (
        <button
          type="button"
          className={ACTION_RESOLVE}
          disabled={pending}
          onClick={resolveClick}
        >
          {pending ? "…" : "Resolve"}
        </button>
      ) : (
        <button
          type="button"
          className={ACTION_LOG}
          onClick={() => {
            setError(null);
            setOpen(true);
          }}
        >
          Log maintenance
        </button>
      )}
      <form action={deleteRoomAction} className="inline-flex items-center">
        <input type="hidden" name="id" value={roomId} />
        <button type="submit" className={ACTION_DELETE}>
          Delete
        </button>
      </form>

      {open ? (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-gray-900/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="maint-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-6 shadow-2xl ring-1 ring-gray-900/5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="maint-modal-title"
                  className="text-lg font-semibold text-gray-900"
                >
                  Log maintenance
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Room <span className="font-mono font-medium">{roomNumber}</span>
                </p>
              </div>
              <button
                type="button"
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                onClick={() => setOpen(false)}
                aria-label="Close"
              >
                <MaterialIcon name="close" className="!text-xl" />
              </button>
            </div>
            <form
              className="mt-6 flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                startTransition(async () => {
                  setError(null);
                  const r = await submitMaintenanceLogAction(fd);
                  if (!r.ok) {
                    setError(r.error ?? "Could not log maintenance.");
                    return;
                  }
                  toast.success("Maintenance logged", {
                    description: "Grand Oryx — room marked unavailable for new bookings.",
                  });
                  setOpen(false);
                  refreshInPlace();
                });
              }}
            >
              <input type="hidden" name="roomId" value={roomId} />
              <div className="flex flex-col gap-2">
                <label className={labelClass} htmlFor={`reason-${roomId}`}>
                  Reason
                </label>
                <textarea
                  id={`reason-${roomId}`}
                  name="reason"
                  required
                  className={`${inputClass} min-h-[120px] resize-y`}
                  placeholder="e.g. Plumbing leak in bathroom"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className={labelClass} htmlFor={`end-${roomId}`}>
                  Estimated completion (optional)
                </label>
                <input
                  id={`end-${roomId}`}
                  name="end_date"
                  type="date"
                  className={inputClass}
                />
              </div>
              {error ? (
                <p className="text-sm text-red-600" role="alert">
                  {error}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2 pt-2">
                <button type="submit" className={BTN_PRIMARY_CYAN} disabled={pending}>
                  {pending ? "Saving…" : "Submit log"}
                </button>
                <button
                  type="button"
                  className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 ring-1 ring-gray-900/5 hover:bg-gray-50"
                  onClick={() => setOpen(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
