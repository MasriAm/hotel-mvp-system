"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MaterialIcon } from "@/components/MaterialIcon";

/**
 * D1 - DESCRIBE: Renders primary app routes with `usePathname`-driven active styling; optional Admin link when `isAdmin` is true.
 * D2 - DECIDE: Active route feedback is purely visual—URLs and middleware behavior stay unchanged.
 * D3 - DESIGN: `rounded-xl` rows with Material Icons Round; active = cyan wash + left border; Billing after Invoices.
 */
export function StaffNavLinks({ isAdmin }: { isAdmin: boolean }) {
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
      className={`${itemClass(href)} ${emphasize ? "font-semibold" : ""}`}
      href={href}
    >
      <MaterialIcon
        key={`${pathname}-${href}-${icon}`}
        name={icon}
        className={`!text-xl ${active(href) ? "text-cyan-600" : "text-gray-400"}`}
      />
      {label}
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
        <NavItem href="/admin/settings" label="Admin" icon="settings" />
      ) : null}
    </nav>
  );
}
