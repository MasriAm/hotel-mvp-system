"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { MaterialIcon } from "@/components/MaterialIcon";
import { formatMoney } from "@/lib/currency-utils";
import { validatePromoCodeAction } from "@/lib/promo-actions";
import {
  searchAvailableRoomsAction,
  submitPublicBookingAction,
} from "@/lib/public-booking-actions";
import { BTN_PRIMARY_CYAN, INPUT_FIELD } from "@/lib/ui-classes";

type RoomOpt = {
  id: string;
  room_number: string;
  room_type: string;
  nightly_rate: number;
  max_occupancy: number;
};

function nightsBetween(checkIn: string, checkOut: string): number {
  const s = new Date(`${checkIn}T12:00:00`);
  const e = new Date(`${checkOut}T12:00:00`);
  const d = Math.round((e.getTime() - s.getTime()) / 86400000);
  return d > 0 ? d : 0;
}

function todayInputMin(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * D1 - DESCRIBE: Public multi-step reservation flow with availability search, promo validation, and price preview.
 * D2 - DECIDE: `submitPublicBookingAction` persists `confirmed` stays; Sonner drives premium feedback.
 * D3 - DESIGN: Grand Oryx — bento cards, breathable padding, Material Rounded icons.
 */
export function BookPageClient() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [pending, startTransition] = useTransition();

  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [rooms, setRooms] = useState<RoomOpt[]>([]);
  const [selected, setSelected] = useState<RoomOpt | null>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");
  const [promoInput, setPromoInput] = useState("");
  const [promoPct, setPromoPct] = useState<number | null>(null);
  const [bookingId, setBookingId] = useState<string | null>(null);

  const nights = useMemo(
    () => (checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0),
    [checkIn, checkOut],
  );

  const pricing = useMemo(() => {
    if (!selected || nights <= 0) {
      return { gross: 0, discount: 0, net: 0, tax: 0, grand: 0 };
    }
    const gross = Math.round(selected.nightly_rate * nights * 100) / 100;
    const pct = promoPct ?? 0;
    const discount =
      pct > 0 ? Math.round(gross * (pct / 100) * 100) / 100 : 0;
    const net = Math.round((gross - discount) * 100) / 100;
    const tax = Math.round(net * 0.15 * 100) / 100;
    const grand = Math.round((net + tax) * 100) / 100;
    return { gross, discount, net, tax, grand };
  }, [selected, nights, promoPct]);

  function searchRooms() {
    if (!checkIn || !checkOut) {
      toast.error("Select check-in and check-out dates.");
      return;
    }
    if (nights <= 0) {
      toast.error("Check-out must be after check-in.");
      return;
    }
    startTransition(async () => {
      const r = await searchAvailableRoomsAction(checkIn, checkOut);
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      if (r.rooms.length === 0) {
        toast.info("No rooms available for those dates.", {
          description: "Grand Oryx — try different dates.",
        });
        setRooms([]);
        return;
      }
      setRooms(r.rooms);
      setSelected(null);
      setStep(2);
      toast.success(`${r.rooms.length} room option(s) found`, {
        description: "Grand Oryx",
      });
    });
  }

  function applyPromo() {
    startTransition(async () => {
      const r = await validatePromoCodeAction(promoInput);
      if (!r.isValid) {
        setPromoPct(null);
        toast.error(r.message);
        return;
      }
      setPromoPct(r.discountPercent);
      toast.success("Promo Code Applied", {
        description: r.message || `${r.discountPercent}% off your stay.`,
      });
    });
  }

  function confirmBooking() {
    if (!selected || !checkIn || !checkOut) return;
    startTransition(async () => {
      const rawPromo = promoInput.trim();
      if (rawPromo && promoPct == null) {
        const v = await validatePromoCodeAction(rawPromo);
        if (!v.isValid) {
          toast.error(v.message);
          return;
        }
        setPromoPct(v.discountPercent);
      }
      const r = await submitPublicBookingAction({
        roomId: selected.id,
        checkInDate: checkIn,
        checkOutDate: checkOut,
        fullName,
        email,
        phone,
        nationalId,
        specialRequests,
        promoCode: rawPromo || undefined,
      });
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      setBookingId(r.bookingId);
      setStep(4);
      toast.success("Your reservation is confirmed", {
        description: "Grand Oryx — we look forward to welcoming you.",
        duration: 6000,
      });
    });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-10 pb-24">
      <ol className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
        {(["Dates", "Room", "Details", "Done"] as const).map((label, i) => (
          <li key={label} className="flex items-center gap-2">
            <span
              className={[
                "flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold",
                step > i + 1
                  ? "bg-emerald-100 text-emerald-800"
                  : step === i + 1
                    ? "bg-cyan-600 text-white shadow-md shadow-cyan-900/15"
                    : "bg-gray-100 text-gray-400",
              ].join(" ")}
            >
              {i + 1}
            </span>
            <span
              className={
                step === i + 1 ? "text-cyan-800" : "text-gray-400"
              }
            >
              {label}
            </span>
            {i < 3 ? (
              <span className="hidden text-gray-300 sm:inline">/</span>
            ) : null}
          </li>
        ))}
      </ol>

      {step === 1 ? (
        <section className="rounded-3xl border border-gray-100/80 bg-white p-8 shadow-[0_20px_60px_rgb(0,0,0,0.06)] ring-1 ring-gray-900/5 sm:p-10">
          <h2 className="text-xl font-semibold tracking-tight text-gray-900">
            Select dates
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-500">
            Search live availability. Rates are shown in AED before tax.
          </p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium text-gray-600">
                Check-in
              </label>
              <input
                type="date"
                min={todayInputMin()}
                className={INPUT_FIELD}
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium text-gray-600">
                Check-out
              </label>
              <input
                type="date"
                min={checkIn || todayInputMin()}
                className={INPUT_FIELD}
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={searchRooms}
            disabled={pending}
            className={`${BTN_PRIMARY_CYAN} mt-10 w-full justify-center py-3.5 sm:w-auto sm:px-10`}
          >
            {pending ? "Searching…" : "Search availability"}
          </button>
        </section>
      ) : null}

      {step === 2 ? (
        <section className="rounded-3xl border border-gray-100/80 bg-white p-8 shadow-[0_20px_60px_rgb(0,0,0,0.06)] ring-1 ring-gray-900/5 sm:p-10">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-gray-900">
                Choose your room
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                {checkIn} → {checkOut} · {nights} night{nights === 1 ? "" : "s"}
              </p>
            </div>
            <button
              type="button"
              className="text-sm font-medium text-cyan-700 hover:underline"
              onClick={() => setStep(1)}
            >
              Edit dates
            </button>
          </div>
          <ul className="mt-8 grid gap-4">
            {rooms.map((r) => {
              const active = selected?.id === r.id;
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(r)}
                    className={[
                      "w-full rounded-2xl border px-5 py-5 text-left transition-all",
                      active
                        ? "border-cyan-300 bg-cyan-50/50 shadow-md ring-2 ring-cyan-200/60"
                        : "border-gray-100 bg-gray-50/40 hover:border-gray-200 hover:bg-white",
                    ].join(" ")}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-lg font-bold text-gray-900">
                          Room {r.room_number}
                        </p>
                        <p className="mt-1 capitalize text-sm text-gray-600">
                          {r.room_type} · up to {r.max_occupancy} guests
                        </p>
                      </div>
                      <p className="text-sm font-semibold tabular-nums text-gray-900">
                        {formatMoney(r.nightly_rate, "local")}
                        <span className="block text-xs font-normal text-gray-500">
                          per night
                        </span>
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-10 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={!selected || pending}
              onClick={() => setStep(3)}
              className={`${BTN_PRIMARY_CYAN} px-8 py-3`}
            >
              Continue
            </button>
          </div>
        </section>
      ) : null}

      {step === 3 ? (
        <section className="rounded-3xl border border-gray-100/80 bg-white p-8 shadow-[0_20px_60px_rgb(0,0,0,0.06)] ring-1 ring-gray-900/5 sm:p-10">
          <h2 className="text-xl font-semibold tracking-tight text-gray-900">
            Guest details
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            {selected ? (
              <>
                Room {selected.room_number} · {nights} night
                {nights === 1 ? "" : "s"}
              </>
            ) : null}
          </p>

          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2 sm:col-span-2">
              <label className="text-xs font-medium text-gray-600">
                Full name
              </label>
              <input
                className={INPUT_FIELD}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium text-gray-600">Email</label>
              <input
                type="email"
                className={INPUT_FIELD}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium text-gray-600">Phone</label>
              <input
                className={INPUT_FIELD}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2 sm:col-span-2">
              <label className="text-xs font-medium text-gray-600">
                National ID
              </label>
              <input
                className={INPUT_FIELD}
                value={nationalId}
                onChange={(e) => setNationalId(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-2 sm:col-span-2">
              <label className="text-xs font-medium text-gray-600">
                Special requests (optional)
              </label>
              <textarea
                className={`${INPUT_FIELD} min-h-[100px] resize-y`}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
              />
            </div>
          </div>

          <div className="mt-10 rounded-2xl border border-dashed border-cyan-200/80 bg-cyan-50/30 p-6">
            <div className="flex items-center gap-2">
              <MaterialIcon name="local_offer" className="!text-xl text-cyan-700" />
              <h3 className="text-sm font-semibold text-gray-900">
                Promotional code
              </h3>
            </div>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
              <input
                className={`${INPUT_FIELD} flex-1`}
                placeholder="Enter code"
                value={promoInput}
                onChange={(e) => {
                  setPromoInput(e.target.value);
                  setPromoPct(null);
                }}
              />
              <button
                type="button"
                onClick={applyPromo}
                disabled={pending}
                className="rounded-xl border border-cyan-200 bg-white px-5 py-2.5 text-sm font-semibold text-cyan-800 shadow-sm ring-1 ring-gray-900/5 hover:bg-cyan-50"
              >
                Apply
              </button>
            </div>
          </div>

          <div className="mt-8 rounded-2xl border border-gray-100 bg-gray-50/50 p-6 ring-1 ring-gray-900/5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Price preview (AED)
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between text-gray-600">
                <dt>Room subtotal</dt>
                <dd className="tabular-nums font-medium text-gray-900">
                  {formatMoney(pricing.gross, "local")}
                </dd>
              </div>
              {pricing.discount > 0 ? (
                <div className="flex justify-between text-emerald-800">
                  <dt>Promotional discount</dt>
                  <dd className="tabular-nums font-semibold">
                    −{formatMoney(pricing.discount, "local")}
                  </dd>
                </div>
              ) : null}
              <div className="flex justify-between text-gray-600">
                <dt>Subtotal (after discount)</dt>
                <dd className="tabular-nums font-medium text-gray-900">
                  {formatMoney(pricing.net, "local")}
                </dd>
              </div>
              <div className="flex justify-between text-gray-600">
                <dt>Tax (15%)</dt>
                <dd className="tabular-nums">{formatMoney(pricing.tax, "local")}</dd>
              </div>
              <div className="flex justify-between border-t border-gray-200 pt-3 text-base font-bold text-gray-900">
                <dt>Estimated total</dt>
                <dd className="tabular-nums">{formatMoney(pricing.grand, "local")}</dd>
              </div>
            </dl>
            <p className="mt-4 text-xs text-gray-400">
              Final folio is issued at checkout; service extras may apply.
            </p>
          </div>

          <div className="mt-10 flex flex-wrap gap-3">
            <button
              type="button"
              className="rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 ring-1 ring-gray-900/5 hover:bg-gray-50"
              onClick={() => setStep(2)}
            >
              Back
            </button>
            <button
              type="button"
              disabled={
                pending ||
                !fullName.trim() ||
                !email.trim() ||
                !nationalId.trim()
              }
              onClick={() => confirmBooking()}
              className={`${BTN_PRIMARY_CYAN} px-10 py-3`}
            >
              {pending ? "Confirming…" : "Confirm reservation"}
            </button>
          </div>
        </section>
      ) : null}

      {step === 4 && bookingId ? (
        <section className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50/80 to-white p-10 text-center shadow-[0_24px_80px_rgb(16,185,129,0.12)] ring-1 ring-emerald-100">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <MaterialIcon name="celebration" className="!text-3xl" />
          </div>
          <h2 className="mt-6 text-2xl font-bold tracking-tight text-gray-900">
            You&apos;re booked
          </h2>
          <p className="mt-3 text-sm text-gray-600">
            Confirmation reference
          </p>
          <p className="mt-2 font-mono text-sm text-cyan-800">{bookingId}</p>
          <p className="mx-auto mt-6 max-w-md text-sm leading-relaxed text-gray-500">
            A warm welcome awaits at Grand Oryx. Our team may reach out to
            confirm arrival details.
          </p>
          <a
            href="/book"
            className={`${BTN_PRIMARY_CYAN} mt-10 inline-flex justify-center px-8 py-3`}
          >
            Make another booking
          </a>
        </section>
      ) : null}
    </div>
  );
}
