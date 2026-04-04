"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

type PulsePayload = {
  roomsDigest: string;
  latestServiceRequestId: string | null;
  latestServiceRoomNumber: string | null;
};

/**
 * D1 - DESCRIBE: Polls `/api/staff/pulse` on the Task 12 interval, compares digests, and refreshes the RSC tree.
 * D2 - DECIDE: Toasts only when room inventory or the newest service request changes—avoids noise on unrelated refreshes.
 * D3 - DESIGN: Grand Oryx copy; `router.refresh()` keeps lists aligned with Supabase after notifications.
 */
export function StaffOperationsSync({
  intervalMs = 30_000,
}: {
  intervalMs?: number;
}) {
  const router = useRouter();
  const baseline = useRef<PulsePayload | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function tick() {
      try {
        const res = await fetch("/api/staff/pulse", {
          credentials: "same-origin",
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as PulsePayload;

        if (baseline.current) {
          if (data.roomsDigest !== baseline.current.roomsDigest) {
            toast.info("Room status updated", {
              description: "Grand Oryx — inventory has changed.",
            });
          }
          const prevSr = baseline.current.latestServiceRequestId;
          const nextSr = data.latestServiceRequestId;
          if (nextSr && nextSr !== prevSr) {
            const rn = data.latestServiceRoomNumber ?? "?";
            toast.info(`New room service request — Room ${rn}`, {
              description: "Grand Oryx Operations",
            });
          }
        }

        baseline.current = {
          roomsDigest: data.roomsDigest,
          latestServiceRequestId: data.latestServiceRequestId,
          latestServiceRoomNumber: data.latestServiceRoomNumber,
        };

        router.refresh();
      } catch {
        /* ignore transient network errors */
      }
    }

    const id = setInterval(tick, intervalMs);
    void tick();
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [router, intervalMs]);

  return null;
}
