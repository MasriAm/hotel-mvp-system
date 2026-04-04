import { StaffNav } from "@/components/StaffNav";

export const dynamic = "force-dynamic";

/**
 * D1 - DESCRIBE: Wraps all staff-facing routes with the shared top navigation and content width container.
 * D2 - DECIDE: Dashboard, rooms, guests, and admin settings share one shell so navigation stays consistent during the demo.
 * D3 - DESIGN: Server layout; renders `StaffNav` then `{children}` inside a max-width main region.
 */
export default function StaffLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-full flex flex-col bg-slate-950 text-slate-100">
      <StaffNav />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
