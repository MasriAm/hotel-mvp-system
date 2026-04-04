"use server";

import { requireSession } from "./auth";
import { getSupabaseServer } from "./supabase-server";

/**
 * D1 - DESCRIBE: Builds CSV rows for the rooms inventory export (number, type, rate, status).
 * D2 - DECIDE: Server-only after `requireSession`; mirrors Task 10 universal CSV pattern used on bookings/invoices.
 * D3 - DESIGN: Returns serializable `headers` + `rows` for `DownloadCsvButton` on the rooms page.
 */
export async function exportRoomsCsvAction(): Promise<{
  headers: string[];
  rows: (string | number)[][];
}> {
  await requireSession();
  const supabase = getSupabaseServer();
  const { data, error } = await supabase
    .from("rooms")
    .select("room_number, room_type, nightly_rate, status")
    .order("room_number", { ascending: true });

  if (error) {
    console.error("exportRoomsCsvAction: query failed", error);
    throw new Error("Could not load rooms for export.");
  }

  const headers = ["room_number", "room_type", "nightly_rate", "status"];
  const rows = (data ?? []).map((r) => [
    r.room_number,
    r.room_type,
    Number(r.nightly_rate),
    r.status,
  ]);
  return { headers, rows };
}

/**
 * D1 - DESCRIBE: Builds CSV rows for the guest registry (name, email, phone, national_id, total_spent).
 * D2 - DECIDE: `total_spent` sums `grand_total` on invoices with `payment_status` paid, joined via `bookings.guest_id`.
 * D3 - DESIGN: Guests with no paid invoices export `0`; two queries avoid N+1 per guest.
 */
export async function exportGuestsCsvAction(): Promise<{
  headers: string[];
  rows: (string | number)[][];
}> {
  await requireSession();
  const supabase = getSupabaseServer();

  const [guestsRes, invRes] = await Promise.all([
    supabase
      .from("guests")
      .select("id, full_name, email, phone, national_id")
      .order("full_name", { ascending: true }),
    supabase
      .from("invoices")
      .select("grand_total, payment_status, bookings(guest_id)"),
  ]);

  if (guestsRes.error) {
    console.error("exportGuestsCsvAction: guests", guestsRes.error);
    throw new Error("Could not load guests for export.");
  }
  if (invRes.error) {
    console.error("exportGuestsCsvAction: invoices", invRes.error);
    throw new Error("Could not load invoices for export.");
  }

  const spentByGuest = new Map<string, number>();
  for (const inv of invRes.data ?? []) {
    if (String(inv.payment_status ?? "").toLowerCase() !== "paid") continue;
    const b = inv.bookings as
      | { guest_id?: string }
      | { guest_id?: string }[]
      | null;
    const b0 = Array.isArray(b) ? b[0] : b;
    const gid =
      b0 && typeof b0 === "object" && "guest_id" in b0
        ? String((b0 as { guest_id: string }).guest_id)
        : "";
    if (!gid) continue;
    const gt = Number(inv.grand_total);
    if (!Number.isFinite(gt)) continue;
    spentByGuest.set(gid, (spentByGuest.get(gid) ?? 0) + gt);
  }

  const headers = [
    "full_name",
    "email",
    "phone",
    "national_id",
    "total_spent",
  ];
  const rows = (guestsRes.data ?? []).map((g) => {
    const id = String(g.id);
    const raw = spentByGuest.get(id) ?? 0;
    const total = Math.round(raw * 100) / 100;
    return [
      g.full_name,
      g.email,
      g.phone ?? "",
      g.national_id ?? "",
      total,
    ];
  });

  return { headers, rows };
}
