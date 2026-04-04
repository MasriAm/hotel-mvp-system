import { daysBetween, stayNightsBooked } from "./date-staff";
import { getSupabaseServer } from "./supabase-server";

const TAX_RATE = 0.15;

/**
 * D1 - DESCRIBE: Maps stored `service_requests.category` codes to printable labels for invoice line descriptions.
 * D2 - DECIDE: Same vocabulary as staff services and receipts so exports stay consistent.
 * D3 - DESIGN: Lowercases key lookup; unknown codes pass through unchanged.
 */
function categoryLabel(code: string): string {
  const m: Record<string, string> = {
    food: "Food & Beverage",
    laundry: "Laundry",
    cleaning: "Housekeeping",
    maintenance: "Maintenance",
  };
  return m[code.toLowerCase()] ?? code;
}

export type InvoiceLineItem = {
  rowNum: number;
  description: string;
  qty: number;
  unitPrice: number;
  total: number;
};

/**
 * D1 - DESCRIBE: Full-folio shape for the billing invoice view, PDF, and CSV joins (hotel block, guest, table lines, totals).
 * D2 - DECIDE: One typed object keeps `/billing/invoice/[id]` and `buildInvoicePdfHtml` aligned without duplicate queries.
 * D3 - DESIGN: Currency shown as AED on the billing surface; amounts are numeric for math and export.
 */
export type InvoiceBillingDetail = {
  invoiceId: string;
  invoiceNumberDisplay: string;
  issuedAt: string | null;
  paymentStatus: string | null;
  hotelName: string;
  hotelTagline: string;
  hotelAddressLine1: string;
  hotelAddressLine2: string;
  hotelPhone: string;
  hotelWebsite: string;
  hotelEmail: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  guestIdDocument: string | null;
  guestCityCountry: string;
  checkInDate: string;
  checkOutDate: string;
  checkInFormatted: string;
  checkOutFormatted: string;
  nights: number;
  roomNumber: string;
  roomType: string;
  roomCharges: number;
  serviceChargesTotal: number;
  lineItems: InvoiceLineItem[];
  subtotal: number;
  taxAmount: number;
  taxPercent: number;
  grandTotal: number;
  notes: string;
};

function unwrapGuest(
  g: { full_name: string } | { full_name: string }[] | null | undefined,
): { full_name: string; email: string; phone: string | null; id_document: string | null } | null {
  const one = Array.isArray(g) ? g[0] : g;
  if (!one || typeof one !== "object") return null;
  const o = one as {
    full_name?: unknown;
    email?: unknown;
    phone?: unknown;
    id_document?: unknown;
  };
  return {
    full_name: String(o.full_name ?? ""),
    email: String(o.email ?? ""),
    phone: o.phone != null ? String(o.phone) : null,
    id_document: o.id_document != null ? String(o.id_document) : null,
  };
}

function unwrapRoom(
  r:
    | { room_number: string; room_type: string; nightly_rate: number }
    | { room_number: string; room_type: string; nightly_rate: number }[]
    | null
    | undefined,
): { room_number: string; room_type: string; nightly_rate: number } | null {
  const one = Array.isArray(r) ? r[0] : r;
  if (!one || typeof one !== "object") return null;
  return {
    room_number: String((one as { room_number: string }).room_number),
    room_type: String((one as { room_type: string }).room_type ?? "standard"),
    nightly_rate: Number((one as { nightly_rate?: number }).nightly_rate ?? 0),
  };
}

function formatDisplayDate(isoDate: string): string {
  try {
    return new Date(`${isoDate}T12:00:00`).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return isoDate;
  }
}

/**
 * D1 - DESCRIBE: Loads one invoice with booking, guest, room, and resolved services to build table lines and totals for billing UI/PDF.
 * D2 - DECIDE: Room folio uses `bookings.total_amount`; services are summed for CSV `service_charges` and listed per line on the invoice.
 * D3 - DESIGN: Mirrors `getInvoiceReceiptById` embed handling; returns `null` when the invoice or booking is missing.
 */
