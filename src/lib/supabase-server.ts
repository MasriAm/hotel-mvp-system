import { createClient, SupabaseClient } from "@supabase/supabase-js";

/**
 * D1 - DESCRIBE: Returns a Supabase client for trusted server-only code (service role when configured).
 * D2 - DECIDE: Login and CRUD must read/write `app_users`, rooms, and guests even when RLS is enabled for anon clients.
 * D3 - DESIGN: Uses `SUPABASE_SERVICE_ROLE_KEY` when set; otherwise falls back to the anon key and logs a warning once.
 */
export function getSupabaseServer(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const key = serviceKey ?? anonKey;
  if (!url || !key) {
    throw new Error("Missing Supabase URL or API key for server client.");
  }
  if (!serviceKey && process.env.NODE_ENV === "development") {
    console.warn(
      "getSupabaseServer: SUPABASE_SERVICE_ROLE_KEY is not set; using anon key. Set the service role for reliable staff auth and CRUD.",
    );
  }
  return createClient(url, key);
}

/**
 * D1 - DESCRIBE: Supabase client that uses only the service role key (no anon fallback).
 * D2 - DECIDE: Staff `/services` queue reads must bypass RLS; anon must never be used for those queries.
 * D3 - DESIGN: Throws a clear error if `SUPABASE_SERVICE_ROLE_KEY` is unset so misconfiguration surfaces immediately.
 */
export function getSupabaseServiceRoleStrict(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url?.trim() || !serviceKey?.trim()) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY (and NEXT_PUBLIC_SUPABASE_URL) are required for staff service fetches. Do not use the anon key.",
    );
  }
  return createClient(url, serviceKey);
}
