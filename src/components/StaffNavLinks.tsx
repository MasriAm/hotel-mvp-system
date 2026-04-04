"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MaterialIcon } from "@/components/MaterialIcon";
import type { StaffCurrency } from "@/lib/currency-utils";
import { withStaffCurrencyQuery } from "@/lib/currency-utils";

/**
 * D1 - DESCRIBE: Renders primary app routes with `usePathname`-driven active styling; Admin link only when `isAdmin` (JWT `role === "admin"`).
 * D2 - DECIDE: `withStaffCurrencyQuery` appends `?curr=usd` or `?curr=local`; `collapsed` uses `title` for icon-only tooltips on `lg`.
 * D3 - DESIGN: `rounded-xl` rows with Material Icons Round; active = cyan wash + left border; Billing after Invoices.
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
    <Link
      className={`${itemClass(href)} ${emphasize ? "font-semibold" : ""} ${collapsed ? "lg:justify-center lg:gap-0 lg:px-2" : ""}`}
      href={withStaffCurrencyQuery(href, currency)}
      scroll={false}
      title={collapsed ? label : undefined}
    >
      <MaterialIcon
        key={`${pathname}-${href}-${icon}`}
        name={icon}
        className={`!text-xl shrink-0 ${active(href) ? "text-cyan-600" : "text-gray-400"}`}
      />
      <span className={collapsed ? "lg:sr-only" : ""}>{label}</span>
    </Link>
  );

  return (
    <nav className="flex flex-col gap-1" aria-label="Main">
      <NavItem href="/dashboard" label="Dashboard" icon="dashboard" />
      <NavItem href="/services" label="Services" icon="room_service" emphasize />
      <NavItem href="/rooms" label="Rooms" icon="bed" />
      <NavItem href="/guests" label="Guests" icon="people" />
      <NavItem href="/bookings" label="Bookings" icon="event" />
      <NavItem href="/invoices" label="Invoices" icon="receipt_long" />
      <NavItem href="/billing" label="Billing" icon="payments" />
      <NavItem href="/calendar" label="Calendar" icon="calendar_month" />
      {isAdmin ? (
        <NavItem href="/admin/settings" label="Management" icon="settings" />
      ) : null}
    </nav>
  );
}
