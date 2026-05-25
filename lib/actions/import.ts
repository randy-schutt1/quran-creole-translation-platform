"use server";

// lib/actions/import.ts
//
// Server actions for writing a new translation_versions row for a given
// (surah, ayah). Used by:
//   - Imam Import page (source_type="imported")
//   - Surah Review Workspace "Save Draft" button (source_type="human_edit")
//
// Both flows share the same write path:
//   1. Look up the ayah by (surah_number, ayah_number).
//   2. Find or auto-create the default "whole-ayah" segment (segment_number=1).
//   3. Insert a new translation_versions row (append-only — DB trigger blocks
//      UPDATE on existing version rows).
//   4. Maintain `translation_current` denorm so the review queue + reader
//      surfaces the latest text.
//   5. Audit log entry.
//
// Service-role client is used so RLS doesn't block — the shared-password
// gate is the security boundary in this deployment.

import { revalidatePath } from "next/cache";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { recordAudit } from "@/lib/audit";
import type { TranslationSourceType } from "@/types/database";

export interface ImamImportInput {
  surahNumber: number;
  ayahNumber: number;
  haitianCreoleText: string;
  translatorNotes?: string;
  markCurrent?: boolean;
  /**
   * When true, the new version is also marked approved in one step (an
   * approvals row is written and segments.status becomes "approved").
   * Used by the Surah Workspace Save button so the imam doesn't have to
   * make a second trip to /review-queue.
   */
  approve?: boolean;
}

export interface ImamImportResult {
  ok: boolean;
  message: string;
  versionNumber?: number;
  segmentId?: string;
}

interface InternalWriteInput extends ImamImportInput {
  sourceType: TranslationSourceType;
  changeReason: string;
  auditAction: string;
  revalidatePaths: string[];
}

