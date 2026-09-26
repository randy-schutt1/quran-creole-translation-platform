// lib/auth/actor.ts
//
// Lightweight "who is this user" mechanism for audit attribution while the
// app still uses the shared-password gate. The user types a display name on
// the login page; we store it in a non-HttpOnly cookie so audit writes and
// the header chip can read it.
//
// We also expose `isCurrentUserAdmin()` which verifies the *signed* auth
// cookie server-side — that's the real security boundary. The companion
// non-HttpOnly cookie `IS_ADMIN_HINT_COOKIE_NAME` ("1" or "0") is a UX-only
// hint that client components can read to hide buttons without an extra
// round-trip. NEVER use the hint cookie for any actual permission check.

import "server-only";
import { cookies } from "next/headers";
import { AUTH_COOKIE_NAME, verifyAdminCookie, verifyCookieDetailed, type AuthRole } from "./gate";

export const ACTOR_COOKIE_NAME = "qhct.actor";
export const IS_ADMIN_HINT_COOKIE_NAME = "qhct.is_admin";

export async function getActorLabel(): Promise<string | null> {
  try {
    const c = await cookies();
    const v = c.get(ACTOR_COOKIE_NAME)?.value?.trim();
    return v ? v.slice(0, 80) : null;
  } catch {
    return null;
  }
}

/**
 * Verify the signed auth cookie and return the gate role ("a" | "u" | "c"),
 * or null if there is no valid session. Use for UI shaping (e.g. slimming the
 * sidebar for comment-only volunteers). Server-side permission enforcement
 * still goes through requireRole()/requireAdmin(), not this.
 */
export async function getGateRole(): Promise<AuthRole | null> {
  try {
    const c = await cookies();
    const { ok, role } = await verifyCookieDetailed(c.get(AUTH_COOKIE_NAME)?.value);
    return ok ? role : null;
  } catch {
    return null;
  }
}

/**
 * Verify the signed auth cookie and return true iff the role is "a" (admin).
 * This is the function to call from server components, route handlers, and
 * server actions for any real permission check.
 */
export async function isCurrentUserAdmin(): Promise<boolean> {
  try {
    const c = await cookies();
    const v = c.get(AUTH_COOKIE_NAME)?.value;
    return await verifyAdminCookie(v);
  } catch {
    return false;
  }
}

/**
 * Throws if the current request is not from an admin. Use in server
 * actions / route handlers that perform destructive operations.
 */
export async function requireAdmin(): Promise<void> {
  const ok = await isCurrentUserAdmin();
  if (!ok) {
    throw new Error("Forbidden: this action requires admin privileges.");
  }
}
