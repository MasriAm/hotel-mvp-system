import { SignJWT, jwtVerify } from "jose";

/** `admin` = full settings; `staff` / `desk_staff` = front desk (no `/admin`). */
export type SessionRole = "staff" | "desk_staff" | "admin";

export type SessionPayload = {
  userId: string;
  username: string;
  role: SessionRole;
};

/**
 * D1 - DESCRIBE: Returns the UTF-8 bytes of `AUTH_SECRET` for HS256 JWT signing and verification.
 * D2 - DECIDE: A shared secret keeps sessions tamper-proof without adding another hosted auth product during the hackathon.
 * D3 - DESIGN: Throws if the env var is missing so misconfiguration fails fast instead of silently accepting bad tokens.
 */
function getAuthSecretKey(): Uint8Array {
  const raw = process.env.AUTH_SECRET;
  if (!raw || raw.length < 16) {
    throw new Error("AUTH_SECRET must be set to a long random string.");
  }
  return new TextEncoder().encode(raw);
}

/**
 * D1 - DESCRIBE: Builds a signed JWT carrying user id, `username`, and `role` for the HTTP-only session cookie.
 * D2 - DECIDE: The middleware can verify the same token on every request without hitting the database.
 * D3 - DESIGN: HS256, 7-day expiry, subject = user UUID; claims include `username` and `role` (aligned with `app_users.username`).
 */
export async function signSessionToken(input: {
  userId: string;
  username: string;
  role: SessionRole;
}): Promise<string> {
  const token = await new SignJWT({
    username: input.username,
    role: input.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(input.userId)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getAuthSecretKey());
  return token;
}

/**
 * D1 - DESCRIBE: Validates the JWT string and returns structured session fields, or throws if invalid/expired.
 * D2 - DECIDE: Used by middleware (Edge) and server components so both agree on who is logged in.
 * D3 - DESIGN: Input: raw cookie value. Output: `SessionPayload` or throws `jwtVerify` error.
 */
export async function verifySessionToken(token: string): Promise<SessionPayload> {
  const { payload } = await jwtVerify(token, getAuthSecretKey());
  const userId = payload.sub;
  const username = payload.username;
  const role = payload.role;
  if (typeof userId !== "string" || typeof username !== "string") {
    throw new Error("Invalid session token payload.");
  }
  if (role !== "staff" && role !== "desk_staff" && role !== "admin") {
    throw new Error("Invalid role in session token.");
  }
  return { userId, username, role };
}
