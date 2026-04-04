import { GlobalSearchBar } from "@/components/GlobalSearchBar";
import { CurrencyToggle } from "@/components/staff/CurrencyToggle";
import type { StaffCurrency } from "@/lib/currency-utils";

/**
 * D1 - DESCRIBE: Sticky staff header row with brand lockup, currency segmented control, and global search.
 * D2 - DECIDE: Currency is SSR-hydrated from `getStaffCurrency` and kept in sync with `?curr=` via `CurrencyToggle`.
 * D3 - DESIGN: Flex wrap on narrow widths; search flexes; toggle sits between brand and search on wide screens.
 */
export function StaffHeaderBar({
  initialCurrency,
}: {
  initialCurrency: StaffCurrency;
}) {
  return (
    <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-indigo-600 text-white shadow-sm ring-1 ring-gray-900/5"
          aria-hidden
        >
          <svg
            className="h-6 w-6"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden
          >
            <path d="M12 3L2 9v12h6v-7h8v7h6V9L12 3zm0 2.18l6 3.6V19h-2v-7H8v7H6v-10.22l6-3.6z" />
          </svg>
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold tracking-tight text-gray-900">
            Grand Oryx
          </p>
          <p className="text-xs text-gray-500">Staff</p>
        </div>
      </div>
      <div className="flex flex-1 flex-wrap items-center justify-end gap-3 sm:min-w-0 sm:justify-end">
        <CurrencyToggle initialCurrency={initialCurrency} />
        <div className="w-full min-w-0 sm:max-w-md lg:max-w-lg">
          <GlobalSearchBar currency={initialCurrency} />
        </div>
      </div>
    </div>
  );
}
