"use client";

import type { ComponentProps } from "react";
import { useMemo, useState } from "react";
import type { GuestPortalBookingOption } from "@/lib/services-actions";
import { MaterialIcon } from "@/components/MaterialIcon";
import {
  BTN_PRIMARY_EMERALD,
  CARD_SHELL,
  INPUT_FIELD,
} from "@/lib/ui-classes";

const categories: { value: "food" | "cleaning" | "maintenance"; label: string; icon: string; blurb: string }[] = [
  {
    value: "food",
    label: "Food & Beverage",
    icon: "restaurant",
    blurb: "Dining, minibar, and in-room dining requests.",
  },
  {
    value: "cleaning",
    label: "Housekeeping",
    icon: "cleaning_services",
    blurb: "Turndown, linens, and tidying.",
  },
  {
    value: "maintenance",
    label: "Maintenance",
    icon: "build",
    blurb: "Engineering and in-room fixes.",
  },
];

/**
 * D1 - DESCRIBE: Client-side stepped flow for the guest tablet: pick stay → pick service category → note → submit to `submitGuestPortalForm`.
 * D2 - DECIDE: Keeps the same server action and field names as the legacy single-page form so Supabase inserts stay unchanged.
 * D3 - DESIGN: Card grid matches staff bento system; cyan/emerald accents; Material icons per step; `CARD_SHELL` sections.
 */
export function GuestPortalClient({
  bookings,
  disabled,
  formAction,
}: {
  bookings: GuestPortalBookingOption[];
  disabled: boolean;
  formAction: NonNullable<ComponentProps<"form">["action"]>;
}) {
  const [step, setStep] = useState(1);
  const [bookingId, setBookingId] = useState("");
  const [category, setCategory] = useState<
    "food" | "cleaning" | "maintenance" | ""
  >("");

  const selectedStay = useMemo(
    () => bookings.find((b) => b.id === bookingId),
    [bookings, bookingId],
  );

  if (disabled) {
    return (
      <div className={`${CARD_SHELL} p-8 text-center text-sm text-gray-500`}>
        No active stays to display. Check in at the front desk first.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ol className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
        <li
          className={`flex items-center gap-1 rounded-full px-3 py-1 ${
            step >= 1 ? "bg-cyan-50 text-cyan-800" : ""
          }`}
        >
          <MaterialIcon name="hotel" className="!text-sm" />
          Stay
        </li>
        <span aria-hidden className="text-gray-300">
          →
        </span>
        <li
          className={`flex items-center gap-1 rounded-full px-3 py-1 ${
            step >= 2 ? "bg-cyan-50 text-cyan-800" : ""
          }`}
        >
          <MaterialIcon name="category" className="!text-sm" />
          Service
        </li>
        <span aria-hidden className="text-gray-300">
          →
        </span>
        <li
          className={`flex items-center gap-1 rounded-full px-3 py-1 ${
            step >= 3 ? "bg-cyan-50 text-cyan-800" : ""
          }`}
        >
          <MaterialIcon name="edit_note" className="!text-sm" />
          Details
        </li>
      </ol>

      <form action={formAction} className="space-y-6">
        <input type="hidden" name="booking_id" value={bookingId} />
        <input type="hidden" name="category" value={category} />

        {step === 1 ? (
          <section className={`${CARD_SHELL} p-6 sm:p-8`}>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900">
              <MaterialIcon name="meeting_room" className="!text-xl text-cyan-600" />
              Select your stay
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Tap the reservation that matches your room tablet.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {bookings.map((b) => {
                const active = bookingId === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBookingId(b.id)}
                    className={`rounded-2xl border p-4 text-left transition-all ${
                      active
                        ? "border-cyan-300 bg-cyan-50/80 ring-2 ring-cyan-200"
                        : "border-gray-100 bg-gray-50/80 hover:border-cyan-100 hover:bg-white"
                    }`}
                  >
                    <p className="font-semibold text-gray-900">
                      Room {b.roomLabel}
                    </p>
                    <p className="mt-1 text-sm text-gray-600">{b.guestLabel}</p>
                    <p className="mt-2 text-xs text-gray-400">
                      {b.check_in_date} → {b.check_out_date}
                    </p>
                  </button>
                );
              })}
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                disabled={!bookingId}
                onClick={() => setStep(2)}
                className={BTN_PRIMARY_EMERALD}
              >
                Continue
              </button>
            </div>
          </section>
        ) : null}

        {step === 2 ? (
          <section className={`${CARD_SHELL} p-6 sm:p-8`}>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900">
              <MaterialIcon name="room_service" className="!text-xl text-cyan-600" />
              Select a service
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {selectedStay
                ? `Room ${selectedStay.roomLabel} · ${selectedStay.guestLabel}`
                : null}
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {categories.map((c) => {
                const active = category === c.value;
                return (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setCategory(c.value)}
                    className={`rounded-2xl border p-4 text-left transition-all ${
                      active
                        ? "border-cyan-300 bg-cyan-50/80 ring-2 ring-cyan-200"
                        : "border-gray-100 bg-gray-50/80 hover:border-cyan-100 hover:bg-white"
                    }`}
                  >
                    <MaterialIcon
                      name={c.icon}
                      className={`!text-2xl ${active ? "text-cyan-700" : "text-gray-400"}`}
                    />
                    <p className="mt-3 font-semibold text-gray-900">{c.label}</p>
                    <p className="mt-1 text-xs text-gray-500">{c.blurb}</p>
                  </button>
                );
              })}
            </div>
            <div className="mt-6 flex flex-wrap justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm ring-1 ring-gray-900/5 transition-all hover:bg-gray-50"
              >
                Back
              </button>
              <button
                type="button"
                disabled={!category}
                onClick={() => setStep(3)}
                className={BTN_PRIMARY_EMERALD}
              >
                Continue
              </button>
            </div>
          </section>
        ) : null}

        {step === 3 ? (
          <section className={`${CARD_SHELL} p-6 sm:p-8`}>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900">
              <MaterialIcon name="notes" className="!text-xl text-cyan-600" />
              Describe your request
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              We&apos;ll route this to the right team immediately.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-gray-400" htmlFor="note">
                Note
              </label>
              <textarea
                id="note"
                name="note"
                required
                rows={5}
                placeholder="e.g. Extra towels, dinner for two, AC not cooling"
                className={`${INPUT_FIELD} min-h-[140px] resize-y`}
              />
            </div>
            <div className="mt-6 flex flex-wrap justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm ring-1 ring-gray-900/5 transition-all hover:bg-gray-50"
              >
                Back
              </button>
              <button type="submit" className={BTN_PRIMARY_EMERALD}>
                Submit request
              </button>
            </div>
          </section>
        ) : null}
      </form>
    </div>
  );
}
