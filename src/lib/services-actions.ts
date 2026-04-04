"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseServer, getSupabaseServiceRoleStrict } from "./supabase-server";

export type ServiceCategory = "food" | "laundry" | "cleaning" | "maintenance";

export type ServiceRequestRow = {
  id: string;
  booking_id: string;
  category: string;
  note: string;
  status: string;
  charge_amount: number | null;
  created_at: string;
  resolved_at: string | null;
  /** Raw PostgREST embeds (optional; prefer `guestDisplayName` / `roomDisplayLabel` in UI). */
  guests: { full_name: string } | { full_name: string }[] | null;
  rooms: { room_number: string } | { room_number: string }[] | null;
  /** Always set for rendering — never read raw embeds in tables without these. */
  guestDisplayName: string;
  roomDisplayLabel: string;
};

export type GuestPortalBookingOption = {
  id: string;
  check_in_date: string;
  check_out_date: string;
  guestLabel: string;
  roomLabel: string;
};

/**
 * D1 - DESCRIBE: Normalizes embeds from `guests` / `rooms` on a booking row into single display strings for the guest portal dropdown.
 * D2 - DECIDE: Tablet demo must show “who / which room” without raw UUIDs.
 * D3 - DESIGN: Handles PostgREST object-or-array embeds; safe fallbacks for missing joins.
 */
function labelsFromBookingEmbed(row: {
  guests: { full_name: string } | { full_name: string }[] | null;
  rooms: { room_number: string } | { room_number: string }[] | null;
}): { guestLabel: string; roomLabel: string } {
  const g = row.guests;
  let guestLabel = "Guest";
  if (Array.isArray(g) && g[0]) guestLabel = String(g[0].full_name);
  else if (g && typeof g === "object" && !Array.isArray(g) && "full_name" in g) {
    guestLabel = String((g as { full_name: string }).full_name);
  }
  const r = row.rooms;
  let roomLabel = "?";
  if (Array.isArray(r) && r[0]) roomLabel = String((r[0] as { room_number: string }).room_number);
  else if (r && typeof r === "object" && !Array.isArray(r) && "room_number" in r) {
    roomLabel = String((r as { room_number: string }).room_number);
  }
  return { guestLabel, roomLabel };
}

/**
 * D1 - DESCRIBE: Loads active in-house stays (`checked_in`) with guest and room labels for the public guest portal booking picker.
 * D2 - DECIDE: MVP demo uses a single dropdown instead of room login—judges can pick any live stay.
 * D3 - DESIGN: Server-only read via `getSupabaseServer`; returns serializable option rows for the tablet form.
 */
export async function getActiveBookingsForGuestPortal(): Promise<
  GuestPortalBookingOption[]
> {
  const supabase = getSupabaseServer();
  const { data, error } = await supabase
    .from("bookings")
    .select("id, check_in_date, check_out_date, guests(full_name), rooms(room_number)")
    .eq("status", "checked_in")
    .order("check_in_date", { ascending: false });

  if (error) {
    console.error("getActiveBookingsForGuestPortal: query failed", error);
    throw new Error("Could not load stays.");
  }

  const rows = data ?? [];
  return rows.map((row) => {
    const { guestLabel, roomLabel } = labelsFromBookingEmbed(
      row as {
        guests: { full_name: string } | { full_name: string }[] | null;
        rooms: { room_number: string } | { room_number: string }[] | null;
      },
    );
    return {
      id: row.id,
      check_in_date: row.check_in_date,
      check_out_date: row.check_out_date,
      guestLabel,
      roomLabel,
    };
  });
}

/**
 * D1 - DESCRIBE: Unwraps a PostgREST `guests` embed (object or one-element array) to a trimmed `full_name` or null.
 * D2 - DECIDE: Supabase shape drift must never throw in staff views during the hackathon demo.
 * D3 - DESIGN: Defensive checks on `full_name` type; optional chaining on array access.
 */
function extractGuestFullNameFromEmbed(
  embed: unknown,
): string | null {
  if (embed == null) return null;
  const one = Array.isArray(embed) ? embed[0] : embed;
  if (!one || typeof one !== "object") return null;
  const fn = (one as { full_name?: unknown }).full_name;
  if (typeof fn !== "string") return null;
  const t = fn.trim();
  return t.length > 0 ? t : null;
}

/**
 * D1 - DESCRIBE: Unwraps a PostgREST `rooms` embed to a trimmed `room_number` or null.
 * D2 - DECIDE: Same robustness contract as guest extraction for housekeeping routing.
 * D3 - DESIGN: Handles array-or-object embeds; validates `room_number` is a non-empty string.
 */
