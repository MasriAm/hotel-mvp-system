import { GlobalSearchBar } from "@/components/GlobalSearchBar";
import { StaffNav } from "@/components/StaffNav";

export const dynamic = "force-dynamic";

/**
 * D1 - DESCRIBE: Staff route shell with sidebar, sticky top search bar, and scrollable main pane on a soft gray canvas.
 * D2 - DECIDE: Global search stays visible while scrolling long guest or invoice lists without a second navigation pattern.
 * D3 - DESIGN: `lg:flex-row` sidebar + column; sticky frosted `header` (`backdrop-blur-md`, `bg-white/80`, `z-50`) wraps `GlobalSearchBar`; `main` keeps `max-w-6xl` alignment.
 */
export default function StaffLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50 lg:flex-row">
      <StaffNav />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/80 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-10">
          <div className="mx-auto flex max-w-6xl items-center justify-end gap-4">
            <GlobalSearchBar />
          </div>
        </header>
        <main className="min-h-screen flex-1 overflow-x-auto px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
