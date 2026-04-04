import Link from "next/link";
import { BookPageClient } from "@/components/book/BookPageClient";

/**
 * D1 - DESCRIBE: Public Grand Oryx reservation surface — hero + multi-step `BookPageClient` (no staff session).
 * D2 - DECIDE: Confirmed stays via `submitPublicBookingAction`; staff login linked for operations.
 * D3 - DESIGN: Stitch-style hero, soft gradient canvas, breathable spacing; Poppins via root layout.
 */
export default function BookPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50/90">
      <header className="border-b border-gray-100/90 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-end sm:justify-between sm:px-8 lg:py-14">
          <div className="max-w-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-cyan-700/90">
              Grand Oryx
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl lg:text-[2.75rem] lg:leading-tight">
              Experience the Grand Oryx
            </h1>
            <p className="mt-5 text-base leading-relaxed text-gray-500 sm:text-lg">
              A quiet luxury retreat in Al Ain — reserve your dates, unlock
              exclusive offers, and arrive to seamless hospitality.
            </p>
          </div>
          <Link
            href="/login"
            className="inline-flex shrink-0 items-center justify-center rounded-2xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] ring-1 ring-gray-900/5 transition-all hover:border-cyan-200 hover:bg-cyan-50/50"
          >
            Staff login
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <BookPageClient />
      </main>

      <footer className="border-t border-gray-100 bg-white/60 py-10 text-center text-xs text-gray-400">
        Grand Oryx Hotel · Al Ain · United Arab Emirates
      </footer>
    </div>
  );
}