function extractRoomNumberFromEmbed(embed: unknown): string | null {
  if (embed == null) return null;
  const one = Array.isArray(embed) ? embed[0] : embed;
  if (!one || typeof one !== "object") return null;
  const rn = (one as { room_number?: unknown }).room_number;
  if (typeof rn !== "string") return null;
  const t = rn.trim();
  return t.length > 0 ? t : null;
}

/**
 * D1 - DESCRIBE: Normalizes a raw `bookings` embed from `service_requests` into guest/room embed fields plus safe display strings.
 * D2 - DECIDE: One choke point prevents `.guests` undefined crashes when FK or RLS omits a join.
 * D3 - DESIGN: Accepts `bookings` as object, array, or missing; returns `Unknown Guest` / `Unknown Room` when data is absent.
 */
function bookingEmbedToDisplayParts(bookingsRaw: unknown): {
  guests: ServiceRequestRow["guests"];
  rooms: ServiceRequestRow["rooms"];
  guestDisplayName: string;
  roomDisplayLabel: string;
} {
  if (bookingsRaw == null) {
    return {
      guests: null,
      rooms: null,
      guestDisplayName: "Unknown Guest",
      roomDisplayLabel: "Unknown Room",
    };
  }
  const b = Array.isArray(bookingsRaw) ? bookingsRaw[0] : bookingsRaw;
  if (!b || typeof b !== "object") {
    return {
      guests: null,
      rooms: null,
      guestDisplayName: "Unknown Guest",
      roomDisplayLabel: "Unknown Room",
    };
  }
  const bo = b as Record<string, unknown>;
  const guests = (bo.guests ?? null) as ServiceRequestRow["guests"];
  const rooms = (bo.rooms ?? null) as ServiceRequestRow["rooms"];
  const gn =
    extractGuestFullNameFromEmbed(guests) ?? "Unknown Guest";
  const rn =
    extractRoomNumberFromEmbed(rooms) ?? "Unknown Room";
  return {
    guests,
    rooms,
    guestDisplayName: gn,
    roomDisplayLabel: rn,
  };
}

/**
 * D1 - DESCRIBE: Loads `bookings` rows with `guests`/`rooms` embeds for a set of booking PKs (staff services queue hydration).
 * D2 - DECIDE: PostgREST often fails on `service_requests.bookings(...)` nested embeds (schema cache / FK hint); querying `bookings` directly matches `getActiveBookingsForGuestPortal` and always resolves relationships.
 * D3 - DESIGN: Returns a map by booking id; on Supabase error logs `SUPABASE FETCH ERROR` and throws with `error.message` (same visibility contract as `service_requests` fetches).
 */
async function fetchBookingsGuestRoomByIds(
  supabase: SupabaseClient,
  bookingIds: string[],
): Promise<Map<string, unknown>> {
  const map = new Map<string, unknown>();
  if (bookingIds.length === 0) return map;

  const { data, error } = await supabase
    .from("bookings")
    .select("id, guests(full_name), rooms(room_number)")
    .in("id", bookingIds);

  if (error) {
    console.error("SUPABASE FETCH ERROR:", error);
    throw new Error(error.message || "Supabase request failed without a message.");
  }
  for (const row of data ?? []) {
    const id = (row as { id?: unknown }).id;
    if (typeof id === "string") map.set(id, row);
  }
  return map;
}

/**
 * D1 - DESCRIBE: Fetches pending service requests with guest/room labels via a two-query pattern for the staff queue.
 * D2 - DECIDE: Housekeeping and F&B need one queue sorted oldest-first so nothing is starved on stage.
 * D3 - DESIGN: Two-query pattern (`service_requests` then `bookings` by id); `getSupabaseServiceRoleStrict` only; on failure logs `SUPABASE FETCH ERROR` and throws `error.message`.
 */
export async function fetchPendingServiceRequests(): Promise<ServiceRequestRow[]> {
  const supabase = getSupabaseServiceRoleStrict();
  const { data, error } = await supabase
    .from("service_requests")
    .select(
      "id, booking_id, category, note, status, charge_amount, created_at, resolved_at",
    )
    .eq("status", "pending")
    .order("created_at", { ascending: true });

  if (error) {
    console.error("SUPABASE FETCH ERROR:", error);
    throw new Error(error.message || "Supabase request failed without a message.");
  }
  const raw = data ?? [];
  const bookingIds = [
    ...new Set(
      raw
        .map((r) => (r as { booking_id?: unknown }).booking_id)
        .filter((id): id is string => typeof id === "string" && id.length > 0),
    ),
  ];
  const bookingById = await fetchBookingsGuestRoomByIds(supabase, bookingIds);
  return normalizeServiceRows(raw, bookingById);
}

