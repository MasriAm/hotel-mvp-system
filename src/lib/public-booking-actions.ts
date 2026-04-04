"use server";

import { revalidatePath } from "next/cache";
import { createBookingWithCalculatedTotal } from "./actions";
import { getAvailableRoomsForStay } from "./availability-queries";
import { getSupabaseServer } from "./supabase-server";

/**
 * D1 - DESCRIBE: Public availability search for the `/book` flow (no staff session).
 * D2 - DECIDE: Same overlap rules as staff booking; returns serializable room rows.
 * D3 - DESIGN: Validates ISO dates before touching Supabase.
 */
export async function searchAvailableRoomsAction(
  checkInDate: string,
  checkOutDate: string,
): Promise<
  | {
      ok: true;
      rooms: {
        id: string;
        room_number: string;
        room_type: string;
        nightly_rate: number;
        max_occupancy: number;
      }[];
    }
  | { ok: false; message: string }
> {
  try {
    const rooms = await getAvailableRoomsForStay(
      checkInDate.trim(),
      checkOutDate.trim(),
    );
    return {
      ok: true,
      rooms: rooms.map((r) => ({
        id: r.id,
        room_number: r.room_number,
        room_type: r.room_type,
        nightly_rate: Number(r.nightly_rate),
        max_occupancy: r.max_occupancy,
      })),
    };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Search failed.";
    return { ok: false, message };
  }
}

async function findOrCreatePublicGuest(input: {
  fullName: string;
  email: string;
  phone: string;
  nationalId: string;
}): Promise<{ ok: true; guestId: string } | { ok: false; message: string }> {
  const email = input.email.trim().toLowerCase();
  const fullName = input.fullName.trim();
  const phone = input.phone.trim();
  const nationalId = input.nationalId.trim();

  if (!fullName || !email || !nationalId) {
    return {
      ok: false,
      message: "Name, email, and national ID are required.",
    };
  }

  const supabase = getSupabaseServer();

  const { data: existing, error: findErr } = await supabase
    .from("guests")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (findErr) {
    console.error("findOrCreatePublicGuest: lookup failed", findErr);
    return { ok: false, message: "Could not verify guest profile." };
  }

  if (existing?.id) {
    return { ok: true, guestId: String(existing.id) };
  }

  const { data: inserted, error: insErr } = await supabase
    .from("guests")
    .insert({
      full_name: fullName,
      email,
      phone: phone === "" ? null : phone,
      national_id: nationalId,
      id_document: null,
      updated_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (insErr || !inserted?.id) {
    console.error("findOrCreatePublicGuest: insert failed", insErr);
    if (insErr?.code === "23505") {
      return {
        ok: false,
        message: "This email or national ID is already registered.",
      };
    }
    return { ok: false, message: "Could not create guest profile." };
  }

  revalidatePath("/guests");
  return { ok: true, guestId: String(inserted.id) };
}

/**
 * D1 - DESCRIBE: Confirms a Grand Oryx stay from `/book` with optional promo and reservation semantics.
 * D2 - DECIDE: Creates guest when new; uses `bookingKind: 'reservation'` so rooms stay available until check-in.
 * D3 - DESIGN: Returns booking id for confirmation step + Sonner on the client.
 */
export async function submitPublicBookingAction(input: {
  roomId: string;
  checkInDate: string;
  checkOutDate: string;
  fullName: string;
  email: string;
  phone: string;
  nationalId: string;
  specialRequests?: string;
  promoCode?: string;
}): Promise<
  | { ok: true; bookingId: string }
  | { ok: false; message: string }
> {
  const guest = await findOrCreatePublicGuest({
    fullName: input.fullName,
    email: input.email,
    phone: input.phone,
    nationalId: input.nationalId,
  });
  if (!guest.ok) {
    return guest;
  }

  const result = await createBookingWithCalculatedTotal({
    roomId: input.roomId,
    guestId: guest.guestId,
    checkInDate: input.checkInDate.trim(),
    checkOutDate: input.checkOutDate.trim(),
    specialRequests: input.specialRequests?.trim() || null,
    promoCode: input.promoCode?.trim() || null,
    bookingKind: "reservation",
  });

  if (!result.ok) {
    return { ok: false, message: result.message };
  }

  revalidatePath("/book");
  revalidatePath("/bookings");
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
  return { ok: true, bookingId: result.bookingId };
}
