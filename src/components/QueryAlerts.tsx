/**
 * D1 - DESCRIBE: Renders one-off success or error banners driven by URL search params after server actions redirect.
 * D2 - DECIDE: Staff need immediate feedback after create/update without adding client-side toast libraries.
 * D3 - DESIGN: Pure presentational; parent passes decoded query strings or undefined.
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
        className="mb-4 rounded-md border border-red-500/50 bg-red-950/50 px-3 py-2 text-sm text-red-100"
        role="alert"
      >
        {error}
      </div>
    );
  }
  if (saved) {
    return (
      <div className="mb-4 rounded-md border border-emerald-500/50 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-100">
        Saved successfully.
      </div>
    );
  }
  if (deleted) {
    return (
      <div className="mb-4 rounded-md border border-emerald-500/50 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-100">
        Deleted successfully.
      </div>
    );
  }
  if (maintenance) {
    return (
      <div className="mb-4 rounded-md border border-amber-500/50 bg-amber-950/40 px-3 py-2 text-sm text-amber-100">
        Maintenance logged and room marked unavailable for booking.
      </div>
    );
  }
  return null;
}
