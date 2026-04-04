import { cookies } from "next/headers";
import type { StaffCurrency } from "./currency-utils";

const COOKIE = "hms_currency";

/**
 * D1 - DESCRIBE: Resolves the staff UI currency from the `hms_currency` cookie (set from `?curr=` via middleware).
 * D2 - DECIDE: Defaults to **local** when missing or invalid so SSR matches first-time visitors.
 * D3 - DESIGN: Server-only; call from layouts/pages—never import in client components.
 */
export async function getStaffCurrency(): Promise<StaffCurrency> {
  const jar = await cookies();
  const v = jar.get(COOKIE)?.value;
  return v === "usd" ? "usd" : "local";
}
