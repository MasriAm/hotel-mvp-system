import { getSupabaseServer } from "./supabase-server";

export type InvoiceListRow = {
  id: string;
  booking_id: string | null;
  subtotal: number;
  tax_amount: number;
  grand_total: number;
  payment_status: string | null;
  issued_at: string | null;
  bookings:
    | {
        guest_id: string | null;
        guests: { full_name: string } | { full_name: string }[] | null;
        rooms: { room_number: string } | { room_number: string }[] | null;
      }
    | {
        guest_id: string | null;
        guests: { full_name: string } | { full_name: string }[] | null;
        rooms: { room_number: string } | { room_number: string }[] | null;
      }[]
    | null;
};

/**
 * D1 - DESCRIBE: Normalizes nested `bookings → guests/rooms` embeds from an invoice row into display strings.
 * D2 - DECIDE: Table and CSV must show the same guest and room labels without duplicating PostgREST shape handling.
 * D3 - DESIGN: Accepts array-or-object embeds; returns em dashes when the join is missing or orphaned.
 */
export function guestRoomFromInvoice(inv: InvoiceListRow): {
  guest: string;
  room: string;
} {
  const b = inv.bookings;
  if (!b) return { guest: "—", room: "—" };
  const row = Array.isArray(b) ? b[0] : b;
  if (!row) return { guest: "—", room: "—" };
  const g = row.guests;
  let guest = "—";
  if (Array.isArray(g) && g[0]) guest = String(g[0].full_name);
  else if (g && typeof g === "object" && !Array.isArray(g) && "full_name" in g) {
    guest = String((g as { full_name: string }).full_name);
  }
  const r = row.rooms;
  let room = "—";
  if (Array.isArray(r) && r[0]) room = String((r[0] as { room_number: string }).room_number);
  else if (r && typeof r === "object" && !Array.isArray(r) && "room_number" in r) {
    room = String((r as { room_number: string }).room_number);
  }
  return { guest, room };
}

/**
 * D1 - DESCRIBE: Parses optional `from`/`to` `YYYY-MM-DD` query params into inclusive local-day bounds for `issued_at` filtering.
 * D2 - DECIDE: Reception thinks in calendar days; invoice timestamps must align with the date pickers on the list view.
 * D3 - DESIGN: Returns `{ startIso, endIso }` or `null` fields when open-ended; invalid strings yield `null` for that side only.
 */
export function parseInvoiceDateRangeParams(
  from: string | undefined,
  to: string | undefined,
): { startIso: string | null; endIso: string | null } {
  const re = /^\d{4}-\d{2}-\d{2}$/;
  let startIso: string | null = null;
  let endIso: string | null = null;
  if (from && re.test(from)) startIso = `${from}T00:00:00.000`;
  if (to && re.test(to)) endIso = `${to}T23:59:59.999`;
  return { startIso, endIso };
}

/**
 * D1 - DESCRIBE: Loads invoices with nested booking → guest and room labels for the staff list and CSV export.
 * D2 - DECIDE: One query keeps the table and download in sync without duplicating join logic.
 * D3 - DESIGN: Applies optional `issued_at` bounds; orders newest first; logs and throws on Supabase errors.
 */
export async function getInvoicesForList(range: {
  startIso: string | null;
  endIso: string | null;
}): Promise<InvoiceListRow[]> {
  const supabase = getSupabaseServer();
  let q = supabase
    .from("invoices")
    .select(
      "id, booking_id, subtotal, tax_amount, grand_total, payment_status, issued_at, bookings(guest_id, guests(full_name), rooms(room_number))",
    )
    .order("issued_at", { ascending: false });

  if (range.startIso) q = q.gte("issued_at", range.startIso);
  if (range.endIso) q = q.lte("issued_at", range.endIso);

  const { data, error } = await q;

  if (error) {
    console.error("getInvoicesForList: query failed", error);
    throw new Error("Could not load invoices.");
  }
  return (data ?? []) as InvoiceListRow[];
}
