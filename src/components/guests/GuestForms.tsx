import { MaterialIcon } from "@/components/MaterialIcon";
import { GuestVipToggle } from "@/components/guests/GuestVipToggle";
import { VipGoldBadge } from "@/components/guests/VipGoldBadge";
import {
  createGuestAction,
  deleteGuestAction,
  updateGuestAction,
} from "@/lib/guests-actions";
import {
  withStaffCurrencyQuery,
  type StaffCurrency,
} from "@/lib/currency-utils";
import type { GuestRecord, GuestStaffRow } from "@/lib/guests-queries";
import {
  ACTION_CANCEL,
  ACTION_DELETE,
  ACTION_EDIT,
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
const cardClassAdd = `${CARD_SHELL} border-cyan-100 bg-gradient-to-br from-cyan-50/40 to-white p-6 sm:border-l-4 sm:border-l-cyan-500 sm:p-8`;

/**
 * D1 - DESCRIBE: Same VIP chrome as `GuestVipToggle` but as a native checkbox for create flows (no guest id yet).
 * D2 - DECIDE: `name="is_vip"` + `value="true"` so `createGuestAction` reads a single boolean.
 * D3 - DESIGN: Matches edit-mode VIP row for a consistent front-desk mental model.
 */
function GuestVipStatusFormRow() {
  return (
    <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-100/90 bg-gradient-to-r from-amber-50/40 to-white px-4 py-3 ring-1 ring-amber-900/5">
        <div className="flex items-center gap-2">
          <MaterialIcon
            name="star"
            className="!text-xl text-[#D4AF37]"
            aria-hidden
          />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-800">
              VIP status
            </p>
            <p className="text-xs text-gray-500">
              Highlight on dashboard, arrivals, and bookings when enabled.
            </p>
          </div>
        </div>
        <label className="relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center">
          <span className="sr-only">VIP status</span>
          <input
            type="checkbox"
            name="is_vip"
            value="true"
            className="peer sr-only"
          />
          <span className="absolute inset-0 rounded-full bg-gray-200 transition-colors peer-checked:bg-[#D4AF37] peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 peer-focus-visible:outline-none" />
          <span className="pointer-events-none absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
        </label>
      </div>
    </div>
  );
}

/**
 * D1 - DESCRIBE: Registration form for a guest including required national ID and normalized email handling via server action.
 * D2 - DECIDE: Front desk capture must prevent duplicate emails and national IDs before bookings attach to the wrong person.
 * D3 - DESIGN: Posts to `createGuestAction`; required fields marked; optional phone and legacy id document; bento card + emerald CTA.
 */
export function GuestCreateForm() {
  return (
    <section className={cardClassAdd}>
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
        <GuestVipStatusFormRow />
        <div className="flex items-end">
          <button type="submit" className={BTN_PRIMARY_EMERALD}>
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
export function GuestEditForm({
  guest,
  currency,
}: {
  guest: GuestRecord;
  currency: StaffCurrency;
}) {
  return (
    <section className={`${cardClass} border-l-4 border-l-cyan-500`}>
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
        <GuestVipToggle guestId={guest.id} initialIsVip={guest.is_vip} />
        <div className="flex flex-wrap items-end gap-3">
          <button type="submit" className={BTN_PRIMARY_CYAN}>
            Save changes
          </button>
          <a
            className={`${ACTION_CANCEL} py-2.5`}
            href={withStaffCurrencyQuery("/guests", currency)}
          >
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
export function GuestsTable({
  guests,
  currency,
}: {
  guests: GuestStaffRow[];
  currency: StaffCurrency;
}) {
  if (guests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-cyan-200/80 bg-cyan-50/30 px-6 py-14 text-center">
        <div className="rounded-2xl bg-white p-4 text-cyan-300 shadow-[0_8px_30px_rgb(0,0,0,0.04)] ring-1 ring-cyan-100/80">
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
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>
        </div>
        <p className="text-sm font-medium text-gray-700">No guests yet</p>
        <p className="max-w-xs text-xs text-gray-500">
          Add a guest using the form above to build your registry.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-100 ring-1 ring-gray-900/5">
      <table className="min-w-full text-left text-sm text-gray-800">
        <thead className="bg-gray-50">
          <tr>
            <th className={TABLE_HEADER_TH}>Name</th>
            <th className={TABLE_HEADER_TH}>Email</th>
            <th className={TABLE_HEADER_TH}>Room</th>
            <th className={TABLE_HEADER_TH}>National ID</th>
            <th className={TABLE_HEADER_TH}>Phone</th>
            <th className={TABLE_HEADER_TH}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {guests.map((g) => (
            <tr
              key={g.id}
              className={`${TABLE_BODY_ROW} last:border-b-0`}
            >
              <td className="px-4 py-3 font-medium text-gray-900">
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    className="font-medium text-cyan-700 transition-all duration-200 hover:text-cyan-900 hover:underline"
                    href={withStaffCurrencyQuery(`/guests/${g.id}`, currency)}
                  >
                    {g.full_name}
                  </a>
                  {g.is_vip ? <VipGoldBadge /> : null}
                  {g.completedStaysCount > 1 ? (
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
              </td>
              <td className="px-4 py-3 text-gray-700">{g.email}</td>
              <td className="px-4 py-3 tabular-nums text-gray-800">
                {g.currentRoomNumber ?? (
                  <span className="text-gray-400">—</span>
                )}
              </td>
              <td className="px-4 py-3 text-gray-600">{g.national_id ?? "—"}</td>
              <td className="px-4 py-3 text-gray-600">{g.phone ?? "—"}</td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    className={ACTION_EDIT}
                    href={withStaffCurrencyQuery(
                      `/guests?edit=${encodeURIComponent(g.id)}`,
                      currency,
                    )}
                  >
                    Edit
                  </a>
                  <form action={deleteGuestAction} className="inline-flex items-center">
                    <input type="hidden" name="id" value={g.id} />
                    <button type="submit" className={ACTION_DELETE}>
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
