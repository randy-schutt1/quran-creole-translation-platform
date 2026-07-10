"use server";

// lib/actions/admin.ts
//
// Admin-only platform actions: revalidate app cache, reset reviewer state,
// delete all project data. All routed through the service-role client.

import { revalidatePath } from "next/cache";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { recordAudit } from "@/lib/audit";
import { isCurrentUserAdmin } from "@/lib/auth/actor";

/**
 * Server actions are directly invokable by any authenticated client —
 * middleware only gates /admin PAGE navigation, not action POSTs. Every
 * action in this file must therefore re-verify the signed admin cookie
 * itself (same pattern as lib/actions/delete.ts).
 */
async function requireAdminOrDeny(action: string): Promise<AdminResult | null> {
  if (await isCurrentUserAdmin()) return null;
  await recordAudit({
    actorId: null,
    action: `${action}_denied`,
    objectType: "system",
    metadata: { reason: "not_admin" },
  });
  return { ok: false, message: "Forbidden: only the project admin can do this." };
}

export interface AdminResult {
  ok: boolean;
  message: string;
}

interface ConfirmedDangerInput {
  confirmation: string;
  backupAcknowledged: boolean;
}

const RESET_CONFIRMATION = "RESET REVIEWER DATA";
const DELETE_CONFIRMATION = "DELETE PROJECT DATA";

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
  const denied = await requireAdminOrDeny("admin_cache_clear");
  if (denied) return denied;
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
export async function resetSystemAction(input: ConfirmedDangerInput): Promise<AdminResult> {
  const denied = await requireAdminOrDeny("admin_system_reset");
  if (denied) return denied;
  if (input.confirmation !== RESET_CONFIRMATION || !input.backupAcknowledged) {
    await recordAudit({
      actorId: null,
      action: "admin_system_reset_blocked",
      objectType: "system",
      metadata: {
        backupAcknowledged: input.backupAcknowledged,
        confirmationMatched: input.confirmation === RESET_CONFIRMATION,
      },
    });
    return {
      ok: false,
      message: `Type ${RESET_CONFIRMATION} and confirm that a backup/export exists before resetting.`,
    };
  }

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
    metadata: { cleared: counts, confirmation: input.confirmation, backupAcknowledged: true },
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
export async function deleteProjectDataAction(input: ConfirmedDangerInput): Promise<AdminResult> {
  const denied = await requireAdminOrDeny("admin_project_data_delete");
  if (denied) return denied;
  if (process.env.ENABLE_HARD_PROJECT_DELETE !== "true") {
    await recordAudit({
      actorId: null,
      action: "admin_project_data_delete_blocked",
      objectType: "system",
      metadata: { reason: "ENABLE_HARD_PROJECT_DELETE is not true" },
    });
    return {
      ok: false,
      message: "Hard project delete is disabled. Set ENABLE_HARD_PROJECT_DELETE=true server-side to allow it.",
    };
  }
  if (input.confirmation !== DELETE_CONFIRMATION || !input.backupAcknowledged) {
    await recordAudit({
      actorId: null,
      action: "admin_project_data_delete_blocked",
      objectType: "system",
      metadata: {
        backupAcknowledged: input.backupAcknowledged,
        confirmationMatched: input.confirmation === DELETE_CONFIRMATION,
      },
    });
    return {
      ok: false,
      message: `Type ${DELETE_CONFIRMATION} and confirm that a backup/export exists before deleting.`,
    };
  }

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
    metadata: { cleared: counts, confirmation: input.confirmation, backupAcknowledged: true },
  });
  return {
    ok: true,
    message: `Project data deleted. Cleared rows: ${Object.entries(counts)
      .map(([t, c]) => `${t}:${c}`)
      .join(", ")}`,
  };
}
