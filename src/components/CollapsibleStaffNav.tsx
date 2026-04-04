"use client";

import { useEffect, useState } from "react";
import { MaterialIcon } from "@/components/MaterialIcon";
import { StaffNavLinks } from "@/components/StaffNavLinks";
import { logoutAction } from "@/lib/auth-actions";
import type { StaffCurrency } from "@/lib/currency-utils";

const STORAGE_KEY = "hms_sidebar_collapsed";

/**
 * D1 - DESCRIBE: Staff sidebar with persisted collapse state (`localStorage`), chevron toggle, and icon-only mode on large screens.
 * D2 - DECIDE: `transition-[width]` keeps the main pane reflow smooth; logout stays a server `action` for cookie clearing.
 * D3 - DESIGN: Expanded shows Operations + brand + username; collapsed shows GO chip + tooltips on nav (`title` from `StaffNavLinks`).
 */
export function CollapsibleStaffNav({
  username,
  isAdmin,
  currency,
}: {
  username: string;
  isAdmin: boolean;
  currency: StaffCurrency;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      if (localStorage.getItem(STORAGE_KEY) === "1") setCollapsed(true);
    } catch {
      /* private mode */
    }
  }, []);

  function toggle() {
    setCollapsed((c) => {
      const next = !c;
      try {
        localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  return (
    <aside
      className={`flex w-full shrink-0 flex-col border-b border-gray-100 bg-white ring-1 ring-gray-900/5 transition-[width] duration-300 ease-out lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r lg:shadow-[0_8px_30px_rgb(0,0,0,0.03)] ${
        collapsed ? "lg:w-[4.5rem]" : "lg:w-64"
      }`}
    >
      <div
        className={`flex flex-1 flex-col gap-6 overflow-hidden p-4 ${collapsed ? "lg:px-2" : "lg:p-6"}`}
      >
        <div className={collapsed ? "lg:sr-only" : ""}>
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">
            Operations
          </p>
          <p className="mt-1 text-lg font-bold tracking-tight text-gray-900">
            Grand Oryx
          </p>
          <p
            className="mt-0.5 truncate text-xs text-gray-500"
            title={username}
          >
            {username}
          </p>
        </div>
        {mounted && collapsed ? (
          <div
            className="hidden lg:flex lg:justify-center"
            title={username}
            aria-hidden
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 text-xs font-bold text-white shadow-sm ring-1 ring-gray-900/5">
              GO
            </span>
          </div>
        ) : null}
        <StaffNavLinks
          isAdmin={isAdmin}
          currency={currency}
          collapsed={collapsed}
        />
      </div>
      <div className="mt-auto border-t border-gray-100 p-2">
        <button
          type="button"
          onClick={toggle}
          className="mb-2 hidden w-full items-center justify-center rounded-xl border border-gray-200 bg-white py-2 text-gray-600 shadow-sm transition hover:bg-gray-50 lg:flex"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
        >
          <MaterialIcon
            name={collapsed ? "chevron_right" : "chevron_left"}
            className="!text-xl"
          />
        </button>
        <form action={logoutAction}>
          <button
            type="submit"
            title="Log out"
            className={`flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-[0_4px_20px_rgb(0,0,0,0.04)] ring-1 ring-gray-900/5 transition-all duration-200 hover:bg-gray-50 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:ring-offset-2 ${collapsed ? "lg:px-2" : ""}`}
          >
            <span className={collapsed ? "lg:sr-only" : ""}>Log out</span>
            {collapsed ? (
              <MaterialIcon
                name="logout"
                className="hidden !text-xl lg:inline"
                aria-hidden
              />
            ) : null}
          </button>
        </form>
      </div>
    </aside>
  );
}
