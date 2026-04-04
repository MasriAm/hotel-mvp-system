import { getSession } from "@/lib/auth";
import { CollapsibleStaffNav } from "@/components/CollapsibleStaffNav";
import type { StaffCurrency } from "@/lib/currency-utils";
import { getStaffCurrency } from "@/lib/currency-server";

/**
 * D1 - DESCRIBE: Left sidebar shell with collapsible chrome (`CollapsibleStaffNav`), session-gated links, and RBAC for Management.
 * D2 - DECIDE: `session.role === "admin"` gates Services, Invoices, Billing, and Management; middleware blocks `/admin`, `/billing`, `/invoices`, `/services` for non-admins.
 * D3 - DESIGN: Client island handles width transition + `localStorage`; server supplies identity + currency only.
 */
export async function StaffNav(props?: { currency?: StaffCurrency }) {
  const currencyProp = props?.currency;
  const session = await getSession();
  if (!session) {
    return null;
  }

  const currency = currencyProp ?? (await getStaffCurrency());

  return (
    <CollapsibleStaffNav
      username={session.username}
      isAdmin={session.role === "admin"}
      currency={currency}
    />
  );
}
