import { getSupabaseServer } from "./supabase-server";

export type GuestRecord = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  id_document: string | null;
  national_id: string | null;
  created_at: string;
  updated_at: string;
};

/**
 * D1 - DESCRIBE: Loads all guests sorted by name for the registry table.
 * D2 - DECIDE: Reception needs a searchable list to attach bookings and avoid duplicate profiles.
 * D3 - DESIGN: Returns `GuestRecord[]`; throws on database failure.
 */
export async function getGuests(): Promise<GuestRecord[]> {
  const supabase = getSupabaseServer();
  const { data, error } = await supabase
    .from("guests")
    .select("*")
    .order("full_name", { ascending: true });

  if (error) {
    console.error("getGuests: query failed", error);
    throw new Error("Could not load guests.");
  }
  return (data ?? []) as GuestRecord[];
}

/**
 * D1 - DESCRIBE: Loads one guest row for the edit form.
 * D2 - DECIDE: Email and national ID must be shown exactly as stored before staff changes them.
 * D3 - DESIGN: Input: UUID; output: `GuestRecord` or `null`.
 */
export async function getGuestById(id: string): Promise<GuestRecord | null> {
  const supabase = getSupabaseServer();
  const { data, error } = await supabase
    .from("guests")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("getGuestById: query failed", error);
    throw new Error("Could not load guest.");
  }
  return data as GuestRecord | null;
}
