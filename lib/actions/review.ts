"use server";

// lib/actions/review.ts
//
// Server actions for the review workflow: approve, needs-revision, reject,
// and (admin-only) final-lock. Each action:
//
//   1. Verifies the caller's role.
//   2. Writes a row to `approvals`.
//   3. Updates `segments.status` accordingly.
//   4. Records an audit_logs entry via the service-role client.
//
// In mock mode (no Supabase env), the action no-ops on the database but
// still invokes recordAudit() so the call site is exercisable end-to-end.

import { revalidatePath } from "next/cache";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireRole, getSession } from "@/lib/auth/roles";
import { recordAudit } from "@/lib/audit";
import type {
  ApprovalLevel,
  ApprovalStatus,
  SegmentStatus,
} from "@/types/database";

interface ReviewActionInput {
  segmentId: string;
  versionId: string;
  note?: string;
}

async function transition(
  input: ReviewActionInput,
  level: ApprovalLevel,
  status: ApprovalStatus,
  nextSegmentStatus: SegmentStatus,
  action: string,
) {
  const session = await requireRole("admin", "reviewer");

  if (SUPABASE_ENABLED) {
    const supabase = createServiceRoleClient();
    const { error: approvalErr } = await supabase.from("approvals").insert({
      segment_id: input.segmentId,
      version_id: input.versionId,
      approved_by: session.userId,
      approval_level: level,
      approval_status: status,
      approval_note: input.note ?? null,
    });
    if (approvalErr) throw new Error(`approvals insert failed: ${approvalErr.message}`);

    const { error: segErr } = await supabase
      .from("segments")
      .update({ status: nextSegmentStatus })
      .eq("id", input.segmentId);
    if (segErr) throw new Error(`segments update failed: ${segErr.message}`);

    // Keep the denorm's status column in lockstep. Nothing in the app reads
    // it, but reconcile tooling preserves it when repairing flag drift — a
    // stale value here can silently un-approve a verse later.
    const { error: denormErr } = await supabase
      .from("translation_current")
      .update({ status: nextSegmentStatus, updated_at: new Date().toISOString() })
      .eq("segment_id", input.segmentId);
    if (denormErr) {
      console.warn("[review.transition] translation_current status sync failed:", denormErr.message);
    }
  }

  await recordAudit({
    actorId: session.userId,
    action,
    objectType: "segment",
    objectId: input.segmentId,
    metadata: { level, status, versionId: input.versionId, note: input.note ?? null },
  });

  revalidatePath("/review-queue");
  revalidatePath("/surahs");
  revalidatePath("/dashboard");
}

export async function approveSegment(input: ReviewActionInput) {
  await transition(input, "scholarly_review", "approved", "approved", "approved_segment");
}

export async function rejectSegment(input: ReviewActionInput) {
  await transition(input, "scholarly_review", "rejected", "needs_revision", "rejected_segment");
}

export async function markNeedsRevision(input: ReviewActionInput) {
  await transition(input, "initial_review", "needs_revision", "needs_revision", "needs_revision_marked");
}

export async function finalLockSegment(input: ReviewActionInput) {
  // final_lock requires admin (also enforced at the DB by an RLS policy).
  const session = await getSession();
  if (!session.isMockMode && !session.roles.includes("admin")) {
    throw new Error("Only admins can final-lock segments.");
  }
  await transition(input, "final_lock", "approved", "final_locked", "locked_segment");
}

export async function unlockSegment(input: ReviewActionInput & { reason: string }) {
  // Admin-only unlock. Records an explicit unlock_reason in audit metadata
  // per spec §7.3.
  const session = await requireRole("admin");

  if (SUPABASE_ENABLED) {
    const supabase = createServiceRoleClient();
    const { error } = await supabase
      .from("segments")
      .update({ status: "approved" satisfies SegmentStatus })
      .eq("id", input.segmentId);
    if (error) throw new Error(`segments unlock failed: ${error.message}`);

    const { error: denormErr } = await supabase
      .from("translation_current")
      .update({ status: "approved", updated_at: new Date().toISOString() })
      .eq("segment_id", input.segmentId);
    if (denormErr) {
      console.warn("[review.unlockSegment] translation_current status sync failed:", denormErr.message);
    }
  }

  await recordAudit({
    actorId: session.userId,
    action: "unlocked_segment",
    objectType: "segment",
    objectId: input.segmentId,
    metadata: { reason: input.reason, versionId: input.versionId },
  });

  revalidatePath("/review-queue");
}
