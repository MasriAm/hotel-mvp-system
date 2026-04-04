"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "./auth";
import { placeRoomInMaintenance } from "./actions";
import { getSupabaseServer } from "./supabase-server";

/**
 * D1 - DESCRIBE: Inserts a `rooms` row after duplicate room-number checks and staff auth.
 * D2 - DECIDE: Two rooms cannot share a number; we validate before insert so judges see a clear message instead of a DB error.
 * D3 - DESIGN: Reads form fields; redirects to `/rooms?error=` on failure, `/rooms?saved=1` on success; revalidates the list.
 */
export async function createRoomAction(formData: FormData): Promise<void> {
  try {
    await requireSession();
  } catch {
    redirect("/login");
  }

  const roomNumber = String(formData.get("room_number") ?? "").trim();
  const roomType = String(formData.get("room_type") ?? "standard").trim();
  const floorRaw = String(formData.get("floor") ?? "").trim();
  const status = String(formData.get("status") ?? "available").trim();
  const nightlyRateRaw = String(formData.get("nightly_rate") ?? "").trim();
  const maxOccRaw = String(formData.get("max_occupancy") ?? "2").trim();
  const notesRaw = String(formData.get("notes") ?? "").trim();

  if (!roomNumber) {
    redirect(`/rooms?error=${encodeURIComponent("Room number is required.")}`);
  }

  const nightlyRate = Number(nightlyRateRaw);
  const maxOccupancy = Number(maxOccRaw);
  if (!Number.isFinite(nightlyRate) || nightlyRate < 0) {
    redirect(`/rooms?error=${encodeURIComponent("Nightly rate must be a valid number.")}`);
  }
  if (!Number.isFinite(maxOccupancy) || maxOccupancy < 1) {
    redirect(`/rooms?error=${encodeURIComponent("Max occupancy must be at least 1.")}`);
  }

  const floor =
    floorRaw === "" ? null : Number(floorRaw);
  if (floor !== null && !Number.isFinite(floor)) {
    redirect(`/rooms?error=${encodeURIComponent("Floor must be a number or empty.")}`);
  }

  const supabase = getSupabaseServer();
  const { data: taken } = await supabase
    .from("rooms")
    .select("id")
    .eq("room_number", roomNumber)
    .maybeSingle();

  if (taken) {
    redirect(
      `/rooms?error=${encodeURIComponent("That room number is already in use.")}`,
    );
  }

  const { error } = await supabase.from("rooms").insert({
    room_number: roomNumber,
    room_type: roomType,
    floor,
    status,
    nightly_rate: nightlyRate,
    max_occupancy: maxOccupancy,
    notes: notesRaw === "" ? null : notesRaw,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    console.error("createRoomAction: insert failed", error);
    if (error.code === "23505") {
      redirect(
        `/rooms?error=${encodeURIComponent("That room number is already in use.")}`,
      );
    }
    redirect(
      `/rooms?error=${encodeURIComponent("Could not create room.")}`,
    );
  }

  revalidatePath("/rooms");
  redirect("/rooms?saved=1");
}

/**
 * D1 - DESCRIBE: Updates an existing room while ensuring another row does not already own the same room number.
 * D2 - DECIDE: Staff renames or retags rooms often; uniqueness must hold across edits, not only on create.
 * D3 - DESIGN: Expects hidden field `id`; same validation as create; redirects with query flags.
 */
export async function updateRoomAction(formData: FormData): Promise<void> {
  try {
    await requireSession();
  } catch {
    redirect("/login");
  }

  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    redirect(`/rooms?error=${encodeURIComponent("Missing room id.")}`);
  }

  const roomNumber = String(formData.get("room_number") ?? "").trim();
  const roomType = String(formData.get("room_type") ?? "standard").trim();
  const floorRaw = String(formData.get("floor") ?? "").trim();
  const status = String(formData.get("status") ?? "available").trim();
  const nightlyRateRaw = String(formData.get("nightly_rate") ?? "").trim();
  const maxOccRaw = String(formData.get("max_occupancy") ?? "2").trim();
  const notesRaw = String(formData.get("notes") ?? "").trim();

  if (!roomNumber) {
    redirect(`/rooms?error=${encodeURIComponent("Room number is required.")}`);
  }

  const nightlyRate = Number(nightlyRateRaw);
  const maxOccupancy = Number(maxOccRaw);
  if (!Number.isFinite(nightlyRate) || nightlyRate < 0) {
    redirect(`/rooms?error=${encodeURIComponent("Nightly rate must be a valid number.")}`);
  }
  if (!Number.isFinite(maxOccupancy) || maxOccupancy < 1) {
    redirect(`/rooms?error=${encodeURIComponent("Max occupancy must be at least 1.")}`);
  }

  const floor =
    floorRaw === "" ? null : Number(floorRaw);
  if (floor !== null && !Number.isFinite(floor)) {
    redirect(`/rooms?error=${encodeURIComponent("Floor must be a number or empty.")}`);
  }

  const supabase = getSupabaseServer();
  const { data: conflict } = await supabase
    .from("rooms")
    .select("id")
    .eq("room_number", roomNumber)
    .neq("id", id)
    .maybeSingle();

  if (conflict) {
    redirect(
      `/rooms?error=${encodeURIComponent("Another room already uses that number.")}`,
    );
  }

  const { error } = await supabase
    .from("rooms")
    .update({
      room_number: roomNumber,
      room_type: roomType,
      floor,
      status,
      nightly_rate: nightlyRate,
      max_occupancy: maxOccupancy,
      notes: notesRaw === "" ? null : notesRaw,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    console.error("updateRoomAction: update failed", error);
    if (error.code === "23505") {
      redirect(
        `/rooms?error=${encodeURIComponent("Another room already uses that number.")}`,
      );
    }
    redirect(
      `/rooms?error=${encodeURIComponent("Could not update room.")}`,
    );
  }

  revalidatePath("/rooms");
  redirect(`/rooms?edit=${encodeURIComponent(id)}&saved=1`);
}

/**
 * D1 - DESCRIBE: Deletes a room row by id (fails if foreign keys still reference it).
 * D2 - DECIDE: Removing a bad test room must be possible from the UI without opening SQL.
 * D3 - DESIGN: Hidden `id` field; redirects back with success or a readable error.
 */
export async function deleteRoomAction(formData: FormData): Promise<void> {
  try {
    await requireSession();
  } catch {
    redirect("/login");
  }

  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    redirect(`/rooms?error=${encodeURIComponent("Missing room id.")}`);
  }

  const supabase = getSupabaseServer();
  const { error } = await supabase.from("rooms").delete().eq("id", id);

  if (error) {
    console.error("deleteRoomAction: delete failed", error);
    redirect(
      `/rooms?error=${encodeURIComponent("Could not delete room. It may still have bookings.")}`,
    );
  }

  revalidatePath("/rooms");
  redirect("/rooms?deleted=1");
}