export async function getInvoiceBillingDetailById(
  invoiceId: string,
): Promise<InvoiceBillingDetail | null> {
  const supabase = getSupabaseServer();
  const id = decodeURIComponent(String(invoiceId).trim());
  if (!id) return null;

  /** Core columns only — avoids PostgREST errors when optional Task 13/14 columns are not migrated yet. */
  const invoiceSelect =
    "id, booking_id, subtotal, tax_amount, grand_total, payment_status, issued_at, bookings(guest_id, check_in_date, check_out_date, total_amount, guests(full_name, email, phone, id_document), rooms(room_number, room_type, nightly_rate))";

  let inv: Record<string, unknown> | null = null;
  const first = await supabase
    .from("invoices")
    .select(invoiceSelect)
    .eq("id", id)
    .maybeSingle();

  if (first.error) {
    console.error("getInvoiceBillingDetailById: invoice query failed", first.error);
    return null;
  }
  inv = first.data as Record<string, unknown> | null;
  if (!inv) return null;

  /** Optional columns (when present in DB): merge so billing view works before/after migrations. */
  const extra = await supabase
    .from("invoices")
    .select(
      "early_checkout_penalty, checkout_effective_date, bookings(promo_code, promo_discount_amount, promo_discount_percent)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!extra.error && extra.data) {
    const row = extra.data as Record<string, unknown>;
    if (row.early_checkout_penalty != null)
      inv.early_checkout_penalty = row.early_checkout_penalty;
    if (row.checkout_effective_date != null)
      inv.checkout_effective_date = row.checkout_effective_date;
    const b0 = Array.isArray(row.bookings) ? row.bookings[0] : row.bookings;
    if (b0 && typeof b0 === "object") {
      const bCur = Array.isArray(inv.bookings) ? inv.bookings[0] : inv.bookings;
      if (bCur && typeof bCur === "object") {
        const promo = b0 as {
          promo_code?: string | null;
          promo_discount_amount?: number | null;
          promo_discount_percent?: number | null;
        };
        Object.assign(bCur as object, {
          promo_code: promo.promo_code ?? (bCur as { promo_code?: unknown }).promo_code,
          promo_discount_amount:
            promo.promo_discount_amount ??
            (bCur as { promo_discount_amount?: unknown }).promo_discount_amount,
          promo_discount_percent:
            promo.promo_discount_percent ??
            (bCur as { promo_discount_percent?: unknown }).promo_discount_percent,
        });
      }
    }
  }

  const bookingId = inv.booking_id as string | null;
  if (!bookingId) return null;

  const b0 = Array.isArray(inv.bookings) ? inv.bookings[0] : inv.bookings;
  const b = b0 as
    | {
        guest_id?: string | null;
        check_in_date: string;
        check_out_date: string;
        total_amount: number | null;
        promo_code?: string | null;
        promo_discount_amount?: number | null;
        promo_discount_percent?: number | null;
        guests: unknown;
        rooms: unknown;
      }
    | null
    | undefined;
  if (!b) return null;

  let guest = unwrapGuest(
    b.guests as Parameters<typeof unwrapGuest>[0],
  );
  const gid =
    b.guest_id != null && String(b.guest_id).trim() !== ""
      ? String(b.guest_id)
      : null;
  if (
    gid &&
    (!guest || !String(guest.full_name ?? "").trim())
  ) {
    const { data: guestRow, error: gErr } = await supabase
      .from("guests")
      .select("full_name, email, phone, id_document")
      .eq("id", gid)
      .maybeSingle();
    if (!gErr && guestRow) {
      guest = {
        full_name: String((guestRow as { full_name: string }).full_name ?? ""),
        email: String((guestRow as { email: string }).email ?? ""),
        phone:
          (guestRow as { phone: string | null }).phone != null
            ? String((guestRow as { phone: string | null }).phone)
            : null,
        id_document:
          (guestRow as { id_document: string | null }).id_document != null
            ? String((guestRow as { id_document: string | null }).id_document)
            : null,
      };
    }
  }
  const room = unwrapRoom(
    b.rooms as Parameters<typeof unwrapRoom>[0],
  );

  const checkIn = String(b.check_in_date);
  const checkOut = String(b.check_out_date);
  const nights = stayNightsBooked(checkIn, checkOut);
  const roomCharges = Number(b.total_amount ?? 0);
  const invExtra = inv as {
    early_checkout_penalty?: unknown;
    checkout_effective_date?: unknown;
  };
  const earlyCheckoutPenalty =
    Math.round(Number(invExtra.early_checkout_penalty ?? 0) * 100) / 100;
  const checkoutEffectiveDate =
    invExtra.checkout_effective_date != null
      ? String(invExtra.checkout_effective_date).slice(0, 10)
      : null;
  const promoDiscount = Math.round(
    Number(b.promo_discount_amount ?? 0) * 100,
  ) / 100;
  const promoCode = b.promo_code ? String(b.promo_code) : null;
  const promoPct =
    b.promo_discount_percent != null
      ? Number(b.promo_discount_percent)
      : null;
  const grossRoom =
    promoDiscount > 0 ? Math.round((roomCharges + promoDiscount) * 100) / 100 : roomCharges;
  const unitNightly =
    nights > 0 && Number.isFinite(grossRoom)
      ? Math.round((grossRoom / nights) * 100) / 100
      : 0;

  const { data: svcRows, error: svcErr } = await supabase
    .from("service_requests")
    .select("category, note, charge_amount")
    .eq("booking_id", bookingId)
    .eq("status", "resolved");

  if (svcErr) {
    console.error("getInvoiceBillingDetailById: service_requests failed", svcErr);
    return null;
  }

  const services = (svcRows ?? [])
    .map((row) => ({
      category: String(row.category),
      note: String(row.note),
      amount: Math.round(Number(row.charge_amount ?? 0) * 100) / 100,
    }))
    .filter((s) => s.amount > 0);

  const serviceChargesTotal = Math.round(
    services.reduce((s, x) => s + x.amount, 0) * 100,
  ) / 100;

  const lineItems: InvoiceLineItem[] = [];
  let rowNum = 1;

  const rtLabel = room?.room_type
    ? room.room_type.replace(/^\w/, (c) => c.toUpperCase())
    : "Standard";

  if (
    earlyCheckoutPenalty > 0 &&
    checkoutEffectiveDate &&
    checkoutEffectiveDate.length >= 8
  ) {
    const origNights = stayNightsBooked(checkIn, checkOut);
    const actualNights = Math.max(1, daysBetween(checkIn, checkoutEffectiveDate));
    const netNightly =
      origNights > 0 && Number.isFinite(roomCharges)
        ? Math.round((roomCharges / origNights) * 100) / 100
        : roomCharges;
    const roomNetActual =
      Math.round(actualNights * netNightly * 100) / 100;
    lineItems.push({
      rowNum: rowNum++,
      description: `${rtLabel} room — ${actualNights} night${actualNights === 1 ? "" : "s"} of ${origNights} scheduled (early checkout)`,
      qty: actualNights,
      unitPrice: netNightly,
      total: roomNetActual,
    });
    lineItems.push({
      rowNum: rowNum++,
      description: "Early Checkout Penalty (50% of remaining nights)",
      qty: 1,
      unitPrice: earlyCheckoutPenalty,
      total: earlyCheckoutPenalty,
    });
  } else {
    const roomDesc = `${rtLabel} room — ${nights} night${nights === 1 ? "" : "s"}`;
    lineItems.push({
      rowNum: rowNum++,
      description: roomDesc,
      qty: nights,
      unitPrice: unitNightly,
      total: grossRoom,
    });

    if (promoDiscount > 0 && promoCode) {
      const pctLabel =
        promoPct != null && Number.isFinite(promoPct)
          ? `${promoPct}%`
          : "Promo";
      lineItems.push({
        rowNum: rowNum++,
        description: `Promotional discount (${pctLabel} ${promoCode})`,
        qty: 1,
        unitPrice: -promoDiscount,
        total: -promoDiscount,
      });
    }
  }

  for (const s of services) {
    const desc = `${categoryLabel(s.category)}${s.note ? ` — ${s.note}` : ""}`;
    lineItems.push({
      rowNum: rowNum++,
      description: desc,
      qty: 1,
      unitPrice: s.amount,
      total: s.amount,
    });
  }

  const idShort = String(inv.id).replace(/-/g, "").slice(-6).toUpperCase();
  const invoiceNumberDisplay = `N° ${idShort}`;

  const subtotal = Number(inv.subtotal);
  const taxAmount = Number(inv.tax_amount);
  const grandTotal = Number(inv.grand_total);

  const paid =
    inv.payment_status &&
    String(inv.payment_status).toLowerCase() === "paid";
  const notes =
    earlyCheckoutPenalty > 0
      ? paid
        ? "Early checkout: a 50% penalty on remaining nights was applied per Grand Oryx policy. Thank you — payment received in full."
        : "Early checkout: a 50% penalty on remaining nights was applied per Grand Oryx policy. Payment pending at front desk."
      : paid
        ? "Thank you for your stay. Payment received in full."
        : "Payment pending. Please settle at front desk or via approved corporate account.";

  return {
    invoiceId: String(inv.id),
    invoiceNumberDisplay,
    issuedAt: inv.issued_at ? String(inv.issued_at) : null,
    paymentStatus: inv.payment_status ? String(inv.payment_status) : null,
    hotelName: "Grand Oryx Hotel",
    hotelTagline: "Luxury stays in the heart of Al Ain",
    hotelAddressLine1: "Jebel Hafeet Mountain Road",
    hotelAddressLine2: "Al Ain, Abu Dhabi, United Arab Emirates",
    hotelPhone: "(+971) 50-892 1835",
    hotelWebsite: "www.oryxgrand.com",
    hotelEmail: "reservations@oryxgrand.com",
    guestName: guest?.full_name ?? "Guest",
    guestEmail: guest?.email ?? "—",
    guestPhone: guest?.phone ?? "—",
    guestIdDocument: guest?.id_document ?? null,
    guestCityCountry: "United Arab Emirates",
    checkInDate: checkIn,
    checkOutDate: checkOut,
    checkInFormatted: formatDisplayDate(checkIn),
    checkOutFormatted: formatDisplayDate(checkOut),
    nights,
    roomNumber: room?.room_number ?? "—",
    roomType: room?.room_type ?? "standard",
    roomCharges: Number.isFinite(roomCharges) ? roomCharges : 0,
    serviceChargesTotal,
    lineItems,
    subtotal: Number.isFinite(subtotal) ? subtotal : 0,
    taxAmount: Number.isFinite(taxAmount) ? taxAmount : 0,
    taxPercent: TAX_RATE * 100,
    grandTotal: Number.isFinite(grandTotal) ? grandTotal : 0,
    notes,
  };
}

