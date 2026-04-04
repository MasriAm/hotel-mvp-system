"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toggleGuestVipAction } from "@/lib/guests-actions";
import { MaterialIcon } from "@/components/MaterialIcon";

/**
 * D1 - DESCRIBE: Accessible switch bound to `toggleGuestVipAction` for the guest edit card.
 * D2 - DECIDE: Rolls back local state when the server rejects so the UI never lies.
 * D3 - DESIGN: Gold track when on; Material icon hint; Poppins from parent.
 */
export function GuestVipToggle({
  guestId,
  initialIsVip,
}: {
  guestId: string;
  initialIsVip: boolean;
}) {
  const router = useRouter();
  const [isVip, setIsVip] = useState(initialIsVip);
  const [err, setErr] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const clearOkRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setIsVip(initialIsVip);
  }, [initialIsVip]);

  useEffect(() => {
    return () => {
      if (clearOkRef.current) clearTimeout(clearOkRef.current);
    };
  }, []);

  function onChange(checked: boolean) {
    const prev = isVip;
    setIsVip(checked);
    setErr(null);
    setOkMsg(null);
    if (clearOkRef.current) {
      clearTimeout(clearOkRef.current);
      clearOkRef.current = null;
    }
    startTransition(async () => {
      const r = await toggleGuestVipAction(guestId, checked);
      if (!r.ok) {
        setIsVip(prev);
        setErr(r.message);
        return;
      }
      await router.refresh();
      setOkMsg(
        checked
          ? "VIP status saved. This guest will show the gold badge and priority treatment."
          : "VIP status removed.",
      );
      clearOkRef.current = setTimeout(() => {
        setOkMsg(null);
        clearOkRef.current = null;
      }, 5000);
    });
  }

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
          <span className="sr-only">VIP Status</span>
          <input
            type="checkbox"
            checked={isVip}
            disabled={pending}
            onChange={(e) => onChange(e.target.checked)}
            className="peer sr-only"
          />
          <span className="absolute inset-0 rounded-full bg-gray-200 transition-colors peer-checked:bg-[#D4AF37] peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 peer-focus-visible:outline-none" />
          <span className="pointer-events-none absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
        </label>
      </div>
      {err ? (
        <p className="text-xs font-medium text-red-700" role="alert">
          {err}
        </p>
      ) : null}
      {okMsg ? (
        <p
          className="text-xs font-medium text-emerald-800"
          role="status"
          aria-live="polite"
        >
          {okMsg}
        </p>
      ) : null}
    </div>
  );
}