/**
 * D1 - DESCRIBE: Shared body for maintenance logging; returns structured result so modal flows can `router.refresh()` without redirects.
 * D2 - DECIDE: `logMaintenanceAction` keeps redirect UX for the legacy full-page form; `submitMaintenanceLogAction` uses the same core.
 * D3 - DESIGN: `roomId`, `reason`, optional `end_date`; `start_date` is server today; `status` fixed `in_progress`.
 */
async function executeMaintenanceLog(
  formData: FormData,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const roomId = String(formData.get("roomId") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim();
  const startDate = new Date().toISOString().split("T")[0];
  const endDateRaw = String(formData.get("end_date") ?? "").trim();
  const endDate =
    endDateRaw.trim() === "" ? null : endDateRaw.trim();

  if (!roomId) {
    return { ok: false, error: "Select a room for maintenance." };
  }

  const result = await placeRoomInMaintenance({
    roomId,
    reason,
    startDate,
    endDate,
    status: "in_progress",
  });

  if (!result.ok) {
    return { ok: false, error: result.message };
  }

  revalidatePath("/rooms");
  revalidatePath("/dashboard");
  return { ok: true };
}

/**
 * D1 - DESCRIBE: Wraps `placeRoomInMaintenance` with staff auth so only logged-in users can pull a room offline.
 * D2 - DECIDE: The raw booking action has no session check; this wrapper enforces the same bar as other staff tools.
 * D3 - DESIGN: `roomId`, `reason`, optional `end_date`; `start_date` is server `today` (ISO date); `status` fixed `in_progress`; redirects with `maintenance=1` or `error=`.
 */
export async function logMaintenanceAction(formData: FormData): Promise<void> {
  try {
    await requireSession();
  } catch {
    redirect("/login");
  }

  const r = await executeMaintenanceLog(formData);
  if (!r.ok) {
    redirect(`/rooms?error=${encodeURIComponent(r.error)}`);
  }

  redirect("/rooms?maintenance=1");
}

/**
 * D1 - DESCRIBE: Same as `logMaintenanceAction` but returns JSON for client modals that call `router.refresh()` without scroll jumps.
 * D2 - DECIDE: Avoids `redirect()` on success so the rooms table can stay in place after logging.
 * D3 - DESIGN: `{ ok, error }` contract for `useTransition` + form handlers.
 */
export async function submitMaintenanceLogAction(
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireSession();
  } catch {
    return { ok: false, error: "Unauthorized" };
  }
  const r = await executeMaintenanceLog(formData);
  if (!r.ok) return { ok: false, error: r.error };
  return { ok: true };
}

