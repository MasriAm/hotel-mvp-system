import { cookies } from "next/headers";
import {
  verifySessionToken,
  type SessionPayload,
  type SessionRole,
} from "./session-token";

export const SESSION_COOKIE = "hms_session";

export type { SessionPayload, SessionRole };

/**
 * D1 - DESCRIBE: Detects Next.js “dynamic server usage” errors thrown when `cookies()` runs during a static prerender pass.
 * D2 - DECIDE: Those errors must propagate so Next can mark the route dynamic; they are not invalid sessions.
 * D3 - DESIGN: Checks `digest === 'DYNAMIC_SERVER_USAGE'` on the thrown object.
 */
function isNextDynamicUsageError(e: unknown): boolean {
  return (
    typeof e === "object" &&
    e !== null &&
    "digest" in e &&
    (e as { digest?: string }).digest === "DYNAMIC_SERVER_USAGE"
  );
}

/**
 * D1 - DESCRIBE: Reads the HTTP-only session cookie and returns the verified user payload, or null if absent/invalid.
 * D2 - DECIDE: Server components and actions need a single source of truth for “who is logged in” without duplicating JWT logic.
 * D3 - DESIGN: Async (Next.js cookies API); swallows verify errors and returns null so callers can treat as logged out.
 */
export async function getSession(): Promise<SessionPayload | null> {
  try {
    const jar = await cookies();
    const raw = jar.get(SESSION_COOKIE)?.value;
    if (!raw) return null;
    return await verifySessionToken(raw);
  } catch (e) {
    if (isNextDynamicUsageError(e)) {
      throw e;
    }
    console.error("getSession: invalid or expired session", e);
    return null;
  }
}

/**
 * D1 - DESCRIBE: Returns the current session or throws so a server action can abort when the user is not authenticated.
 * D2 - DECIDE: Prevents unauthenticated POSTs to server actions even if someone bypasses the UI.
 * D3 - DESIGN: Uses `getSession()`; throws `Error` with a stable message for try/catch in actions.
 */
export async function requireSession(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) {
    throw new Error("Unauthorized");
  }
  return session;
}

/**
 * D1 - DESCRIBE: Same as `requireSession` but requires JWT `role === "admin"` for billing, services, and settings.
 * D2 - DECIDE: Mirrors middleware rules so server actions cannot be invoked without an admin session.
 * D3 - DESIGN: Throws `Error("Forbidden")` for stable handling in actions.
 */
export async function requireAdmin(): Promise<SessionPayload> {
  const session = await requireSession();
  if (session.role !== "admin") {
    throw new Error("Forbidden");
  }
  return session;
}