/**
 * D1 - DESCRIBE: Fetches resolved service requests with the same two-query hydration as pending (newest resolved first).
 * D2 - DECIDE: Finance reconciles charges against resolved rows after the demo checkout storyline.
 * D3 - DESIGN: Same service-role client and error contract as `fetchPendingServiceRequests`.
 */
export async function fetchResolvedServiceRequests(): Promise<ServiceRequestRow[]> {
  const supabase = getSupabaseServiceRoleStrict();
  const { data, error } = await supabase
    .from("service_requests")
    .select(
      "id, booking_id, category, note, status, charge_amount, created_at, resolved_at",
    )
    .eq("status", "resolved")
    .order("resolved_at", { ascending: false });

  if (error) {
    console.error("SUPABASE FETCH ERROR:", error);
    throw new Error(error.message || "Supabase request failed without a message.");
  }
  const raw = data ?? [];
  const bookingIds = [
    ...new Set(
      raw
        .map((r) => (r as { booking_id?: unknown }).booking_id)
        .filter((id): id is string => typeof id === "string" && id.length > 0),
    ),
  ];
  const bookingById = await fetchBookingsGuestRoomByIds(supabase, bookingIds);
  return normalizeServiceRows(raw, bookingById);
}

/**
 * D1 - DESCRIBE: Flattens raw `service_requests` rows into `ServiceRequestRow` with safe `guestDisplayName` / `roomDisplayLabel`.
 * D2 - DECIDE: A single mapper guarantees the `/services` page never indexes undefined embeds from PostgREST.
 * D3 - DESIGN: Per-row try/catch logs bad rows; `bookingById` from the follow-up `bookings` query (not `r.bookings` embed).
 */
function normalizeServiceRows(
  raw: unknown[],
  bookingById: Map<string, unknown>,
): ServiceRequestRow[] {
  const out: ServiceRequestRow[] = [];
  for (const item of raw) {
    try {
      const r = item as Record<string, unknown>;
      const bid = String(r.booking_id ?? "");
      const bookingPayload = bid ? bookingById.get(bid) ?? null : null;
      const parts = bookingEmbedToDisplayParts(bookingPayload);
      const chargeRaw = r.charge_amount;
      const charge =
        chargeRaw === null || chargeRaw === undefined
          ? null
          : Number(chargeRaw);
      out.push({
        id: String(r.id ?? ""),
        booking_id: String(r.booking_id ?? ""),
        category: String(r.category ?? ""),
        note: String(r.note ?? ""),
        status: String(r.status ?? ""),
        charge_amount:
          charge !== null && Number.isFinite(charge) ? charge : null,
        created_at:
          r.created_at != null ? String(r.created_at) : "",
        resolved_at: r.resolved_at != null ? String(r.resolved_at) : null,
        guests: parts.guests,
        rooms: parts.rooms,
        guestDisplayName: parts.guestDisplayName,
        roomDisplayLabel: parts.roomDisplayLabel,
      });
    } catch (e) {
      console.error("normalizeServiceRows: skipped malformed row", e, item);
    }
  }
  return out;
}

/**
 * D1 - DESCRIBE: Inserts a `service_requests` row tied to an active booking from the guest tablet form.
 * D2 - DECIDE: Guests request extras without staff login; `pending` rows feed the operations queue.
 * D3 - DESIGN: Validates category + non-empty note; `revalidatePath` for `/services` so staff sees new work instantly.
 */