/**
 * D1 - DESCRIBE: RPC-backed resolve for a room in maintenance; shared by redirect and modal submit paths.
 * D2 - DECIDE: Single code path keeps RPC error handling identical for both UXes.
 * D3 - DESIGN: Returns `{ ok, error }` for modal refresh; redirect wrapper preserves legacy form POSTs.
 */
async function executeResolveMaintenance(
  roomId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const id = roomId.trim();
  if (!id) {
    return { ok: false, error: "Missing room id." };
  }

  const supabase = getSupabaseServer();
  const { data: room, error: roomErr } = await supabase
    .from("rooms")
    .select("id, status")
    .eq("id", id)
    .maybeSingle();

  if (roomErr) {
    console.error("executeResolveMaintenance: room lookup failed", roomErr);
    return { ok: false, error: "Could not verify room." };
  }
  if (!room) {
    return { ok: false, error: "Room not found." };
  }
  if (room.status !== "maintenance") {
    return { ok: false, error: "Room is not in maintenance." };
  }

  const { error: rpcErr } = await supabase.rpc("resolve_maintenance_for_room", {
    p_room_id: id,
  });

  if (rpcErr) {
    console.error("executeResolveMaintenance: rpc failed", rpcErr);
    return {
      ok: false,
      error: rpcErr.message || "Could not resolve maintenance.",
    };
  }

  revalidatePath("/rooms");
  revalidatePath("/dashboard");
  return { ok: true };
}

/**
 * D1 - DESCRIBE: Completes active `maintenance_logs` for a room and sets `rooms.status` back to `available` in one DB transaction.
 * D2 - DECIDE: Staff must not leave rooms stuck in `maintenance` after work finishes; resolving log + inventory together avoids drift.
 * D3 - DESIGN: Calls RPC `resolve_maintenance_for_room`; `roomId` from bound form; revalidates `/rooms` and `/dashboard`; redirects with flash.
 */
export async function resolveMaintenanceAction(
  roomId: string,
  _formData: FormData,
): Promise<void> {
  try {
    await requireSession();
  } catch {
    redirect("/login");
  }

  const r = await executeResolveMaintenance(roomId);
  if (!r.ok) {
    redirect(`/rooms?error=${encodeURIComponent(r.error)}`);
  }

  redirect("/rooms?resolvedMaintenance=1");
}

/**
 * D1 - DESCRIBE: Non-redirecting resolve for inline table actions with `router.refresh()`.
 * D2 - DECIDE: Matches `submitMaintenanceLogAction` pattern for consistent client handling.
 * D3 - DESIGN: `{ ok, error }` for `RoomRowActions` transitions.
 */
export async function submitResolveMaintenanceAction(
  roomId: string,
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireSession();
  } catch {
    return { ok: false, error: "Unauthorized" };
  }
  const r = await executeResolveMaintenance(roomId);
  if (!r.ok) return { ok: false, error: r.error };
  return { ok: true };
}
