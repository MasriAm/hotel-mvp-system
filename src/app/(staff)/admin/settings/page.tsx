import Link from "next/link";
import { redirect } from "next/navigation";
import { PromoCodesAdmin } from "@/components/admin/PromoCodesAdmin";
import { getSession } from "@/lib/auth";
import {
  getPromoCodesForAdmin,
  type PromoCodeRow,
} from "@/lib/promo-actions";

/**
 * D1 - DESCRIBE: Admin-only settings with Task 13 promo management and static access copy.
 * D2 - DECIDE: Middleware enforces `admin` role; `getPromoCodesForAdmin` double-checks session.
 * D3 - DESIGN: Stacked bento sections; promo table uses `PromoCodesAdmin` client island.
 */
export default async function AdminSettingsPage() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    redirect("/dashboard");
  }

  let promoRows: PromoCodeRow[] = [];
  try {
    promoRows = await getPromoCodesForAdmin();
  } catch {
    redirect("/dashboard");
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
          Admin settings
        </h1>
        <p className="mt-2 text-sm text-gray-500 md:text-base">
          Restricted to users with the admin role.{" "}
          <Link
            href="/dashboard"
            className="font-medium text-cyan-700 hover:underline"
          >
            Back to dashboard
          </Link>
        </p>
      </div>

      <div className="rounded-2xl border border-gray-100 bg-white p-8 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200">
        <p className="text-sm leading-relaxed text-gray-600">
          This area is restricted to users with the{" "}
          <strong className="text-gray-900">admin</strong> role. Staff accounts
          are redirected to the dashboard if they try to open this URL.
        </p>
        <p className="mt-4 text-sm leading-relaxed text-gray-500">
          Hotel-wide defaults and integrations can extend this surface as the
          MVP grows.
        </p>
      </div>

      <PromoCodesAdmin initialRows={promoRows} />
    </div>
  );
}
