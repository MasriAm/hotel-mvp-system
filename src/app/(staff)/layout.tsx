import { StaffNav } from "@/components/StaffNav";

export const dynamic = "force-dynamic";

/**
 * D1 - DESCRIBE: Staff route shell with left sidebar and scrollable main pane on a soft gray canvas.
 * D2 - DECIDE: All authenticated modules share one enterprise-style frame without changing how children fetch data.
 * D3 - DESIGN: `min-h-screen bg-gray-50` outer flex; `StaffNav` + `main` with responsive padding; children unchanged structurally.
 */
export default function StaffLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50 lg:flex-row">
      <StaffNav />
      <main className="min-h-screen flex-1 overflow-x-auto px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
