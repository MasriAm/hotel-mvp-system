"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "./auth";
import { getSupabaseServer } from "./supabase-server";
import { signSessionToken } from "./session-token";

/**
 * D1 - DESCRIBE: Validates username/password against `app_users`, then sets a signed HTTP-only session cookie and redirects to the dashboard.
 * D2 - DECIDE: Hackathon MVP stores passwords as plain text in `password` for speed; staff must still authenticate before any protected UI.
 * D3 - DESIGN: Compares submitted password to `user.password` with `===` (after trimming `username`); JWT uses `username` claim; failures use `/login?error=...`.
 */
export async function loginAction(formData: FormData): Promise<void> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!username || !password) {
    redirect(
      `/login?error=${encodeURIComponent("Username and password are required.")}`,
    );
  }

  const supabase = getSupabaseServer();
  const { data: user, error } = await supabase
    .from("app_users")
    .select("id, username, password, role")
    .eq("username", username)
    .maybeSingle();

  if (error) {
    console.error("loginAction: app_users query failed", error);
    redirect(
      `/login?error=${encodeURIComponent("Could not sign in. Try again.")}`,
    );
  }

  if (!user) {
    redirect(
      `/login?error=${encodeURIComponent("Invalid username or password.")}`,
    );
  }

  const ok = password === user.password;
  if (!ok) {
    redirect(
      `/login?error=${encodeURIComponent("Invalid username or password.")}`,
    );
  }

  const rawRole = String(user.role ?? "staff").toLowerCase();
  const role =
    rawRole === "admin"
      ? "admin"
      : rawRole === "desk_staff"
        ? "desk_staff"
        : "staff";

  let token: string;
  try {
    token = await signSessionToken({
      userId: user.id,
      username: user.username,
      role,
    });
  } catch (e) {
    console.error("loginAction: session token failed", e);
    redirect(
      `/login?error=${encodeURIComponent("Server configuration error (AUTH_SECRET).")}`,
    );
  }

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  redirect("/dashboard");
}

/**
 * D1 - DESCRIBE: Clears the session cookie and sends the user back to the login screen.
 * D2 - DECIDE: Shared devices at the front desk must be able to end a session quickly during the demo.
 * D3 - DESIGN: Deletes `hms_session` via `cookies()` then `redirect('/login')`.
 */
export async function logoutAction(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect("/login");
}