async function writeTranslationVersion(
  input: InternalWriteInput,
): Promise<ImamImportResult> {
  // Basic validation
  if (!input.surahNumber || input.surahNumber < 1 || input.surahNumber > 114) {
    return { ok: false, message: "Surah number must be between 1 and 114." };
  }
  if (!input.ayahNumber || input.ayahNumber < 1) {
    return { ok: false, message: "Ayah number must be 1 or greater." };
  }
  const text = (input.haitianCreoleText ?? "").trim();
  if (!text) {
    return { ok: false, message: "Translation text cannot be empty." };
  }

  if (!SUPABASE_ENABLED) {
    await recordAudit({
      actorId: null,
      action: `${input.auditAction}_mock`,
      objectType: "ayah",
      metadata: { ...input, note: "mock-mode" },
    });
    return { ok: true, message: "Saved (mock mode — no DB write).", versionNumber: 1 };
  }

  let svc;
  try {
    svc = createServiceRoleClient();
  } catch (err) {
    return {
      ok: false,
      message:
        `SUPABASE_SERVICE_ROLE_KEY is missing on the server. ${err instanceof Error ? err.message : ""}`.trim(),
    };
  }

  // 1) Find the ayah.
  const { data: ayahRow, error: ayahErr } = await svc
    .from("ayahs")
    .select("id, surah_id")
    .eq("surah_number", input.surahNumber)
    .eq("ayah_number", input.ayahNumber)
    .maybeSingle();
  if (ayahErr) return { ok: false, message: `Lookup failed: ${ayahErr.message}` };
  if (!ayahRow) {
    return {
      ok: false,
      message: `Ayah ${input.surahNumber}:${input.ayahNumber} doesn't exist yet.`,
    };
  }
  const ayah = ayahRow as { id: string; surah_id: string };

  // 2) Find or create the default "whole-ayah" segment.
  const { data: existingSegment } = await svc
    .from("segments")
    .select("id")
    .eq("ayah_id", ayah.id)
    .eq("segment_number", 1)
    .maybeSingle();

  let segmentId: string;
  if (existingSegment) {
    segmentId = (existingSegment as { id: string }).id;
  } else {
    const { data: ayahDetail } = await svc
      .from("ayahs")
      .select("arabic_text")
      .eq("id", ayah.id)
      .single();
    const arabic = (ayahDetail as { arabic_text: string } | null)?.arabic_text ?? "";
    const { data: newSeg, error: segErr } = await svc
      .from("segments")
      .insert({
        surah_id: ayah.surah_id,
        ayah_id: ayah.id,
        segment_number: 1,
        arabic_segment_text: arabic,
        sort_order: 1,
        status: "in_review",
      })
      .select("id")
      .single();
    if (segErr || !newSeg) {
      return { ok: false, message: `Segment create failed: ${segErr?.message}` };
    }
    segmentId = (newSeg as { id: string }).id;
  }

  // 3) Compute next version number for the segment.
  const { data: maxRow } = await svc
    .from("translation_versions")
    .select("version_number")
    .eq("segment_id", segmentId)
    .order("version_number", { ascending: false })
    .limit(1)
    .maybeSingle();
  const versionNumber = ((maxRow as { version_number: number } | null)?.version_number ?? 0) + 1;

  // 4) If this version should become current, demote the previous current.
  const markCurrent = input.markCurrent !== false;
  if (markCurrent) {
    await svc
      .from("translation_versions")
      .update({ is_current: false })
      .eq("segment_id", segmentId)
      .eq("is_current", true);
  }

  // 5) Insert the new version.
  const { data: insertedVersion, error: insErr } = await svc.from("translation_versions").insert({
    segment_id: segmentId,
    version_number: versionNumber,
    source_type: input.sourceType,
    haitian_creole_text: text,
    translator_notes: input.translatorNotes ?? null,
    change_reason: input.changeReason,
    is_current: markCurrent,
  }).select("id").single();
  if (insErr) {
    return { ok: false, message: `Version insert failed: ${insErr.message}` };
  }
  if (!insertedVersion) {
    return { ok: false, message: "Version insert failed: missing inserted version id." };
  }
  const versionId = (insertedVersion as { id: string }).id;

  // 6) Maintain translation_current denorm atomically.
  const targetStatus = input.approve ? "approved" : "in_review";
  if (markCurrent) {
    const { error: currentErr } = await svc.rpc("set_current_translation_version", {
      p_segment_id: segmentId,
      p_version_id: versionId,
      p_status: targetStatus,
      p_updated_by: null,
    });
    if (currentErr) {
      return { ok: false, message: `Current translation update failed: ${currentErr.message}` };
    }
  }

  // If approving in one step, write an approvals row so the audit trail
  // matches the regular /review-queue Approve flow.
  if (input.approve && markCurrent) {
    const { error: approvalErr } = await svc.from("approvals").insert({
      segment_id: segmentId,
      version_id: versionId,
      approved_by: null,
      approval_level: "scholarly_review",
      approval_status: "approved",
      approval_note: "Approved via Surah Workspace Save button",
    });
    if (approvalErr) {
      console.warn("[writeTranslationVersion] approvals insert failed:", approvalErr.message);
    }
  }

  await recordAudit({
    actorId: null,
    action: input.approve ? `${input.auditAction}_and_approved` : input.auditAction,
    objectType: "segment",
    objectId: segmentId,
    metadata: {
      surah: input.surahNumber,
      ayah: input.ayahNumber,
      versionNumber,
      charCount: text.length,
      sourceType: input.sourceType,
      status: targetStatus,
    },
  });

  for (const p of input.revalidatePaths) revalidatePath(p);

  return {
    ok: true,
    message: `Saved as version ${versionNumber} for Surah ${input.surahNumber}:${input.ayahNumber}.`,
    versionNumber,
    segmentId,
  };
}

export async function importTranslation(input: ImamImportInput): Promise<ImamImportResult> {
  return writeTranslationVersion({
    ...input,
    sourceType: "imported",
    changeReason: "Imam import",
    auditAction: "imam_import",
    revalidatePaths: ["/import", "/dashboard", "/surahs", "/review-queue"],
  });
}

export async function saveTranslationDraft(input: ImamImportInput): Promise<ImamImportResult> {
  return writeTranslationVersion({
    ...input,
    sourceType: "human_edit",
    changeReason: "Reviewer draft save",
    auditAction: "saved_draft",
    revalidatePaths: [
      "/dashboard",
      "/surahs",
      `/surahs/${input.surahNumber}`,
      "/review-queue",
      "/version-history",
    ],
  });
}