export type BillingCsvRow = {
  invoice_id: string;
  guest_full_name: string;
  guest_email: string;
  check_in: string;
  check_out: string;
  room_number: string;
  total_room_charges: number;
  service_charges: number;
  subtotal: number;
  tax_15: number;
  grand_total: number;
  payment_status: string;
};

/**
 * D1 - DESCRIBE: Returns billing CSV rows for invoices whose payment status is Paid or Pending (case-insensitive).
 * D2 - DECIDE: Finance exports need room vs service split plus stay dates for reconciliation with PMS extracts.
 * D3 - DESIGN: Two-query pattern—invoice list with embeds, then batch service-charge sums by `booking_id`.
 */
export async function getBillingExportRows(): Promise<BillingCsvRow[]> {
  const supabase = getSupabaseServer();
  const { data: invoices, error: invErr } = await supabase
    .from("invoices")
    .select(
      "id, booking_id, subtotal, tax_amount, grand_total, payment_status, bookings(guest_id, check_in_date, check_out_date, total_amount, guests(full_name, email), rooms(room_number, room_type, nightly_rate))",
    )
    .order("issued_at", { ascending: false });

  if (invErr) {
    console.error("getBillingExportRows: invoices query failed", invErr);
    throw new Error("Could not load invoices for export.");
  }

  const rows = (invoices ?? []).filter((inv) => {
    const ps = String(inv.payment_status ?? "").toLowerCase();
    return ps === "pending" || ps === "paid";
  });

  const guestIdsForCsv = [
    ...new Set(
      rows
        .map((inv) => {
          const b0 = Array.isArray(inv.bookings) ? inv.bookings[0] : inv.bookings;
          const gid = (b0 as { guest_id?: string | null } | null)?.guest_id;
          return gid != null && String(gid).trim() !== ""
            ? String(gid)
            : null;
        })
        .filter((id): id is string => id != null),
    ),
  ];

  const guestEmailById = new Map<string, { full_name: string; email: string }>();
  if (guestIdsForCsv.length > 0) {
    const { data: guestRows, error: gErr } = await supabase
      .from("guests")
      .select("id, full_name, email")
      .in("id", guestIdsForCsv);
    if (gErr) {
      console.error("getBillingExportRows: guests lookup failed", gErr);
    } else {
      for (const gr of guestRows ?? []) {
        guestEmailById.set(String((gr as { id: string }).id), {
          full_name: String((gr as { full_name: string }).full_name ?? ""),
          email: String((gr as { email: string }).email ?? ""),
        });
      }
    }
  }

  const bookingIds = [
    ...new Set(
      rows
        .map((r) => r.booking_id as string | null)
        .filter((id): id is string => typeof id === "string" && id.length > 0),
    ),
  ];

  const chargeByBooking = new Map<string, number>();
  if (bookingIds.length > 0) {
    const { data: charges, error: chErr } = await supabase
      .from("service_requests")
      .select("booking_id, charge_amount")
      .in("booking_id", bookingIds)
      .eq("status", "resolved");

    if (chErr) {
      console.error("getBillingExportRows: service_requests failed", chErr);
      throw new Error("Could not load service charges for export.");
    }
    for (const row of charges ?? []) {
      const bid = String(row.booking_id);
      const n = Number(row.charge_amount ?? 0);
      if (!Number.isFinite(n) || n <= 0) continue;
      chargeByBooking.set(
        bid,
        Math.round(((chargeByBooking.get(bid) ?? 0) + n) * 100) / 100,
      );
    }
  }

  const out: BillingCsvRow[] = [];
  for (const inv of rows) {
    const b0 = Array.isArray(inv.bookings) ? inv.bookings[0] : inv.bookings;
    const b = b0 as
      | {
          guest_id?: string | null;
          check_in_date: string;
          check_out_date: string;
          total_amount: number | null;
          guests: unknown;
          rooms: unknown;
        }
      | null
      | undefined;
    const guest = unwrapGuest(
      b?.guests as Parameters<typeof unwrapGuest>[0],
    );
    const gid =
      b?.guest_id != null && String(b.guest_id).trim() !== ""
        ? String(b.guest_id)
        : null;
    const fromLookup = gid ? guestEmailById.get(gid) : undefined;
    const guestFullName =
      (fromLookup?.full_name && fromLookup.full_name.trim()) ||
      guest?.full_name ||
      "";
    const guestEmailVal =
      (fromLookup?.email && fromLookup.email.trim()) || guest?.email || "";
    const room = unwrapRoom(
      b?.rooms as Parameters<typeof unwrapRoom>[0],
    );
    const bookingId = inv.booking_id as string | null;
    const roomTotal = Number(b?.total_amount ?? 0);
    const svc = bookingId ? chargeByBooking.get(bookingId) ?? 0 : 0;

    out.push({
      invoice_id: String(inv.id),
      guest_full_name: guestFullName,
      guest_email: guestEmailVal,
      check_in: b ? String(b.check_in_date) : "",
      check_out: b ? String(b.check_out_date) : "",
      room_number: room?.room_number ?? "",
      total_room_charges: Number.isFinite(roomTotal) ? roomTotal : 0,
      service_charges: svc,
      subtotal: Number(inv.subtotal),
      tax_15: Number(inv.tax_amount),
      grand_total: Number(inv.grand_total),
      payment_status: String(inv.payment_status ?? ""),
    });
  }
  return out;
}
