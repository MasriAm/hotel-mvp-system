"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "./auth";
import { staffTodayYmd } from "./date-staff";
import { getSupabaseServer } from "./supabase-server";

export type PromoCodeRow = {
  id: string;
  code: string;
  discount_percent: number;
  expiry_date: string;
  is_active: boolean;
};

async function requireAdmin() {
  const session = await requireSession();
  if (session.role !== "admin") {
    throw new Error("Unauthorized");
  }
}

/**
 * D1 - DESCRIBE: Admin settings table data for Task 13 promo management UI.
 * D2 - DECIDE: Sorted newest-first; throws when the caller is not an admin.
 * D3 - DESIGN: Server-only; used by `/admin/settings` RSC.
 */
export async function getPromoCodesForAdmin(): Promise<PromoCodeRow[]> {
  await requireAdmin();
  const db = getSupabaseServer();
  const { data, error } = await db
    .from("promo_codes")
    .select("id, code, discount_percent, expiry_date, is_active")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("getPromoCodesForAdmin: query failed", error);
    throw new Error("Could not load promo codes.");
  }
  return (data ?? []) as PromoCodeRow[];
}

function isExpired(expiryDate: string): boolean {
  const today = staffTodayYmd();
  return expiryDate < today;
}

/**
 * D1 - DESCRIBE: Loads a promo row by exact code (case-insensitive) when active and not past `expiry_date`.
 * D2 - DECIDE: Shared by `validatePromoCodeAction` and booking creation so rules never diverge.
 * D3 - DESIGN: Returns `null` when invalid; logs Supabase errors only.
 */
export async function fetchValidPromoRow(
  rawCode: string,
): Promise<PromoCodeRow | null> {
  const code = rawCode.trim();
  if (!code) return null;

  const db = getSupabaseServer();
  const { data, error } = await db
    .from("promo_codes")
    .select("id, code, discount_percent, expiry_date, is_active")
    .ilike("code", code)
    .maybeSingle();

  if (error) {
    console.error("fetchValidPromoRow: query failed", error);
    return null;
  }
  if (!data) return null;

  const row = data as PromoCodeRow;
  if (!row.is_active) return null;
  if (isExpired(String(row.expiry_date))) return null;
  return row;
}

/**
 * D1 - DESCRIBE: Guest-facing validation for the public booking flow and live price preview.
 * D2 - DECIDE: No auth; rejects inactive, expired, or unknown codes with clear copy.
 * D3 - DESIGN: Returns `discountPercent` only when `isValid`; Grand Oryx–friendly messages.
 */
export async function validatePromoCodeAction(code: string): Promise<{
  isValid: boolean;
  discountPercent: number;
  message: string;
}> {
  const trimmed = code.trim();
  if (!trimmed) {
    return {
      isValid: false,
      discountPercent: 0,
      message: "Enter a promotional code.",
    };
  }

  const row = await fetchValidPromoRow(trimmed);
  if (!row) {
    return {
      isValid: false,
      discountPercent: 0,
      message: "This code is not valid or has expired.",
    };
  }

  return {
    isValid: true,
    discountPercent: Number(row.discount_percent),
    message: `${row.discount_percent}% off applied — Grand Oryx`,
  };
}

/**
 * D1 - DESCRIBE: Admin-only insert for Task 13 promo management.
 * D2 - DECIDE: Uppercases code for stable matching; revalidates admin settings.
 * D3 - DESIGN: Returns ok/message JSON for client forms.
 */
export async function createPromoCodeAction(input: {
  code: string;
  discountPercent: number;
  expiryDate: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    await requireAdmin();
  } catch {
    return { ok: false, message: "Unauthorized." };
  }

  const code = input.code.trim().toUpperCase();
  if (!code) {
    return { ok: false, message: "Code is required." };
  }
  const pct = Math.round(Number(input.discountPercent));
  if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
    return { ok: false, message: "Discount must be between 0 and 100." };
  }
  const exp = input.expiryDate.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(exp)) {
    return { ok: false, message: "Use a valid expiry date." };
  }

  const db = getSupabaseServer();
  const { error } = await db.from("promo_codes").insert({
    code,
    discount_percent: pct,
    expiry_date: exp,
    is_active: true,
  });

  if (error) {
    console.error("createPromoCodeAction: insert failed", error);
    if (error.code === "23505") {
      return { ok: false, message: "That code already exists." };
    }
    return { ok: false, message: "Could not create promo code." };
  }

  revalidatePath("/admin/settings");
  return { ok: true };
}

export async function deletePromoCodeAction(
  id: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    await requireAdmin();
  } catch {
    return { ok: false, message: "Unauthorized." };
  }

  const db = getSupabaseServer();
  const { error } = await db.from("promo_codes").delete().eq("id", id.trim());
  if (error) {
    console.error("deletePromoCodeAction: delete failed", error);
    return { ok: false, message: "Could not delete promo code." };
  }
  revalidatePath("/admin/settings");
  return { ok: true };
}

export async function togglePromoCodeActiveAction(
  id: string,
  isActive: boolean,
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    await requireAdmin();
  } catch {
    return { ok: false, message: "Unauthorized." };
  }

  const db = getSupabaseServer();
  const { error } = await db
    .from("promo_codes")
    .update({ is_active: isActive })
    .eq("id", id.trim());

  if (error) {
    console.error("togglePromoCodeActiveAction: update failed", error);
    return { ok: false, message: "Could not update promo code." };
  }
  revalidatePath("/admin/settings");
  return { ok: true };
}
