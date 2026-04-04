import Link from "next/link";
import {
  createGuestAction,
  deleteGuestAction,
  updateGuestAction,
} from "@/lib/guests-actions";
import type { GuestRecord } from "@/lib/guests-queries";

const inputClass =
  "w-full rounded-xl border-0 bg-gray-50 px-3 py-2.5 text-sm text-gray-900 outline-none ring-1 ring-transparent transition-all placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-indigo-600";
const labelClass = "text-xs font-medium text-gray-600";
const cardClass =
  "rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8";
const btnPrimary =
  "rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2";
const linkMuted =
  "text-sm font-medium text-indigo-600 hover:text-indigo-800 hover:underline";
const linkDanger =
  "text-sm font-medium text-red-600 hover:text-red-800 hover:underline";

/**
 * D1 - DESCRIBE: Registration form for a guest including required national ID and normalized email handling via server action.
 * D2 - DECIDE: Front desk capture must prevent duplicate emails and national IDs before bookings attach to the wrong person.
 * D3 - DESIGN: Posts to `createGuestAction`; required fields marked; optional phone and legacy id document; bento card + slate CTA.
 */
export function GuestCreateForm() {
  return (
    <section className={cardClass}>
      <h2 className="mb-6 text-lg font-semibold text-gray-900">Add guest</h2>
      <form
        action={createGuestAction}
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <div className="flex flex-col gap-2 sm:col-span-2">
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
        <div className="flex flex-col gap-2">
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
        <div className="flex flex-col gap-2">
          <label className={labelClass} htmlFor="new-phone">
            Phone
          </label>
          <input className={inputClass} id="new-phone" name="phone" />
        </div>
        <div className="flex flex-col gap-2">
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
        <div className="flex flex-col gap-2">
          <label className={labelClass} htmlFor="new-id_document">
            Other ID / passport (optional)
          </label>
          <input className={inputClass} id="new-id_document" name="id_document" />
        </div>
        <div className="flex items-end">
          <button type="submit" className={btnPrimary}>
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
 * D3 - DESIGN: Hidden `id` field; `GuestRecord` supplies defaults; cancel link clears `edit` query; left accent for edit mode.
 */
export function GuestEditForm({ guest }: { guest: GuestRecord }) {
  return (
    <section className={`${cardClass} border-l-4 border-l-indigo-500`}>
      <h2 className="mb-6 text-lg font-semibold text-gray-900">
        Edit {guest.full_name}
      </h2>
      <form
        action={updateGuestAction}
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <input type="hidden" name="id" value={guest.id} />
        <div className="flex flex-col gap-2 sm:col-span-2">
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
        <div className="flex flex-col gap-2">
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
        <div className="flex flex-col gap-2">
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
        <div className="flex flex-col gap-2">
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
        <div className="flex flex-col gap-2">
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
        <div className="flex flex-wrap items-end gap-3">
          <button type="submit" className={btnPrimary}>
            Save changes
          </button>
          <a className={`${linkMuted} py-2.5`} href="/guests">
            Cancel
          </a>
        </div>
      </form>
    </section>
  );
}

/**
 * D1 - DESCRIBE: Tabular list of guests with profile link, email, national ID, edit, and row-level delete.
 * D2 - DECIDE: Reception opens the guest profile for booking history without hunting UUIDs in the URL bar.
 * D3 - DESIGN: Maps `GuestRecord[]`; name links to `/guests/[id]`; edit uses `?edit=`; actions column matches rooms table density.
 */
export function GuestsTable({ guests }: { guests: GuestRecord[] }) {
  if (guests.length === 0) {
    return (
      <p className="text-sm text-gray-500">No guests yet. Add one above.</p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-100">
      <table className="min-w-full text-left text-sm text-gray-800">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
              Name
            </th>
            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
              Email
            </th>
            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
              National ID
            </th>
            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
              Phone
            </th>
            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {guests.map((g) => (
            <tr
              key={g.id}
              className="border-b border-gray-50 last:border-b-0"
            >
              <td className="px-4 py-3 font-medium text-gray-900">
                <Link
                  className="text-indigo-600 hover:text-indigo-800 hover:underline"
                  href={`/guests/${g.id}`}
                >
                  {g.full_name}
                </Link>
              </td>
              <td className="px-4 py-3 text-gray-700">{g.email}</td>
              <td className="px-4 py-3 text-gray-600">{g.national_id ?? "—"}</td>
              <td className="px-4 py-3 text-gray-600">{g.phone ?? "—"}</td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    className={linkMuted}
                    href={`/guests?edit=${encodeURIComponent(g.id)}`}
                  >
                    Edit
                  </a>
                  <form action={deleteGuestAction} className="inline">
                    <input type="hidden" name="id" value={g.id} />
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
