"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "./auth";
import { getSupabaseServer } from "./supabase-server";

/**
 * D1 - DESCRIBE: Creates a guest with normalized email and unique checks for email and national ID.
 * D2 - DECIDE: Duplicate emails break reporting; duplicate national IDs are a compliance risk for the front desk.
 * D3 - DESIGN: Trims strings, lowercases email, rejects empty national_id; redirects with query messages.
 */
export async function createGuestAction(formData: FormData): Promise<void> {
  try {
    await requireSession();
  } catch {
    redirect("/login");
  }

  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const nationalId = String(formData.get("national_id") ?? "").trim();
  const idDocument = String(formData.get("id_document") ?? "").trim();
  const vipRaw = formData.get("is_vip");
  const isVip =
    vipRaw === "true" || vipRaw === "on" || vipRaw === "1";

  if (!fullName) {
    redirect(`/guests?error=${encodeURIComponent("Full name is required.")}`);
  }
  if (!email) {
    redirect(`/guests?error=${encodeURIComponent("Email is required.")}`);
  }
  if (!nationalId) {
    redirect(`/guests?error=${encodeURIComponent("National ID is required.")}`);
  }

  const supabase = getSupabaseServer();

  const { data: emailTaken } = await supabase
    .from("guests")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (emailTaken) {
    redirect(
      `/guests?error=${encodeURIComponent("A guest with this email already exists.")}`,
    );
  }

  const { data: nidTaken } = await supabase
    .from("guests")
    .select("id")
    .eq("national_id", nationalId)
    .maybeSingle();

  if (nidTaken) {
    redirect(
      `/guests?error=${encodeURIComponent("A guest with this national ID already exists.")}`,
    );
  }

  const { error } = await supabase.from("guests").insert({
    full_name: fullName,
    email,
    phone: phone === "" ? null : phone,
    national_id: nationalId,
    id_document: idDocument === "" ? null : idDocument,
    is_vip: isVip,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    console.error("createGuestAction: insert failed", error);
    if (error.code === "23505") {
      redirect(
        `/guests?error=${encodeURIComponent("Duplicate email or national ID.")}`,
      );
    }
    redirect(`/guests?error=${encodeURIComponent("Could not create guest.")}`);
  }

  revalidatePath("/guests");
  redirect(
    isVip ? "/guests?saved=1&vip=1" : "/guests?saved=1",
  );
}

/**
 * D1 - DESCRIBE: Creates a guest from a modal without redirecting—returns the new row id for immediate booking linkage.
 * D2 - DECIDE: Same uniqueness rules as `createGuestAction`; used by the booking form so reception never leaves the ledger.
 * D3 - DESIGN: JSON result contract; revalidates guest and booking routes on success.
 */
export async function createGuestQuickAction(input: {
  fullName: string;
  email: string;
  phone?: string;
  nationalId: string;
  idDocument?: string;
}): Promise<{ ok: true; guestId: string } | { ok: false; message: string }> {
  try {
    await requireSession();
  } catch {
    return { ok: false, message: "Not signed in." };
  }

  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();
  const phone = (input.phone ?? "").trim();
  const nationalId = input.nationalId.trim();
  const idDocument = (input.idDocument ?? "").trim();

  if (!fullName) {
    return { ok: false, message: "Full name is required." };
  }
  if (!email) {
    return { ok: false, message: "Email is required." };
  }
  if (!nationalId) {
    return { ok: false, message: "National ID is required." };
  }

  const supabase = getSupabaseServer();

  const { data: emailTaken } = await supabase
    .from("guests")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (emailTaken) {
    return { ok: false, message: "A guest with this email already exists." };
  }

  const { data: nidTaken } = await supabase
    .from("guests")
    .select("id")
    .eq("national_id", nationalId)
    .maybeSingle();

  if (nidTaken) {
    return { ok: false, message: "A guest with this national ID already exists." };
  }

  const { data: inserted, error } = await supabase
    .from("guests")
    .insert({
      full_name: fullName,
      email,
      phone: phone === "" ? null : phone,
      national_id: nationalId,
      id_document: idDocument === "" ? null : idDocument,
      updated_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (error || !inserted?.id) {
    console.error("createGuestQuickAction: insert failed", error);
    if (error?.code === "23505") {
      return { ok: false, message: "Duplicate email or national ID." };
    }
    return { ok: false, message: "Could not create guest." };
  }

  revalidatePath("/guests");
  revalidatePath("/bookings");
  return { ok: true, guestId: String(inserted.id) };
}

/**
 * D1 - DESCRIBE: Updates guest profile fields while preserving unique email and national ID across other rows.
 * D2 - DECIDE: Edits happen during check-in corrections; the same uniqueness rules as create must apply.
 * D3 - DESIGN: Hidden `id`; optional phone/id_document; redirects like create.
 */
export async function updateGuestAction(formData: FormData): Promise<void> {
  try {
    await requireSession();
  } catch {
    redirect("/login");
  }

  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    redirect(`/guests?error=${encodeURIComponent("Missing guest id.")}`);
  }

  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const nationalId = String(formData.get("national_id") ?? "").trim();
  const idDocument = String(formData.get("id_document") ?? "").trim();

  if (!fullName) {
    redirect(`/guests?error=${encodeURIComponent("Full name is required.")}`);
  }
  if (!email) {
    redirect(`/guests?error=${encodeURIComponent("Email is required.")}`);
  }
  if (!nationalId) {
    redirect(`/guests?error=${encodeURIComponent("National ID is required.")}`);
  }

  const supabase = getSupabaseServer();

  const { data: emailConflict } = await supabase
    .from("guests")
    .select("id")
    .eq("email", email)
    .neq("id", id)
    .maybeSingle();

  if (emailConflict) {
    redirect(
      `/guests?error=${encodeURIComponent("Another guest already uses this email.")}`,
    );
  }

  const { data: nidConflict } = await supabase
    .from("guests")
    .select("id")
    .eq("national_id", nationalId)
    .neq("id", id)
    .maybeSingle();

  if (nidConflict) {
    redirect(
      `/guests?error=${encodeURIComponent("Another guest already uses this national ID.")}`,
    );
  }

  const { error } = await supabase
    .from("guests")
    .update({
      full_name: fullName,
      email,
      phone: phone === "" ? null : phone,
      national_id: nationalId,
      id_document: idDocument === "" ? null : idDocument,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    console.error("updateGuestAction: update failed", error);
    if (error.code === "23505") {
      redirect(
        `/guests?error=${encodeURIComponent("Duplicate email or national ID.")}`,
      );
    }
    redirect(`/guests?error=${encodeURIComponent("Could not update guest.")}`);
  }

  revalidatePath("/guests");
  redirect(`/guests?edit=${encodeURIComponent(id)}&saved=1`);
}

/**
 * D1 - DESCRIBE: Deletes a guest record when policies allow (blocked if bookings reference the row).
 * D2 - DECIDE: Test data cleanup during the hackathon should not require SQL access.
 * D3 - DESIGN: Single hidden `id`; surfaces FK errors as a friendly message.
 */
export async function deleteGuestAction(formData: FormData): Promise<void> {
  try {
    await requireSession();
  } catch {
    redirect("/login");
  }

  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    redirect(`/guests?error=${encodeURIComponent("Missing guest id.")}`);
  }

  const supabase = getSupabaseServer();
  const { error } = await supabase.from("guests").delete().eq("id", id);

  if (error) {
    console.error("deleteGuestAction: delete failed", error);
    redirect(
      `/guests?error=${encodeURIComponent("Could not delete guest. They may have bookings.")}`,
    );
  }

  revalidatePath("/guests");
  redirect("/guests?deleted=1");
}

/**
 * D1 - DESCRIBE: Toggles the `is_vip` flag for front-desk VIP handling (badges, arrivals priority).
 * D2 - DECIDE: Immediate server update so all staff surfaces refresh consistently after `router.refresh()`.
 * D3 - DESIGN: Revalidates guest registry, profile, dashboard, bookings, and rooms.
 */
export async function toggleGuestVipAction(
  guestId: string,
  isVip: boolean,
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    await requireSession();
  } catch {
    return { ok: false, message: "Not signed in." };
  }

  const id = String(guestId ?? "").trim();
  if (!id) {
    return { ok: false, message: "Missing guest id." };
  }

  const supabase = getSupabaseServer();
  const { error } = await supabase
    .from("guests")
    .update({
      is_vip: isVip,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    console.error("toggleGuestVipAction: update failed", error);
    return { ok: false, message: "Could not update VIP status." };
  }

  revalidatePath("/guests");
  revalidatePath(`/guests/${id}`);
  revalidatePath("/dashboard");
  revalidatePath("/bookings");
  revalidatePath("/rooms");
  return { ok: true };
}
