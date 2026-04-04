"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

/**
 * D1 - DESCRIBE: Reads `?notice=forbidden` after RBAC redirects and shows a Sonner error, then strips the param.
 * D2 - DECIDE: `router.replace` keeps `curr` and other query keys intact via `URLSearchParams`.
 * D3 - DESIGN: One-shot toast; ref avoids duplicate toasts under React Strict Mode.
 */
export function StaffRouteNotice() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const fired = useRef(false);

  useEffect(() => {
    if (searchParams.get("notice") !== "forbidden") {
      fired.current = false;
      return;
    }
    if (fired.current) return;
    fired.current = true;
    toast.error("Access denied", {
      description: "This area is restricted to administrators only.",
    });
    const next = new URLSearchParams(searchParams.toString());
    next.delete("notice");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [searchParams, pathname, router]);

  return null;
}
