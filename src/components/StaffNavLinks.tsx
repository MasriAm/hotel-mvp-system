"use client";

import { usePathname } from "next/navigation";
import { MaterialIcon } from "@/components/MaterialIcon";
import type { StaffCurrency } from "@/lib/currency-utils";
import { withStaffCurrencyQuery } from "@/lib/currency-utils";

/**
 * D1 - DESCRIBE: Primary app routes with `usePathname`-driven active styling; admin-only links gated by `isAdmin`.
 * D2 - DECIDE: `desk_staff` / `staff` see Dashboard, Rooms, Guests, Bookings, Calendar only. Admins also get Services, Invoices, Billing, Management (promo codes live under Management `/admin/settings`).
 * D3 - DESIGN: `withStaffCurrencyQuery` appends `?curr=`; `rounded-xl` rows; active = cyan wash + left border. Uses `<a>` (full navigation) so routes like `/invoices` always load reliably.
 */
export function StaffNavLinks({
  isAdmin,
  currency,
  collapsed = false,
}: {
  isAdmin: boolean;
  currency: StaffCurrency;
  collapsed?: boolean;
}) {
  const pathname = usePathname();

  const active = (href: string) => {
    const p = pathname.replace(/\/$/, "") || "/";
    if (href === "/dashboard") return p === "/dashboard";
    if (href === "/admin/settings") return p.startsWith("/admin");
    if (href === "/calendar") return p === "/calendar" || p.startsWith("/calendar/");
    return p === href || p.startsWith(`${href}/`);
  };

  const itemClass = (href: string) =>
    [
      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 border-l-4",
      active(href)
        ? "border-cyan-500 bg-cyan-50 text-cyan-900"
        : "border-transparent text-gray-600 hover:bg-gray-50 hover:text-gray-900",
    ].join(" ");

  const NavItem = ({
    href,
    label,
    icon,
    emphasize,
  }: {
    href: string;
    label: string;
    icon: string;
    emphasize?: boolean;
  }) => (
    <a
      className={`${itemClass(href)} ${emphasize ? "font-semibold" : ""} ${collapsed ? "lg:justify-center lg:gap-0 lg:px-2" : ""}`}
      href={withStaffCurrencyQuery(href, currency)}
      title={collapsed ? label : undefined}
    >
      <MaterialIcon
        name={icon}
        className={`!text-xl shrink-0 ${active(href) ? "text-cyan-600" : "text-gray-400"}`}
      />
      <span className={collapsed ? "lg:sr-only" : ""}>{label}</span>
    </a>
  );

  return (
    <nav className="flex flex-col gap-1" aria-label="Main">
      <NavItem href="/dashboard" label="Dashboard" icon="dashboard" />
      {isAdmin ? (
        <NavItem href="/services" label="Services" icon="room_service" emphasize />
      ) : null}
      <NavItem href="/rooms" label="Rooms" icon="bed" />
      <NavItem href="/guests" label="Guests" icon="people" />
      <NavItem href="/bookings" label="Bookings" icon="event" />
      {isAdmin ? (
        <>
          <NavItem href="/invoices" label="Invoices" icon="receipt_long" />
          <NavItem href="/billing" label="Billing" icon="payments" />
        </>
      ) : null}
      <NavItem href="/calendar" label="Calendar" icon="calendar_month" />
      {isAdmin ? (
        <NavItem href="/admin/settings" label="Management" icon="settings" />
      ) : null}
    </nav>
  );
}
