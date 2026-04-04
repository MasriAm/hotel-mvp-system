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
