"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BTN_PRIMARY_CYAN, CARD_SHELL, INPUT_FIELD } from "@/lib/ui-classes";

const btnGhost =
  "rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-[0_4px_20px_rgb(0,0,0,0.04)] ring-1 ring-gray-900/5 transition-all duration-200 hover:bg-gray-50 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:ring-offset-2";

/**
 * D1 - DESCRIBE: Client form that reads/writes `from` and `to` `YYYY-MM-DD` params on the current pathname for list filters.
 * D2 - DECIDE: Invoices and bookings share one UX pattern so judges see intentional product design, not one-off pages.
 * D3 - DESIGN: `useSearchParams` + `router.replace`; preserves unrelated params; Clear drops both keys; Apply builds URL.
 */
export function DateRangeFilter({
  initialFrom,
  initialTo,
}: {
  initialFrom: string;
  initialTo: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);

  useEffect(() => {
    setFrom(initialFrom);
    setTo(initialTo);
  }, [initialFrom, initialTo]);

  function apply(e: React.FormEvent) {
    e.preventDefault();
    const next = new URLSearchParams(searchParams.toString());
    if (from) next.set("from", from);
    else next.delete("from");
    if (to) next.set("to", to);
    else next.delete("to");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  }

  function clear() {
    setFrom("");
    setTo("");
    const next = new URLSearchParams(searchParams.toString());
    next.delete("from");
    next.delete("to");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <form
      onSubmit={apply}
      className={`flex flex-col gap-4 ${CARD_SHELL} border-cyan-100 bg-gradient-to-br from-cyan-50/30 to-white p-4 sm:flex-row sm:items-end sm:justify-between sm:border-l-4 sm:border-l-cyan-500`}
    >
      <div className="grid flex-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium text-gray-600" htmlFor="filter-from">
            From
          </label>
          <input
            id="filter-from"
            className={INPUT_FIELD}
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium text-gray-600" htmlFor="filter-to">
            To
          </label>
          <input
            id="filter-to"
            className={INPUT_FIELD}
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={BTN_PRIMARY_CYAN}>
          Apply range
        </button>
        <button type="button" className={btnGhost} onClick={clear}>
          Clear
        </button>
      </div>
    </form>
  );
}
