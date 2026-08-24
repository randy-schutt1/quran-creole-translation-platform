// lib/auth/roles.ts
//
// Server-side role check helpers. Symmetric with the `auth_has_role()`
// SQL helper used inside RLS policies.

import "server-only";
import { createServerClient } from "@/lib/supabase/server";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { AUTH_COOKIE_NAME, gateEnabled, verifyCookieDetailed } from "@/lib/auth/gate";
import { getActorLabel } from "@/lib/auth/actor";
import { IS_DEMO, refuseDemoWrite } from "@/lib/demo/mode";
import type { RoleName } from "@/types/database";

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

/**
 * The session a public-demo visitor gets: authenticated enough to browse, with
 * no role at all. Every mutating action gates on requireRole(), and an empty
 * role list fails all of them — so this is the read-only identity, not a
 * cosmetic one.
 */
const DEMO_SESSION: SessionInfo = {
  userId: null,
  email: null,
  displayName: "Demo visitor",
  roles: [],
  isAuthenticated: true,
  isMockMode: false,
};

async function getSharedGateSession(): Promise<SessionInfo | null> {
  if (!gateEnabled()) return null;
  try {
    const { cookies } = await import("next/headers");
    const cookieStore = await cookies();
    const { ok, role } = await verifyCookieDetailed(cookieStore.get(AUTH_COOKIE_NAME)?.value);
    if (!ok) return null;
    const actor = await getActorLabel();
    // The signed cookie carries the real role:
    //   "a" (ADMIN_PASSWORD)     → full admin
    //   "u" (APP_PASSWORD)       → reviewer / translator (can edit the translation)
    //   "c" (VOLUNTEER_PASSWORD) → comment-only volunteer
    // Only "a" gets the admin role — otherwise every reviewer with the shared
    // password would pass requireRole("admin") (final-lock, unlock, admin
    // settings). "commenter" is intentionally NOT in any translation-mutating
    // action's allow-list, so a volunteer can read + add discussion notes but
    // cannot edit or approve the sacred text.
    const roles: RoleName[] =
      role === "a"
        ? ["admin", "reviewer", "translator"]
        : role === "c"
          ? ["commenter"]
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
  // Checked before the mock-mode branch: MOCK_SESSION hands out admin +
  // reviewer + translator so a first-boot developer can click around, which is
  // the opposite of what a public demo needs.
  if (IS_DEMO) return DEMO_SESSION;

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
  if (IS_DEMO) return false;
  const session = await getSession();
  if (session.isMockMode) return true;
  return session.roles.some((r) => roles.includes(r));
}

export async function requireRole(...roles: RoleName[]): Promise<SessionInfo> {
  // Every translation-mutating server action passes through here, so refusing
  // in demo mode stops a write before it reaches the database client — and
  // gives the caller a message about the demo rather than about permissions.
  if (IS_DEMO) refuseDemoWrite(`requires one of: ${roles.join(", ")}`);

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
