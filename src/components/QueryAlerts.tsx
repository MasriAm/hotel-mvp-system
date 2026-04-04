/**
 * D1 - DESCRIBE: Renders one-off success or error banners driven by URL search params after server actions redirect.
 * D2 - DECIDE: Staff need immediate feedback after create/update without adding client-side toast libraries.
 * D3 - DESIGN: Card-like alerts on gray-50 pages: soft borders, rounded-2xl, semantic text colors—no logic changes.
 */
export function QueryAlerts(props: {
  error?: string;
  saved?: boolean;
  deleted?: boolean;
  maintenance?: boolean;
}) {
  const { error, saved, deleted, maintenance } = props;

  if (error) {
    return (
      <div
        className="rounded-2xl border border-red-100 bg-white p-4 text-sm text-red-800 shadow-sm"
        role="alert"
      >
        {error}
      </div>
    );
  }
  if (saved) {
    return (
      <div className="rounded-2xl border border-emerald-100 bg-white p-4 text-sm font-medium text-emerald-800 shadow-sm">
        Saved successfully.
      </div>
    );
  }
  if (deleted) {
    return (
      <div className="rounded-2xl border border-emerald-100 bg-white p-4 text-sm font-medium text-emerald-800 shadow-sm">
        Deleted successfully.
      </div>
    );
  }
  if (maintenance) {
    return (
      <div className="rounded-2xl border border-amber-100 bg-white p-4 text-sm font-medium text-amber-900 shadow-sm">
        Maintenance logged and room marked unavailable for booking.
      </div>
    );
  }
  return null;
}
