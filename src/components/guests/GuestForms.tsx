import {
  createGuestAction,
  deleteGuestAction,
  updateGuestAction,
} from "@/lib/guests-actions";
import type { GuestRecord } from "@/lib/guests-queries";

const inputClass =
  "rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-slate-100 outline-none focus:ring-2 focus:ring-sky-600";
const labelClass = "text-xs font-medium text-slate-400";

/**
 * D1 - DESCRIBE: Registration form for a guest including required national ID and normalized email handling via server action.
 * D2 - DECIDE: Front desk capture must prevent duplicate emails and national IDs before bookings attach to the wrong person.
 * D3 - DESIGN: Posts to `createGuestAction`; required fields marked; optional phone and legacy id document.
 */
export function GuestCreateForm() {
  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900/40 p-4">
      <h2 className="mb-3 text-base font-semibold text-white">Add guest</h2>
      <form
        action={createGuestAction}
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
      >
        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className={labelClass} htmlFor="new-full_name">
            Full name
          </label>
          <input
            className={inputClass}
            id="new-full_name"
            name="full_name"
            required
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className={labelClass} htmlFor="new-email">
            Email
          </label>
          <input
            className={inputClass}
            id="new-email"
            name="email"
            type="email"
            required
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className={labelClass} htmlFor="new-phone">
            Phone
          </label>
          <input className={inputClass} id="new-phone" name="phone" />
        </div>
        <div className="flex flex-col gap-1">
          <label className={labelClass} htmlFor="new-national_id">
            National ID
          </label>
          <input
            className={inputClass}
            id="new-national_id"
            name="national_id"
            required
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className={labelClass} htmlFor="new-id_document">
            Other ID / passport (optional)
          </label>
          <input className={inputClass} id="new-id_document" name="id_document" />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            className="rounded-md bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500"
          >
            Add guest
          </button>
        </div>
      </form>
    </section>
  );
}

/**
 * D1 - DESCRIBE: Updates guest profile data with the same duplicate checks as create for email and national ID.
 * D2 - DECIDE: Typos at check-in must be fixable without deleting the guest row and losing booking history.
 * D3 - DESIGN: Hidden `id` field; `GuestRecord` supplies defaults; cancel link clears `edit` query.
 */
export function GuestEditForm({ guest }: { guest: GuestRecord }) {
  return (
    <section className="rounded-lg border border-sky-900/60 bg-sky-950/20 p-4">
      <h2 className="mb-3 text-base font-semibold text-sky-100">
        Edit {guest.full_name}
      </h2>
      <form
        action={updateGuestAction}
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
      >
        <input type="hidden" name="id" value={guest.id} />
        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className={labelClass} htmlFor="edit-full_name">
            Full name
          </label>
          <input
            className={inputClass}
            id="edit-full_name"
            name="full_name"
            required
            defaultValue={guest.full_name}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className={labelClass} htmlFor="edit-email">
            Email
          </label>
          <input
            className={inputClass}
            id="edit-email"
            name="email"
            type="email"
            required
            defaultValue={guest.email}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className={labelClass} htmlFor="edit-phone">
            Phone
          </label>
          <input
            className={inputClass}
            id="edit-phone"
            name="phone"
            defaultValue={guest.phone ?? ""}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className={labelClass} htmlFor="edit-national_id">
            National ID
          </label>
          <input
            className={inputClass}
            id="edit-national_id"
            name="national_id"
            required
            defaultValue={guest.national_id ?? ""}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className={labelClass} htmlFor="edit-id_document">
            Other ID / passport (optional)
          </label>
          <input
            className={inputClass}
            id="edit-id_document"
            name="id_document"
            defaultValue={guest.id_document ?? ""}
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
            href="/guests"
          >
            Cancel
          </a>
        </div>
      </form>
    </section>
  );
}

/**
 * D1 - DESCRIBE: Tabular list of guests with email, national ID, and row-level delete.
 * D2 - DECIDE: Reception compares this list against ID cards; delete handles bad test rows.
 * D3 - DESIGN: Maps `GuestRecord[]`; edit link passes `?edit=` uuid to the page loader.
 */
export function GuestsTable({ guests }: { guests: GuestRecord[] }) {
  if (guests.length === 0) {
    return (
      <p className="text-sm text-slate-400">No guests yet. Add one above.</p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-800">
      <table className="min-w-full text-left text-sm text-slate-200">
        <thead className="bg-slate-900/80 text-xs uppercase text-slate-400">
          <tr>
            <th className="px-3 py-2">Name</th>
            <th className="px-3 py-2">Email</th>
            <th className="px-3 py-2">National ID</th>
            <th className="px-3 py-2">Phone</th>
            <th className="px-3 py-2">Actions</th>
          </tr>
        </thead>
        <tbody>
          {guests.map((g) => (
            <tr key={g.id} className="border-t border-slate-800">
              <td className="px-3 py-2 font-medium">{g.full_name}</td>
              <td className="px-3 py-2">{g.email}</td>
              <td className="px-3 py-2">{g.national_id ?? "—"}</td>
              <td className="px-3 py-2">{g.phone ?? "—"}</td>
              <td className="px-3 py-2">
                <div className="flex flex-wrap gap-2">
                  <a
                    className="text-sky-400 hover:underline"
                    href={`/guests?edit=${encodeURIComponent(g.id)}`}
                  >
                    Edit
                  </a>
                  <form action={deleteGuestAction}>
                    <input type="hidden" name="id" value={g.id} />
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
