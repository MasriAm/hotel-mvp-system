"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import {
  checkInBookingAction,
  checkOutAndCreateInvoice,
} from "@/lib/actions";
import { BTN_PRIMARY_CYAN, BTN_PRIMARY_EMERALD } from "@/lib/ui-classes";

/**
 * D1 - DESCRIBE: Primary check-in / check-out CTAs with Sonner feedback and in-place `router.refresh()`.
 * D2 - DECIDE: Server actions enforce legal transitions; UI only surfaces success/error toasts (Grand Oryx).
 * D3 - DESIGN: Emerald for arrival, cyan for departure; preserves URL (no navigation) so `curr` stays put.
 */
export function BookingCheckInOutButtons({
  bookingId,
  mode,
}: {
  bookingId: string;
  mode: "check-in" | "check-out";
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function run() {
    startTransition(async () => {
      if (mode === "check-in") {
        const r = await checkInBookingAction(bookingId);
        if (r.ok) {
          toast.success("Guest checked in", {
            description: "Grand Oryx — room is now occupied.",
          });
          router.refresh();
        } else {
          toast.error(r.message);
        }
        return;
      }

      const r = await checkOutAndCreateInvoice({ bookingId });
      if (r.ok) {
        toast.success("Checked out", {
          description: "Grand Oryx — invoice issued and room set to cleaning.",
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
