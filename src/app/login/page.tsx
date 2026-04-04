import { LoginForm } from "@/components/LoginForm";

type Search = { error?: string };

/**
 * D1 - DESCRIBE: Public login route shell—soft gray canvas, optional split hero panel, and the branded `LoginForm` card.
 * D2 - DECIDE: First impression sets trust for operations staff; layout is presentation-only and does not touch `loginAction`.
 * D3 - DESIGN: `bg-gray-50` full viewport; `lg` split with gradient hero + decorative SVG; passes `searchParams.error` into `LoginForm`.
 */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto flex min-h-screen max-w-[1400px] flex-col lg:flex-row">
        <aside className="relative hidden min-h-[220px] flex-1 overflow-hidden lg:flex lg:min-h-screen">
          <div
            className="absolute inset-0 bg-gradient-to-br from-slate-100 via-indigo-50/90 to-gray-100"
            aria-hidden
          />
          <div className="relative z-10 flex h-full flex-col justify-center px-10 py-16 xl:px-16">
            <div className="mx-auto max-w-md">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600/90">
                Grand Oryx
              </p>
              <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-gray-900 xl:text-4xl">
                Where every stay runs like clockwork.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-gray-500">
                Operations console for front desk, housekeeping coordination,
                and real-time property oversight.
              </p>
              <div className="mt-10 overflow-hidden rounded-3xl bg-white/60 p-2 shadow-lg shadow-indigo-900/5 ring-1 ring-white/80 backdrop-blur-sm">
                <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-gradient-to-b from-gray-100 to-indigo-100/50">
                  <HotelHeroIllustration className="h-full w-full text-indigo-300/90" />
                </div>
              </div>
            </div>
          </div>
        </aside>

        <main className="flex flex-1 flex-col items-center justify-center px-5 py-12 sm:px-8 lg:px-12 lg:py-16">
          <LoginForm error={params.error} />
        </main>
      </div>
    </div>
  );
}

/**
 * D1 - DESCRIBE: Large decorative SVG suggesting a hotel skyline and facade for the left-panel visual placeholder.
 * D2 - DECIDE: Avoids stock photos and network requests while matching a premium SaaS marketing panel feel.
 * D3 - DESIGN: Abstract strokes and windows; scales with container; `currentColor` for tinting via `text-*` on parent.
 */
function HotelHeroIllustration({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 400 300"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      <rect width="400" height="300" fill="url(#loginHeroGrad)" />
      <defs>
        <linearGradient
          id="loginHeroGrad"
          x1="0"
          y1="0"
          x2="400"
          y2="300"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#f8fafc" />
          <stop offset="0.5" stopColor="#eef2ff" />
          <stop offset="1" stopColor="#e0e7ff" />
        </linearGradient>
      </defs>
      <g opacity="0.9" stroke="currentColor" strokeWidth="1.25">
        <path d="M40 260V120l60-35 60 35v140" strokeLinejoin="round" />
        <path d="M200 260V100l80-48 80 48v160" strokeLinejoin="round" />
        <path d="M280 260V140l50-28 50 28v120" strokeLinejoin="round" />
      </g>
      <g fill="currentColor" opacity="0.35">
        <rect x="58" y="150" width="10" height="10" rx="1" />
        <rect x="78" y="150" width="10" height="10" rx="1" />
        <rect x="58" y="175" width="10" height="10" rx="1" />
        <rect x="78" y="175" width="10" height="10" rx="1" />
        <rect x="225" y="130" width="12" height="14" rx="1" />
        <rect x="245" y="130" width="12" height="14" rx="1" />
        <rect x="265" y="130" width="12" height="14" rx="1" />
        <rect x="225" y="155" width="12" height="14" rx="1" />
        <rect x="245" y="155" width="12" height="14" rx="1" />
        <rect x="300" y="165" width="10" height="12" rx="1" />
        <rect x="318" y="165" width="10" height="12" rx="1" />
      </g>
      <ellipse
        cx="200"
        cy="275"
        rx="160"
        ry="8"
        fill="currentColor"
        opacity="0.08"
      />
    </svg>
  );
}
