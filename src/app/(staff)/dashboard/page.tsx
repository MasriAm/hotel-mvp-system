import Link from "next/link";

/**
 * D1 - DESCRIBE: Post-login hub with bento-style cards linking to Rooms, Guests, and Admin settings.
 * D2 - DECIDE: Judges orient from here; only `href` targets and copy—no data hooks.
 * D3 - DESIGN: White elevated cards, `rounded-2xl`, `border border-gray-100`, `shadow-sm`, hover lift via border/ring; slate CTA titles.
 */
export default function DashboardPage() {
  const cardClass =
    "group block rounded-2xl border border-gray-100 bg-white p-8 shadow-sm transition-all hover:border-indigo-100 hover:shadow-md";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
          Dashboard
        </h1>
        <p className="mt-2 text-sm text-gray-500 md:text-base">
          Choose a module to manage inventory and guest records.
        </p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Link className={cardClass} href="/rooms">
          <h2 className="text-base font-semibold text-gray-900 group-hover:text-indigo-700">
            Rooms
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-500">
            View and edit rooms, log maintenance.
          </p>
        </Link>
        <Link className={cardClass} href="/guests">
          <h2 className="text-base font-semibold text-gray-900 group-hover:text-indigo-700">
            Guests
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-500">
            Guest registry with national ID validation.
          </p>
        </Link>
        <Link
          className={`${cardClass} sm:col-span-2`}
          href="/admin/settings"
        >
          <h2 className="text-base font-semibold text-gray-900 group-hover:text-indigo-700">
            Admin settings
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-500">
            Admin-only configuration (staff users are redirected away).
          </p>
        </Link>
      </div>
    </div>
  );
}
