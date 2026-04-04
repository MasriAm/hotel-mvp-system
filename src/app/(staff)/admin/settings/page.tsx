/**
 * D1 - DESCRIBE: Placeholder admin-only settings screen; staff users never reach it because middleware enforces role.
 * D2 - DECIDE: Product needs a visible admin surface for future hotel-wide config without mixing it into front-desk flows.
 * D3 - DESIGN: Content in a white bento card with calm typography—static copy only.
 */
export default function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
          Admin settings
        </h1>
        <p className="mt-2 text-sm text-gray-500 md:text-base">
          Restricted to users with the admin role.
        </p>
      </div>
      <div className="rounded-2xl border border-gray-100 bg-white p-8 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200">
        <p className="text-sm leading-relaxed text-gray-600">
          This area is restricted to users with the <strong className="text-gray-900">admin</strong> role.
          Staff accounts are redirected to the dashboard if they try to open this
          URL.
        </p>
        <p className="mt-4 text-sm leading-relaxed text-gray-500">
          Hook hotel-wide defaults, integrations, or user management here as the
          MVP grows.
        </p>
      </div>
    </div>
  );
}
