// lib/audit.ts
//
// Audit-log writer. Always writes via the service-role client because
// audit_logs has no RLS insert policy — only service role can write.
//
// In mock mode, logs to console so the call sites can be wired without a
// live database.

import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { getActorLabel } from "@/lib/auth/actor";
import { IS_DEMO } from "@/lib/demo/mode";

export interface AuditEvent {
  actorId: string | null;
  action: string;
  objectType: string;
  objectId?: string | null;
  oldValue?: unknown;
  newValue?: unknown;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export async function recordAudit(evt: AuditEvent): Promise<void> {
  // An audit row is a side effect of the action that triggered it. In demo
  // mode that action has already been refused, so drop this quietly rather
  // than raising a second, more confusing error on the way out.
  if (IS_DEMO) return;

  // Try to attach the per-session actor label so the audit log shows
  // *who* did each action even though we have no per-user Supabase auth.
  let actorLabel: string | null = null;
  try {
    actorLabel = await getActorLabel();
  } catch {
    /* outside a request scope (e.g. background task) — fine */
  }
  const metadata = {
    ...(evt.metadata ?? {}),
    ...(actorLabel ? { actor_label: actorLabel } : {}),
  };

  if (!SUPABASE_ENABLED) {
    console.info(
      "[audit:mock]",
      evt.action,
      evt.objectType,
      evt.objectId ?? "",
      metadata,
    );
    return;
  }

  try {
    const supabase = createServiceRoleClient();
    const { error } = await supabase.from("audit_logs").insert({
      actor_id: evt.actorId,
      action: evt.action,
      object_type: evt.objectType,
      object_id: evt.objectId ?? null,
      old_value: evt.oldValue ?? null,
      new_value: evt.newValue ?? null,
      metadata,
      ip_address: evt.ipAddress ?? null,
      user_agent: evt.userAgent ?? null,
    });
    if (error) console.warn("[audit] insert failed:", error.message, evt);
  } catch (err) {
    console.warn("[audit] insert threw:", err);
  }
}
