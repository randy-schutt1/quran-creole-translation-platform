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
  if (!SUPABASE_ENABLED) {
    console.info("[audit:mock]", evt.action, evt.objectType, evt.objectId ?? "", evt.metadata ?? {});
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
      metadata: evt.metadata ?? null,
      ip_address: evt.ipAddress ?? null,
      user_agent: evt.userAgent ?? null,
    });
    if (error) console.warn("[audit] insert failed:", error.message, evt);
  } catch (err) {
    console.warn("[audit] insert threw:", err);
  }
}
