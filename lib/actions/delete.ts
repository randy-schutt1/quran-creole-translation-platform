"use server";

// lib/actions/delete.ts
//
// Hard-delete a row by id from a whitelisted set of tables. Uses the
// service-role client because the shared-password gate doesn't
// authenticate to Supabase. Writes an audit log entry per delete.

import { revalidatePath } from "next/cache";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { recordAudit } from "@/lib/audit";
import { isCurrentUserAdmin } from "@/lib/auth/actor";

export type DeletableTable =
  | "glossary_terms"
  | "discussion_notes"
  | "calendar_events"
  | "milestones";

const REVALIDATE: Record<DeletableTable, string[]> = {
  glossary_terms: ["/glossary"],
  discussion_notes: ["/discussion-notes"],
  calendar_events: ["/calendar", "/dashboard"],
  milestones: ["/calendar", "/dashboard"],
};

export interface DeleteResult {
  ok: boolean;
  message: string;
}

export async function deleteRow(
  table: DeletableTable,
  id: string,
): Promise<DeleteResult> {
  if (!id) return { ok: false, message: "Missing id." };

  // Hard requirement: only the project admin may delete anything. The
  // client UI hides delete buttons for reviewers, but a malicious caller
  // could still hit this server action, so we re-check the signed cookie.
  const admin = await isCurrentUserAdmin();
  if (!admin) {
    await recordAudit({
      actorId: null,
      action: `${table}_delete_denied`,
      objectType: table,
      objectId: id,
      metadata: { reason: "not_admin" },
    });
    return { ok: false, message: "Forbidden: only the project admin can delete." };
  }

  if (!SUPABASE_ENABLED) {
    await recordAudit({
      actorId: null,
      action: `${table}_deleted_mock`,
      objectType: table,
      objectId: id,
      metadata: { note: "mock-mode" },
    });
    return { ok: true, message: "Deleted (mock mode)." };
  }

  let svc;
  try {
    svc = createServiceRoleClient();
  } catch (e) {
    return {
      ok: false,
      message: `SUPABASE_SERVICE_ROLE_KEY missing. ${e instanceof Error ? e.message : ""}`.trim(),
    };
  }

  const { error } = await svc.from(table).delete().eq("id", id);
  if (error) return { ok: false, message: `Delete failed: ${error.message}` };

  await recordAudit({
    actorId: null,
    action: `${table}_deleted`,
    objectType: table,
    objectId: id,
    metadata: {},
  });

  for (const p of REVALIDATE[table]) revalidatePath(p);

  return { ok: true, message: "Deleted." };
}
