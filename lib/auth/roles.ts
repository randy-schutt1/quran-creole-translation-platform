// lib/auth/roles.ts
//
// Server-side role check helpers. Symmetric with the `auth_has_role()`
// SQL helper used inside RLS policies.

import "server-only";
import { createServerClient } from "@/lib/supabase/server";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { AUTH_COOKIE_NAME, gateEnabled, verifyCookieDetailed } from "@/lib/auth/gate";
import { getActorLabel } from "@/lib/auth/actor";
import { recordAudit } from "@/lib/audit";
import type { RoleName } from "@/types/database";

/**
 * Roles that may change data. Everyone EXCEPT `viewer`. Read-only viewers
 * (the volunteer commenters) are authenticated and can read + create
 * discussion-note comments, but must never pass a write guard.
 */
export const WRITE_ROLES: RoleName[] = ["admin", "reviewer", "translator"];

export interface SessionInfo {
  userId: string | null;
  email: string | null;
  displayName: string | null;
  roles: RoleName[];
  isAuthenticated: boolean;
  /** True when Supabase isn't configured — UI runs in mock mode. */
  isMockMode: boolean;
}

const MOCK_SESSION: SessionInfo = {
  userId: null,
  email: "mock@local",
  displayName: "Mock Reviewer",
  roles: ["admin", "reviewer", "translator"],
  isAuthenticated: false,
  isMockMode: true,
};

async function getSharedGateSession(): Promise<SessionInfo | null> {
  if (!gateEnabled()) return null;
  try {
    const { cookies } = await import("next/headers");
    const cookieStore = await cookies();
    const { ok, role } = await verifyCookieDetailed(cookieStore.get(AUTH_COOKIE_NAME)?.value);
    if (!ok) return null;
    const actor = await getActorLabel();
    // The signed cookie carries the real role: "a" (ADMIN_PASSWORD) vs "u"
    // (APP_PASSWORD). Only "a" gets the admin role — otherwise every
    // reviewer with the shared password would pass requireRole("admin")
    // (final-lock, unlock, admin settings).
    const roles: RoleName[] =
      role === "a"
        ? ["admin", "reviewer", "translator"]
        : role === "v"
          ? ["viewer"]
          : ["reviewer", "translator"];
    return {
      userId: null,
      email: "shared-gate@local",
      displayName: actor ?? "Shared Gate Reviewer",
      roles,
      isAuthenticated: true,
      isMockMode: false,
    };
  } catch {
    return null;
  }
}

/**
 * Returns the current session + roles. In mock mode (no Supabase env),
 * returns a permissive admin/reviewer/translator session so the UI is
 * fully browsable.
 */
export async function getSession(): Promise<SessionInfo> {
  if (!SUPABASE_ENABLED) return MOCK_SESSION;

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    const sharedGateSession = await getSharedGateSession();
    if (sharedGateSession) return sharedGateSession;
    return { userId: null, email: null, displayName: null, roles: [], isAuthenticated: false, isMockMode: false };
  }

  const [{ data: profileRaw }, { data: roleRows }] = await Promise.all([
    supabase.from("profiles").select("display_name, email").eq("id", user.id).maybeSingle(),
    supabase
      .from("user_roles")
      .select("roles!inner(name)")
      .eq("user_id", user.id),
  ]);
  const profile = profileRaw as { display_name: string | null; email: string | null } | null;

  const roles = (roleRows ?? [])
    .map((r) => (r as unknown as { roles: { name: string } }).roles?.name)
    .filter(Boolean) as RoleName[];

  return {
    userId: user.id,
    email: profile?.email ?? user.email ?? null,
    displayName: profile?.display_name ?? user.email ?? null,
    roles,
    isAuthenticated: true,
    isMockMode: false,
  };
}

export async function hasRole(...roles: RoleName[]): Promise<boolean> {
  const session = await getSession();
  if (session.isMockMode) return true;
  return session.roles.some((r) => roles.includes(r));
}

export async function requireRole(...roles: RoleName[]): Promise<SessionInfo> {
  const session = await getSession();
  if (session.isMockMode) return session;
  if (!session.isAuthenticated) {
    throw new Error("Not authenticated");
  }
  if (!session.roles.some((r) => roles.includes(r))) {
    throw new Error(`Forbidden — requires one of: ${roles.join(", ")}`);
  }
  return session;
}

/** True iff the current session may change data (not a read-only viewer). */
export async function hasWriteAccess(): Promise<boolean> {
  return hasRole(...WRITE_ROLES);
}

/** Throws unless the current session may change data. */
export async function requireWriteAccess(): Promise<SessionInfo> {
  return requireRole(...WRITE_ROLES);
}

/**
 * Short-circuit guard for server actions that return a result object.
 * Returns `null` when the caller may write; otherwise returns a
 * `{ ok: false, message }` deny (and audits the blocked attempt) that the
 * action should return immediately.
 *
 *   const denied = await denyIfNoWriteAccess("glossary_add");
 *   if (denied) return denied;
 */
export async function denyIfNoWriteAccess(
  auditAction?: string,
): Promise<{ ok: false; message: string } | null> {
  if (await hasWriteAccess()) return null;
  if (auditAction) {
    await recordAudit({
      actorId: null,
      action: `${auditAction}_denied`,
      objectType: "auth",
      metadata: { reason: "viewer_read_only" },
    });
  }
  return {
    ok: false,
    message: "Read-only access — viewers cannot make changes.",
  };
}
