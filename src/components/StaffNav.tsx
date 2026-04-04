import Link from "next/link";
import { getSession } from "@/lib/auth";
import { logoutAction } from "@/lib/auth-actions";

/**
 * D1 - DESCRIBE: Top navigation for authenticated staff with links to core modules, optional admin entry, and logout.
 * D2 - DECIDE: Every protected page shares the same shell so judges see a consistent product during navigation.
 * D3 - DESIGN: Async server component reads `getSession()`; renders admin link only when `role === 'admin'`; logout uses a form POST to `logoutAction`.
 */
export async function StaffNav() {
  const session = await getSession();
  if (!session) {
    return null;
  }

  const linkClass =
    "text-sm font-medium text-slate-200 hover:text-white underline-offset-4 hover:underline";

  return (
    <header className="border-b border-slate-800 bg-slate-950">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <span className="text-sm font-semibold tracking-tight text-white">
          Hotel MVP
        </span>
        <nav className="flex flex-wrap items-center gap-4">
          <Link className={linkClass} href="/dashboard">
            Dashboard
          </Link>
          <Link className={linkClass} href="/rooms">
            Rooms
          </Link>
          <Link className={linkClass} href="/guests">
            Guests
          </Link>
          {session.role === "admin" ? (
            <Link className={linkClass} href="/admin/settings">
              Admin
            </Link>
          ) : null}
          <form action={logoutAction}>
            <button
              type="submit"
              className="rounded-md border border-slate-600 bg-slate-900 px-3 py-1.5 text-sm text-slate-100 hover:bg-slate-800"
            >
              Log out
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}
