"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import {
  checkInBookingAction,
  checkOutAndCreateInvoice,
} from "@/lib/actions";
import { formatMoney, type StaffCurrency } from "@/lib/currency-utils";
import { BTN_PRIMARY_CYAN, BTN_PRIMARY_EMERALD } from "@/lib/ui-classes";

/**
 * D1 - DESCRIBE: Primary check-in / check-out CTAs with Sonner feedback and in-place `router.refresh()`.
 * D2 - DECIDE: Early checkout triggers `window.confirm` before `checkOutAndCreateInvoice` when `today < scheduledCheckOutDate`.
 * D3 - DESIGN: Emerald for arrival, cyan for departure; preserves URL (no navigation) so `curr` stays put.
 */
export function BookingCheckInOutButtons({
  bookingId,
  mode,
  scheduledCheckOutDate,
  staffTodayYmd,
  currency = "local",
}: {
  bookingId: string;
  mode: "check-in" | "check-out";
  /** YYYY-MM-DD scheduled departure; used for early-checkout confirmation. */
  scheduledCheckOutDate?: string | null;
  /** Server "today" YYYY-MM-DD; must match `staffTodayYmd()` from RSC parent. */
  staffTodayYmd?: string | null;
  /** Matches staff `?curr=` / cookie so penalty toast respects USD toggle. */
  currency?: StaffCurrency;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function run() {
    startTransition(async () => {
      if (mode === "check-in") {
        const r = await checkInBookingAction(bookingId);
        if (r.ok) {
          toast.success("Check-in Successful", {
            description: "Grand Oryx — room is now occupied.",
          });
          router.refresh();
        } else {
          toast.error(r.message);
        }
        return;
      }

      const today = staffTodayYmd?.trim() ?? "";
      const sched = scheduledCheckOutDate?.trim() ?? "";
      if (
        today &&
        sched &&
        today < sched &&
        typeof window !== "undefined" &&
        !window.confirm(
          "Early Checkout Detected: A 50% penalty will be applied for the remaining nights. Proceed?",
        )
      ) {
        return;
      }

      const r = await checkOutAndCreateInvoice({ bookingId });
      if (r.ok) {
        const pen =
          "earlyCheckoutPenalty" in r &&
          typeof r.earlyCheckoutPenalty === "number" &&
          r.earlyCheckoutPenalty > 0
            ? r.earlyCheckoutPenalty
            : 0;
        toast.success("Check-out Successful", {
          description:
            pen > 0
              ? `Early checkout penalty ${formatMoney(pen, currency)} included on folio. Room set to cleaning.`
              : "Grand Oryx — invoice issued and room set to cleaning.",
        });
        router.refresh();
      } else {
        toast.error(r.message);
      }
    });
  }

  const isIn = mode === "check-in";
  return (
    <button
      type="button"
      className={isIn ? BTN_PRIMARY_EMERALD : BTN_PRIMARY_CYAN}
      disabled={pending}
      onClick={run}
    >
      {pending ? "…" : isIn ? "Check In" : "Check Out"}
    </button>
  );
}
