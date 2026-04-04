"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

/**
 * D1 - DESCRIBE: Lightweight interval that calls `router.refresh()` so server components pick up live DB changes.
 * D2 - DECIDE: 30s default balances freshness vs load; no polling of APIs—Next handles RSC invalidation.
 * D3 - DESIGN: Renders nothing; clears interval on unmount to avoid leaks on client navigations.
 */
export function StaffRouteAutoRefresh({
  intervalMs = 30_000,
}: {
  intervalMs?: number;
}) {
  const router = useRouter();
  const idRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    idRef.current = setInterval(() => {
      router.refresh();
    }, intervalMs);
    return () => {
      if (idRef.current) clearInterval(idRef.current);
    };
  }, [router, intervalMs]);

  return null;
}