export async function insertGuestServiceRequest(input: {
  bookingId: string;
  category: ServiceCategory;
  note: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const note = input.note.trim();
  if (!note) {
    return { ok: false, message: "Please describe your request." };
  }
  const allowed: ServiceCategory[] = [
    "food",
    "laundry",
    "cleaning",
    "maintenance",
  ];
  if (!allowed.includes(input.category)) {
    return { ok: false, message: "Invalid category." };
  }
  if (!input.bookingId) {
    return { ok: false, message: "Select your stay." };
  }

  const supabase = getSupabaseServer();
  const { data: booking, error: bErr } = await supabase
    .from("bookings")
    .select("id, status")
    .eq("id", input.bookingId)
    .maybeSingle();

  if (bErr) {
    console.error("insertGuestServiceRequest: booking lookup failed", bErr);
    return { ok: false, message: "Could not verify booking." };
  }
  if (!booking || booking.status !== "checked_in") {
    return { ok: false, message: "Only active in-house stays can request services." };
  }

  const { error } = await supabase.from("service_requests").insert({
    booking_id: input.bookingId,
    category: input.category,
    note,
    status: "pending",
  });

  if (error) {
    console.error("insertGuestServiceRequest: insert failed", error);
    return { ok: false, message: "Could not submit request." };
  }

  revalidatePath("/services");
  revalidatePath("/guest-portal");
  return { ok: true };
}

/**
 * D1 - DESCRIBE: Marks a service request resolved, sets `charge_amount`, and stamps `resolved_at` for billing at checkout.
 * D2 - DECIDE: Front desk enters the agreed price once; checkout rolls resolved charges into the invoice subtotal.
 * D3 - DESIGN: Parses non-negative decimal; `revalidatePath` for `/services` and `/invoices` after success.
 */
export async function resolveServiceRequestAction(input: {
  requestId: string;
  chargeAmount: number;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const id = input.requestId.trim();
  if (!id) {
    return { ok: false, message: "Missing request id." };
  }
  const amt = Number(input.chargeAmount);
  if (!Number.isFinite(amt) || amt < 0) {
    return { ok: false, message: "Enter a valid charge amount." };
  }
  const charge = Math.round(amt * 100) / 100;

  const supabase = getSupabaseServer();
  const { data: row, error: findErr } = await supabase
    .from("service_requests")
    .select("id, status")
    .eq("id", id)
    .maybeSingle();

  if (findErr) {
    console.error("resolveServiceRequestAction: lookup failed", findErr);
    return { ok: false, message: "Could not load request." };
  }
  if (!row || row.status !== "pending") {
    return { ok: false, message: "Request is not pending." };
  }

  const { error: upErr } = await supabase
    .from("service_requests")
    .update({
      status: "resolved",
      charge_amount: charge,
      resolved_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (upErr) {
    console.error("resolveServiceRequestAction: update failed", upErr);
    return { ok: false, message: "Could not resolve request." };
  }

  revalidatePath("/services");
  revalidatePath("/invoices");
  return { ok: true };
}

/**
 * D1 - DESCRIBE: Sums `charge_amount` for resolved `service_requests` tied to a booking (checkout subtotal add-on).
 * D2 - DECIDE: Only settled line items with explicit charges affect folio math—pending stays off the bill.
 * D3 - DESIGN: Returns 0 when no rows; rounds to cents; logs Supabase errors.
 */
export async function sumResolvedServiceChargesForBooking(
  bookingId: string,
): Promise<number> {
  const supabase = getSupabaseServer();
  const { data, error } = await supabase
    .from("service_requests")
    .select("charge_amount")
    .eq("booking_id", bookingId)
    .eq("status", "resolved");

  if (error) {
    console.error("sumResolvedServiceChargesForBooking: query failed", error);
    throw new Error("Could not sum service charges.");
  }
  let sum = 0;
  for (const row of data ?? []) {
    const n = Number(row.charge_amount ?? 0);
    if (Number.isFinite(n) && n > 0) sum += n;
  }
  return Math.round(sum * 100) / 100;
}

/**
 * D1 - DESCRIBE: Server handler for the guest tablet form: parses `FormData`, calls `insertGuestServiceRequest`, then redirects with flash state.
 * D2 - DECIDE: Public guests never see JSON errors—URL params drive a friendly banner on the same page.
 * D3 - DESIGN: `redirect` on success or error; relies on `insertGuestServiceRequest` validation messages.
 */
export async function submitGuestPortalForm(formData: FormData): Promise<void> {
  const bookingId = String(formData.get("booking_id") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim() as ServiceCategory;
  const note = String(formData.get("note") ?? "");
  const r = await insertGuestServiceRequest({ bookingId, category, note });
  if (!r.ok) {
    redirect(`/guest-portal?error=${encodeURIComponent(r.message)}`);
  }
  redirect("/guest-portal?submitted=1");
}

/**
 * D1 - DESCRIBE: Server handler for staff resolve forms: reads `request_id` and `charge_amount`, calls `resolveServiceRequestAction`, redirects to `/services`.
 * D2 - DECIDE: Inline table forms stay stateless; staff get immediate feedback via query param banners.
 * D3 - DESIGN: Uses `redirect` after success or failure; amounts parsed as decimals on the server.
 */
export async function resolveServiceRequestFromForm(formData: FormData): Promise<void> {
  const requestId = String(formData.get("request_id") ?? "").trim();
  const chargeAmount = Number(formData.get("charge_amount"));
  const r = await resolveServiceRequestAction({ requestId, chargeAmount });
  if (!r.ok) {
    redirect(`/services?error=${encodeURIComponent(r.message)}`);
  }
  redirect("/services?resolved=1");
}
