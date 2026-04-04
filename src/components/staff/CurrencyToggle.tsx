"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import type { StaffCurrency } from "@/lib/currency-utils";

/**
 * D1 - DESCRIBE: Segmented control that writes `?curr=usd` or `?curr=local`, preserving all other query keys.
 * D2 - DECIDE: `router.replace` + `refresh` so middleware can set `hms_currency`; Local must not omit `curr` or the USD cookie sticks.
 * D3 - DESIGN: Pill-style segment; cyan active state aligned with staff chrome.
 */
export function CurrencyToggle({
  initialCurrency,
}: {
  initialCurrency: StaffCurrency;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const active: StaffCurrency =
    searchParams.get("curr") === "usd"
      ? "usd"
      : searchParams.get("curr") === "local"
        ? "local"
        : initialCurrency;

  const setCurrency = useCallback(
    (next: StaffCurrency) => {
      const p = new URLSearchParams(searchParams.toString());
      p.set("curr", next === "usd" ? "usd" : "local");
      const q = p.toString();
      router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
      router.refresh();
    },
    [pathname, router, searchParams],
  );

  return (
    <div
      className="inline-flex shrink-0 rounded-full border border-gray-200 bg-gray-50/90 p-0.5 shadow-sm ring-1 ring-gray-900/5"
      role="group"
      aria-label="Display currency"
    >
      <button
        type="button"
        onClick={() => setCurrency("local")}
        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
          active === "local"
            ? "bg-white text-cyan-800 shadow-sm ring-1 ring-gray-200"
            : "text-gray-500 hover:text-gray-800"
        }`}
      >
        Local
      </button>
      <button
        type="button"
        onClick={() => setCurrency("usd")}
        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
          active === "usd"
            ? "bg-white text-cyan-800 shadow-sm ring-1 ring-gray-200"
            : "text-gray-500 hover:text-gray-800"
        }`}
      >
        USD
      </button>
    </div>
  );
}
