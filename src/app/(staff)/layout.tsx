import { Suspense } from "react";
import { DemoModeBanner } from "@/components/dashboard/DemoModeBanner";
import { StaffNav } from "@/components/StaffNav";
import { StaffHeaderBar } from "@/components/staff/StaffHeaderBar";
import { StaffRouteNotice } from "@/components/staff/StaffRouteNotice";
import { StaffOperationsSync } from "@/components/staff/StaffOperationsSync";
import { getStaffCurrency } from "@/lib/currency-server";

export const dynamic = "force-dynamic";

/**
 * D1 - DESCRIBE: Staff route shell with sidebar, sticky top bar (brand + currency + search), and scrollable main pane on a soft gray canvas.
 * D2 - DECIDE: `getStaffCurrency` hydrates the toggle from cookie/`?curr=`; navigation links preserve `curr` via `StaffNavLinks`.
 * D3 - DESIGN: `lg:flex-row` sidebar + column; frosted `header`; `main` keeps `max-w-6xl` alignment.
 */
export default async function StaffLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const currency = await getStaffCurrency();

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 lg:flex-row">
      <StaffOperationsSync intervalMs={30_000} />
      <StaffNav currency={currency} />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/85 px-4 py-3 shadow-[0_8px_30px_rgb(0,0,0,0.03)] backdrop-blur-lg sm:px-6 lg:px-10">
          <StaffHeaderBar initialCurrency={currency} />
        </header>
        <DemoModeBanner />
        <Suspense fallback={null}>
          <StaffRouteNotice />
        </Suspense>
        <main lang="en" className="min-h-screen flex-1 overflow-x-auto px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
