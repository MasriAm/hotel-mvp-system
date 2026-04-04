import Link from "next/link";

/**
 * D1 - DESCRIBE: Landing hub after login with links into rooms, guests, and admin settings (for admins).
 * D2 - DECIDE: Judges need a clear home that orients the team during the pitch without hunting the nav.
 * D3 - DESIGN: Server component; uses `getSession` indirectly via parent layout; static link grid with Tailwind cards.
 */
export default function DashboardPage() {
  const cardClass =
    "block rounded-lg border border-slate-800 bg-slate-900/50 p-4 hover:border-sky-700/60";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-400">
          Choose a module to manage inventory and guest records.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link className={cardClass} href="/rooms">
          <h2 className="font-medium text-sky-300">Rooms</h2>
          <p className="mt-1 text-sm text-slate-400">
            View and edit rooms, log maintenance.
          </p>
        </Link>
        <Link className={cardClass} href="/guests">
          <h2 className="font-medium text-sky-300">Guests</h2>
          <p className="mt-1 text-sm text-slate-400">
            Guest registry with national ID validation.
          </p>
        </Link>
        <Link className={cardClass} href="/admin/settings">
          <h2 className="font-medium text-amber-200/90">Admin settings</h2>
          <p className="mt-1 text-sm text-slate-400">
            Admin-only configuration (staff users are redirected away).
          </p>
        </Link>
      </div>
    </div>
  );
}
