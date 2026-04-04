/**
 * D1 - DESCRIBE: Placeholder admin-only settings screen; staff users never reach it because middleware enforces role.
 * D2 - DECIDE: Product needs a visible admin surface for future hotel-wide config without mixing it into front-desk flows.
 * D3 - DESIGN: Static server component text; expand here when new admin features ship.
 */
export default function AdminSettingsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-white">Admin settings</h1>
      <p className="text-sm text-slate-400">
        This area is restricted to users with the <strong>admin</strong> role.
        Staff accounts are redirected to the dashboard if they try to open this
        URL.
      </p>
      <p className="text-sm text-slate-400">
        Hook hotel-wide defaults, integrations, or user management here as the
        MVP grows.
      </p>
    </div>
  );
}
