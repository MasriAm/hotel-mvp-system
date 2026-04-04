/**
 * D1 - DESCRIBE: Renders one-off success or error banners driven by URL search params after server actions redirect.
 * D2 - DECIDE: Staff need immediate feedback after create/update without adding client-side toast libraries.
 * D3 - DESIGN: Card-like alerts on gray-50 pages: soft borders, rounded-2xl, semantic text colors—no logic changes.
 */
export function QueryAlerts(props: {
  error?: string;
  saved?: boolean;
  /** When true with `saved`, copy reflects registering the guest as VIP (create flow). */
  vipSaved?: boolean;
  deleted?: boolean;
  maintenance?: boolean;
  resolvedMaintenance?: boolean;
}) {
  const {
    error,
    saved,
    vipSaved,
    deleted,
    maintenance,
    resolvedMaintenance,
  } = props;

  if (error) {
    return (
      <div
        className="rounded-2xl border border-red-100 bg-white p-4 text-sm text-red-800 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200"
        role="alert"
      >
        {error}
      </div>
    );
  }
  if (saved && vipSaved) {
    return (
      <div
        className="rounded-2xl border border-amber-100 bg-gradient-to-r from-amber-50/80 to-white p-4 text-sm font-medium text-amber-950 ring-1 ring-amber-900/10 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200"
        role="status"
      >
        Guest saved as VIP. They will show the gold badge and priority treatment on
        arrivals and the dashboard.
      </div>
    );
  }
  if (saved) {
    return (
      <div
        className="rounded-2xl border border-emerald-100 bg-white p-4 text-sm font-medium text-emerald-800 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200"
        role="status"
      >
        Saved successfully.
      </div>
    );
  }
  if (deleted) {
    return (
      <div className="rounded-2xl border border-emerald-100 bg-white p-4 text-sm font-medium text-emerald-800 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200">
        Deleted successfully.
      </div>
    );
  }
  if (maintenance) {
    return (
      <div className="rounded-2xl border border-amber-100 bg-white p-4 text-sm font-medium text-amber-900 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200">
        Maintenance logged and room marked unavailable for booking.
      </div>
    );
  }
  if (resolvedMaintenance) {
    return (
      <div className="rounded-2xl border border-emerald-100 bg-white p-4 text-sm font-medium text-emerald-800 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200">
        Maintenance resolved. Room is back in inventory.
      </div>
    );
  }
  return null;
}
