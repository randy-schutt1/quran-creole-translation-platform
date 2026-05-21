"use server";

// lib/actions/admin.ts
//
// Admin-only platform actions: revalidate app cache, reset reviewer state,
// delete all project data. All routed through the service-role client.

import { revalidatePath } from "next/cache";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { recordAudit } from "@/lib/audit";

export interface AdminResult {
  ok: boolean;
  message: string;
}

const ALL_PATHS = [
  "/dashboard",
  "/surahs",
  "/review-queue",
  "/glossary",
  "/discussion-notes",
  "/calendar",
  "/version-history",
  "/ai-drafts",
  "/approved",
  "/exports",
  "/admin",
  "/import",
];

export async function clearCacheAction(): Promise<AdminResult> {
  for (const p of ALL_PATHS) revalidatePath(p);
  await recordAudit({
    actorId: null,
    action: "admin_cache_cleared",
    objectType: "system",
    metadata: { paths: ALL_PATHS },
  });
  return { ok: true, message: `Revalidated ${ALL_PATHS.length} routes.` };
}

/**
 * Soft reset: delete all reviewer-generated rows (drafts, approvals,
 * suggestions, segments) but KEEP the 114 surahs + 6,236 seeded ayahs,
 * the roles list, settings, and audit history. Useful when wiping test data.
 */
export async function resetSystemAction(): Promise<AdminResult> {
  if (!SUPABASE_ENABLED) {
    return { ok: false, message: "Supabase not configured — nothing to reset." };
  }
  const svc = createServiceRoleClient();
  const toClear = [
    "translation_current",
    "approvals",
    "ai_suggestions",
    "translation_versions",
    "segments",
    "glossary_terms",
    "discussion_notes",
    "calendar_events",
    "milestones",
    "exports",
  ];
  const counts: Record<string, number> = {};
  for (const table of toClear) {
    const { count: before } = await svc.from(table).select("*", { count: "exact", head: true });
    const { error } = await svc.from(table).delete().not("id", "is", null);
    const count = before ?? 0;
    if (error) {
      return { ok: false, message: `Failed clearing ${table}: ${error.message}` };
    }
    counts[table] = count ?? 0;
  }
  for (const p of ALL_PATHS) revalidatePath(p);
  await recordAudit({
    actorId: null,
    action: "admin_system_reset",
    objectType: "system",
    metadata: { cleared: counts },
  });
  return {
    ok: true,
    message: `Reset complete. Cleared rows: ${Object.entries(counts)
      .map(([t, c]) => `${t}:${c}`)
      .join(", ")}`,
  };
}

/**
 * Hard delete: everything resetSystemAction clears PLUS surahs, ayahs,
 * roles, and settings. Project goes back to its post-migration empty state.
 * Audit logs are preserved.
 */
export async function deleteProjectDataAction(): Promise<AdminResult> {
  if (!SUPABASE_ENABLED) {
    return { ok: false, message: "Supabase not configured — nothing to delete." };
  }
  const svc = createServiceRoleClient();
  const toClear = [
    "translation_current",
    "approvals",
    "ai_suggestions",
    "translation_versions",
    "segments",
    "ayahs",
    "surahs",
    "glossary_usage",
    "glossary_terms",
    "discussion_links",
    "discussion_notes",
    "calendar_events",
    "milestones",
    "exports",
    "attachments",
  ];
  const counts: Record<string, number> = {};
  for (const table of toClear) {
    const { count: before } = await svc.from(table).select("*", { count: "exact", head: true });
    const { error } = await svc.from(table).delete().not("id", "is", null);
    const count = before ?? 0;
    if (error) {
      return { ok: false, message: `Failed deleting ${table}: ${error.message}` };
    }
    counts[table] = count ?? 0;
  }
  for (const p of ALL_PATHS) revalidatePath(p);
  await recordAudit({
    actorId: null,
    action: "admin_project_data_deleted",
    objectType: "system",
    metadata: { cleared: counts },
  });
  return {
    ok: true,
    message: `Project data deleted. Cleared rows: ${Object.entries(counts)
      .map(([t, c]) => `${t}:${c}`)
      .join(", ")}`,
  };
}
