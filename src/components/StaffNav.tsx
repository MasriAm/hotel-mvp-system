import { getSession } from "@/lib/auth";
import { logoutAction } from "@/lib/auth-actions";
import { StaffNavLinks } from "@/components/StaffNavLinks";

/**
 * D1 - DESCRIBE: Left sidebar shell with brand, session-gated nav links, and logout—layout only; links delegate to `StaffNavLinks` for active UI.
 * D2 - DECIDE: Staff still load `getSession()` once here; role gates Admin link without touching auth logic.
 * D3 - DESIGN: `bg-white`, `border-r border-gray-100`, flex column; logout as full-width `rounded-xl` slate button posting to `logoutAction`.
 */
export async function StaffNav() {
  const session = await getSession();
  if (!session) {
    return null;
  }

  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-gray-100 bg-white ring-1 ring-gray-900/5 lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:border-b-0 lg:border-r lg:shadow-[0_8px_30px_rgb(0,0,0,0.03)]">
      <div className="flex flex-1 flex-col gap-8 p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Operations
          </p>
          <p className="mt-1 text-lg font-bold tracking-tight text-gray-900">
            Grand Oryx
          </p>
          <p className="mt-0.5 truncate text-xs text-gray-500" title={session.username}>
            {session.username}
          </p>
        </div>
        <StaffNavLinks isAdmin={session.role === "admin"} />
      </div>
      <div className="border-t border-gray-100 p-4">
        <form action={logoutAction}>
          <button
            type="submit"
            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-[0_4px_20px_rgb(0,0,0,0.04)] ring-1 ring-gray-900/5 transition-all duration-200 hover:bg-gray-50 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2"
          >
            Log out
          </button>
        </form>
      </div>
    </aside>
  );
}
