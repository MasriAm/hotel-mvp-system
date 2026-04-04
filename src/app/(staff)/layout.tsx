import { GlobalSearchBar } from "@/components/GlobalSearchBar";
import { StaffNav } from "@/components/StaffNav";

export const dynamic = "force-dynamic";

/**
 * D1 - DESCRIBE: Staff route shell with sidebar, sticky top bar (brand + global search), and scrollable main pane on a soft gray canvas.
 * D2 - DECIDE: Global search stays visible while scrolling long guest or invoice lists without a second navigation pattern.
 * D3 - DESIGN: `lg:flex-row` sidebar + column; sticky frosted `header` wraps brand lockup + `GlobalSearchBar`; `main` keeps `max-w-6xl` alignment.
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
        <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/85 px-4 py-3 shadow-[0_8px_30px_rgb(0,0,0,0.03)] backdrop-blur-lg sm:px-6 lg:px-10">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-indigo-600 text-white shadow-sm ring-1 ring-gray-900/5"
                aria-hidden
              >
                <svg
                  className="h-6 w-6"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden
                >
                  <path d="M12 3L2 9v12h6v-7h8v7h6V9L12 3zm0 2.18l6 3.6V19h-2v-7H8v7H6v-10.22l6-3.6z" />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold tracking-tight text-gray-900">
                  Grand Oryx
                </p>
                <p className="text-xs text-gray-500">Staff</p>
              </div>
            </div>
            <div className="flex min-w-0 flex-1 justify-end sm:max-w-md lg:max-w-lg">
              <GlobalSearchBar />
            </div>
          </div>
        </header>
        <main className="min-h-screen flex-1 overflow-x-auto px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
