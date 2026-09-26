// lib/auth/tier.ts
//
// Maps a Supabase user's assigned roles to a signed-cookie tier so the
// shared-password middleware and the escalation-safe fallback in
// getSession() agree with the user's real privileges.
//
//   admin                       -> "a"
//   reviewer / translator       -> "u"
//   viewer (or nothing else)    -> "v"   (least privilege)
//
// Signing "v" for viewers is what prevents the "expired viewer becomes a
// reviewer" escalation: if the Supabase session later lapses but the 30-day
// gate cookie survives, the shared-gate fallback resolves "v" -> ["viewer"]
// rather than granting reviewer/translator.

import "server-only";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import type { AuthRole } from "@/lib/auth/gate";

/** Fetch the role names assigned to a Supabase user id. */
export async function getRoleNamesForUser(userId: string): Promise<string[]> {
  if (!SUPABASE_ENABLED || !userId) return [];
  try {
    const svc = createServiceRoleClient();
    const { data } = await svc
      .from("user_roles")
      .select("roles!inner(name)")
      .eq("user_id", userId);
    return ((data ?? []) as unknown as { roles: { name: string } }[])
      .map((r) => r.roles?.name)
      .filter(Boolean);
  } catch {
    return [];
  }
}

/** Map a set of role names to the least-privilege cookie tier that covers them. */
export function tierForRoles(roleNames: string[]): AuthRole {
  if (roleNames.includes("admin")) return "a";
  if (roleNames.includes("reviewer") || roleNames.includes("translator")) return "u";
  return "v";
}

/** Resolve the signed-cookie tier for a Supabase user id. */
export async function resolveCookieTierForUser(userId: string | undefined | null): Promise<AuthRole> {
  if (!userId) return "v";
  return tierForRoles(await getRoleNamesForUser(userId));
}
