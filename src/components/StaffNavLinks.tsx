"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * D1 - DESCRIBE: Renders primary app routes with `usePathname`-driven active styling; optional Admin link when `isAdmin` is true.
 * D2 - DECIDE: Active route feedback is purely visual—URLs and middleware behavior stay unchanged.
 * D3 - DESIGN: `rounded-xl` rows; active = `bg-indigo-50 text-indigo-700`; inactive = gray hover; Services is second + `font-semibold`; Billing sits after Invoices for visual invoice + CSV exports.
 */
export function StaffNavLinks({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();

  const active = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    if (href === "/admin/settings") return pathname.startsWith("/admin");
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const itemClass = (href: string) =>
    [
      "block rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
      active(href)
        ? "bg-indigo-50 text-indigo-700"
        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900",
    ].join(" ");

  return (
    <nav className="flex flex-col gap-1" aria-label="Main">
      <Link className={itemClass("/dashboard")} href="/dashboard">
        Dashboard
      </Link>
      <Link
        className={`${itemClass("/services")} font-semibold`}
        href="/services"
      >
        Services
      </Link>
      <Link className={itemClass("/rooms")} href="/rooms">
        Rooms
      </Link>
      <Link className={itemClass("/guests")} href="/guests">
        Guests
      </Link>
      <Link className={itemClass("/bookings")} href="/bookings">
        Bookings
      </Link>
      <Link className={itemClass("/invoices")} href="/invoices">
        Invoices
      </Link>
      <Link className={itemClass("/billing")} href="/billing">
        Billing
      </Link>
      <Link className={itemClass("/calendar")} href="/calendar">
        Calendar
      </Link>
      {isAdmin ? (
        <Link className={itemClass("/admin/settings")} href="/admin/settings">
          Admin
        </Link>
      ) : null}
    </nav>
  );
}
