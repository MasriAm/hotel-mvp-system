import { getSupabaseServer } from "./supabase-server";

export type InvoiceReceiptServiceLine = {
  category: string;
  note: string;
  amount: number;
};

export type InvoiceReceiptData = {
  invoiceId: string;
  issuedAt: string | null;
  paymentStatus: string | null;
  guestName: string;
  roomNumber: string;
  roomSubtotal: number;
  serviceLines: InvoiceReceiptServiceLine[];
  subtotal: number;
  taxAmount: number;
  grandTotal: number;
};

/**
 * D1 - DESCRIBE: Pulls guest name, room number, and room subtotal from nested `bookings` on an invoice `select` row.
 * D2 - DECIDE: Receipt line items must separate room folio from services for judge Q&A.
 * D3 - DESIGN: Accepts unknown embed shape; unwraps `guests`/`rooms` arrays; `total_amount` drives the first line.
 */
function guestRoomFromInvoiceEmbed(bookings: unknown): {
  guestName: string;
  roomNumber: string;
  roomSubtotal: number;
} {
  const b0 = Array.isArray(bookings) ? bookings[0] : bookings;
  const b = b0 as
    | {
        total_amount: number | null;
        guests: { full_name: string } | { full_name: string }[] | null;
        rooms: { room_number: string } | { room_number: string }[] | null;
      }
    | null
    | undefined;
  if (!b) {
    return { guestName: "—", roomNumber: "—", roomSubtotal: 0 };
  }
  const g = b.guests;
  let guestName = "—";
  if (Array.isArray(g) && g[0]) guestName = String(g[0].full_name);
  else if (g && typeof g === "object" && !Array.isArray(g) && "full_name" in g) {
    guestName = String((g as { full_name: string }).full_name);
  }
  const r = b.rooms;
  let roomNumber = "—";
  if (Array.isArray(r) && r[0]) roomNumber = String((r[0] as { room_number: string }).room_number);
  else if (r && typeof r === "object" && !Array.isArray(r) && "room_number" in r) {
    roomNumber = String((r as { room_number: string }).room_number);
  }
  const roomSubtotal = Number(b.total_amount ?? 0);
  return {
    guestName,
    roomNumber,
    roomSubtotal: Number.isFinite(roomSubtotal) ? roomSubtotal : 0,
  };
}

/**
 * D1 - DESCRIBE: Loads one invoice with booking embed and resolved `service_requests` rows for a printable-style receipt.
 * D2 - DECIDE: Line items prove how room + extras became the stored subtotal/tax split at checkout.
 * D3 - DESIGN: `invoiceId` PK lookup; falls back to `guests` by `bookings.guest_id` when nested `guests` embed is empty.
 */
export async function getInvoiceReceiptById(
  invoiceId: string,
): Promise<InvoiceReceiptData | null> {
  const supabase = getSupabaseServer();
  const { data: inv, error: invErr } = await supabase
    .from("invoices")
    .select(
      "id, booking_id, subtotal, tax_amount, grand_total, payment_status, issued_at, bookings(guest_id, total_amount, guests(full_name), rooms(room_number))",
    )
    .eq("id", invoiceId)
    .maybeSingle();

  if (invErr) {
    console.error("getInvoiceReceiptById: invoice query failed", invErr);
    return null;
  }
  if (!inv) return null;

  const bookingId = inv.booking_id as string | null;
  if (!bookingId) return null;

  const { guestName: embedGuestName, roomNumber, roomSubtotal } =
    guestRoomFromInvoiceEmbed(inv.bookings);

  const b0 = Array.isArray(inv.bookings) ? inv.bookings[0] : inv.bookings;
  const bookGuestId = (b0 as { guest_id?: string | null } | null)?.guest_id;
  let guestName = embedGuestName;
  if (
    (guestName === "—" || !guestName.trim()) &&
    bookGuestId != null &&
    String(bookGuestId).trim() !== ""
  ) {
    const { data: gRow, error: gErr } = await supabase
      .from("guests")
      .select("full_name")
      .eq("id", String(bookGuestId))
      .maybeSingle();
    if (!gErr && gRow && (gRow as { full_name: string }).full_name) {
      guestName = String((gRow as { full_name: string }).full_name);
    }
  }

  const { data: svcRows, error: svcErr } = await supabase
    .from("service_requests")
    .select("category, note, charge_amount")
    .eq("booking_id", bookingId)
    .eq("status", "resolved");

  if (svcErr) {
    console.error("getInvoiceReceiptById: service_requests failed", svcErr);
    return null;
  }

  const serviceLines: InvoiceReceiptServiceLine[] = (svcRows ?? [])
    .map((row) => ({
      category: String(row.category),
      note: String(row.note),
      amount: Math.round(Number(row.charge_amount ?? 0) * 100) / 100,
    }))
    .filter((l) => l.amount > 0);

  return {
    invoiceId: String(inv.id),
    issuedAt: inv.issued_at ? String(inv.issued_at) : null,
    paymentStatus: inv.payment_status ? String(inv.payment_status) : null,
    guestName,
    roomNumber,
    roomSubtotal,
    serviceLines,
    subtotal: Number(inv.subtotal),
    taxAmount: Number(inv.tax_amount),
    grandTotal: Number(inv.grand_total),
  };
}
