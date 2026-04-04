"use client";

import { useRouter } from "next/navigation";

/**
 * D1 - DESCRIBE: Triggers `router.refresh()` so the current server component tree re-fetches without a full navigation.
 * D2 - DECIDE: Dashboard “live” feel without websockets—same data layer, new read after click.
 * D3 - DESIGN: Stateless button; Tailwind matches primary outline controls in the bento layout.
 */
export function RefreshPageButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.refresh()}
      className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-[0_4px_20px_rgb(0,0,0,0.04)] ring-1 ring-gray-900/5 transition-all duration-200 hover:bg-gray-50 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2"
    >
      Refresh
    </button>
  );
}
