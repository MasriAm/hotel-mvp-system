"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createBookingWithCalculatedTotal } from "@/lib/actions";
import { createGuestQuickAction } from "@/lib/guests-actions";
import {
  BTN_PRIMARY_CYAN,
  CARD_SHELL,
  INPUT_FIELD,
} from "@/lib/ui-classes";
import { MaterialIcon } from "@/components/MaterialIcon";

export type BookingFormGuestOption = {
  id: string;
  full_name: string;
  email: string;
  /** When true, show VIP priority alert after selection. */
  is_vip?: boolean;
};

export type BookingFormRoomOption = {
  id: string;
  room_number: string;
  room_type: string;
};

/**
 * D1 - DESCRIBE: Staff booking composer with searchable guest picker, room + stay fields, and nested quick guest creation.
 * D2 - DECIDE: Submits `guest_id` + `roomId` to `createBookingWithCalculatedTotal`; quick guest uses `createGuestQuickAction` then refreshes the page list.
 * D3 - DESIGN: Bento `CARD_SHELL`, Poppins via globals, Material Round icons; combobox filters by name/email client-side.
 */
export function BookingForm({
  guests,
  availableRooms,
}: {
  guests: BookingFormGuestOption[];
  availableRooms: BookingFormRoomOption[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [guestQuery, setGuestQuery] = useState("");
  const [guestOpen, setGuestOpen] = useState(false);
  const [guestId, setGuestId] = useState("");
  const [guestLabel, setGuestLabel] = useState("");
  const [newGuestOpen, setNewGuestOpen] = useState(false);
  const [quickErr, setQuickErr] = useState<string | null>(null);
  const [quickPending, setQuickPending] = useState(false);

  const filteredGuests = useMemo(() => {
    const q = guestQuery.trim().toLowerCase();
    if (!q) return guests.slice(0, 80);
    return guests
      .filter(
        (g) =>
          g.full_name.toLowerCase().includes(q) ||
          g.email.toLowerCase().includes(q),
      )
      .slice(0, 40);
  }, [guestQuery, guests]);

  const selectedGuestIsVip = useMemo(() => {
    if (!guestId) return false;
    const g = guests.find((x) => x.id === guestId);
    return Boolean(g?.is_vip);
  }, [guestId, guests]);

  function selectGuest(g: BookingFormGuestOption) {
    setGuestId(g.id);
    setGuestLabel(`${g.full_name} (${g.email})`);
    setGuestQuery(`${g.full_name} (${g.email})`);
    setGuestOpen(false);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const gid = String(fd.get("guest_id") ?? "").trim();
    const roomId = String(fd.get("room_id") ?? "").trim();
    const checkInDate = String(fd.get("check_in_date") ?? "").trim();
    const checkOutDate = String(fd.get("check_out_date") ?? "").trim();
    const specialRequests = String(fd.get("special_requests") ?? "").trim();

    if (!gid) {
      setError("Select a guest from the directory.");
      return;
    }
    if (!roomId || !checkInDate || !checkOutDate) {
      setError("Room and stay dates are required.");
      return;
    }

    const formEl = e.currentTarget;
    startTransition(async () => {
      const res = await createBookingWithCalculatedTotal({
        roomId,
        guestId: gid,
        checkInDate,
        checkOutDate,
        specialRequests: specialRequests || null,
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      formEl.reset();
      setGuestId("");
      setGuestLabel("");
      setGuestQuery("");
      router.refresh();
    });
  }

  async function onQuickGuest(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setQuickErr(null);
    const fd = new FormData(e.currentTarget);
    const fullName = String(fd.get("full_name") ?? "").trim();
    const email = String(fd.get("email") ?? "").trim();
    const phone = String(fd.get("phone") ?? "").trim();
    const nationalId = String(fd.get("national_id") ?? "").trim();
    const idDocument = String(fd.get("id_document") ?? "").trim();

    setQuickPending(true);
    const res = await createGuestQuickAction({
      fullName,
      email,
      phone,
      nationalId,
      idDocument,
    });
    setQuickPending(false);
    if (!res.ok) {
      setQuickErr(res.message);
      return;
    }
    setNewGuestOpen(false);
    setGuestId(res.guestId);
    setGuestLabel(`${fullName} (${email.toLowerCase()})`);
    setGuestQuery(`${fullName} (${email.toLowerCase()})`);
    router.refresh();
  }

  const inputClass = INPUT_FIELD;

  return (
    <section className={`${CARD_SHELL} p-6 sm:p-8`}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">New booking</h2>
          <p className="mt-1 text-sm text-gray-500">
            Search for a guest, choose an available room, and set stay dates.
          </p>
        </div>
      </div>

      <form className="mt-6 space-y-5" onSubmit={onSubmit}>
        <input type="hidden" name="guest_id" value={guestId} />

        <div className="relative">
          <label
            className="text-xs font-medium text-gray-600"
            htmlFor="guest-search"
          >
            Guest
          </label>
          <div className="mt-1 flex flex-col gap-2 sm:flex-row sm:items-start">
            <div className="relative min-w-0 flex-1">
              <input
                id="guest-search"
                type="text"
                autoComplete="off"
                placeholder="Search by name or email…"
                className={inputClass}
                value={guestQuery}
                onChange={(e) => {
                  setGuestQuery(e.target.value);
                  setGuestOpen(true);
                  if (!e.target.value) {
                    setGuestId("");
                    setGuestLabel("");
                  }
                }}
                onFocus={() => setGuestOpen(true)}
                onBlur={() =>
                  setTimeout(() => setGuestOpen(false), 180)
                }
              />
              {guestOpen && filteredGuests.length > 0 ? (
                <ul
                  className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-gray-100 bg-white py-1 text-sm shadow-lg ring-1 ring-gray-900/5"
                  role="listbox"
                >
                  {filteredGuests.map((g) => (
                    <li key={g.id}>
                      <button
                        type="button"
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-gray-800 hover:bg-cyan-50"
                        onMouseDown={(ev) => ev.preventDefault()}
                        onClick={() => selectGuest(g)}
                      >
                        <span className="font-medium">{g.full_name}</span>
                        {g.is_vip ? (
                          <MaterialIcon
                            name="star"
                            className="!text-lg text-[#D4AF37]"
                            aria-label="VIP"
                          />
                        ) : null}
                        <span className="ml-auto text-gray-500">
                          ({g.email})
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => setNewGuestOpen(true)}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-semibold text-gray-800 shadow-sm ring-1 ring-gray-900/5 transition-all hover:bg-gray-50"
            >
              <MaterialIcon name="person_add" className="!text-lg text-cyan-600" />
              New guest
            </button>
          </div>
          {guestLabel && guestId ? (
            <p className="mt-1 text-xs text-emerald-700">
              Selected: {guestLabel}
            </p>
          ) : null}
          {selectedGuestIsVip ? (
            <div
              className="mt-3 rounded-xl border border-amber-300/80 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-950 shadow-sm ring-1 ring-amber-900/10"
              role="alert"
            >
              ⚠️ VIP GUEST: High Priority - Ensure Premium Service.
            </div>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-medium text-gray-600" htmlFor="room_id">
              Room
            </label>
            <select
              id="room_id"
              name="room_id"
              required
              className={inputClass}
              defaultValue=""
            >
              <option value="" disabled>
                Select a room
              </option>
              {availableRooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.room_number} · {r.room_type}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label
              className="text-xs font-medium text-gray-600"
              htmlFor="special_requests"
            >
              Special requests (optional)
            </label>
            <input
              id="special_requests"
              name="special_requests"
              className={inputClass}
              placeholder="Late arrival, allergies…"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label
              className="text-xs font-medium text-gray-600"
              htmlFor="check_in_date"
            >
              Check-in date
            </label>
            <input
              id="check_in_date"
              name="check_in_date"
              type="date"
              required
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label
              className="text-xs font-medium text-gray-600"
              htmlFor="check_out_date"
            >
              Check-out date
            </label>
            <input
              id="check_out_date"
              name="check_out_date"
              type="date"
              required
              className={inputClass}
            />
          </div>
        </div>

        {error ? (
          <p className="text-sm font-medium text-red-700" role="alert">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={pending || !guestId}
          className={BTN_PRIMARY_CYAN}
        >
          {pending ? "Creating…" : "Create booking"}
        </button>
      </form>

      {newGuestOpen ? (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-gray-900/40 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-guest-title"
          onClick={() => setNewGuestOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-6 shadow-xl ring-1 ring-gray-900/5"
            onClick={(ev) => ev.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <h3
                id="quick-guest-title"
                className="text-lg font-semibold text-gray-900"
              >
                Quick add guest
              </h3>
              <button
                type="button"
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                aria-label="Close"
                onClick={() => setNewGuestOpen(false)}
              >
                <MaterialIcon name="close" className="!text-xl" />
              </button>
            </div>
            <form className="mt-4 space-y-3" onSubmit={onQuickGuest}>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600" htmlFor="qg-name">
                  Full name
                </label>
                <input
                  id="qg-name"
                  name="full_name"
                  required
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600" htmlFor="qg-email">
                  Email
                </label>
                <input
                  id="qg-email"
                  name="email"
                  type="email"
                  required
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600" htmlFor="qg-phone">
                  Phone (optional)
                </label>
                <input id="qg-phone" name="phone" className={inputClass} />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600" htmlFor="qg-nid">
                  National ID
                </label>
                <input
                  id="qg-nid"
                  name="national_id"
                  required
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600" htmlFor="qg-doc">
                  ID document (optional)
                </label>
                <input id="qg-doc" name="id_document" className={inputClass} />
              </div>
              {quickErr ? (
                <p className="text-sm text-red-700">{quickErr}</p>
              ) : null}
              <button
                type="submit"
                disabled={quickPending}
                className={BTN_PRIMARY_CYAN}
              >
                {quickPending ? "Saving…" : "Create guest"}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </section>
  );
}
