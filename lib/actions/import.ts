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
import { hasRole } from "@/lib/auth/roles";
import { parseBulkImportRows, type BulkImportParseMode, type ParsedBulkImportRow } from "@/lib/import-parser";
import { generateWithOpenRouter } from "@/lib/ai/openrouter";
import { resolveAITextGenerationConfig } from "@/lib/ai/provider";
import type { TranslationSourceType } from "@/types/database";

// Comment-only volunteers (role "commenter") must never write the sacred
// translation text. Reviewers, translators, and admins pass.
const TRANSLATION_WRITE_FORBIDDEN =
  "Forbidden: editing the translation isn't available for your role.";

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

export interface BulkImportInput {
  rawText: string;
  defaultSurahNumber: number;
  mode: BulkImportParseMode | "ai_document";
  startAyahNumber?: number;
  markCurrent?: boolean;
  approve?: boolean;
}

export interface BulkImportResult {
  ok: boolean;
  message: string;
  mappedCount: number;
  savedCount: number;
  failedCount: number;
  errors: string[];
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

  // 3) Insert the new version with is_current=false FIRST. Ordering matters:
  //    the old flow demoted the previous current before inserting, so a failed
  //    insert (e.g. a version-number race) left the segment with NO current
  //    version while the reader's denorm still pointed at the old one — the
  //    exact flag-drift pattern from log.md. Inserting first means a failure
  //    here changes nothing. The version number is read-then-insert, so retry
  //    once on unique-violation.
  const markCurrent = input.markCurrent !== false;
  let versionNumber = 0;
  let versionId: string | null = null;
  let insErr: { code?: string; message: string } | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const { data: maxRow } = await svc
      .from("translation_versions")
      .select("version_number")
      .eq("segment_id", segmentId)
      .order("version_number", { ascending: false })
      .limit(1)
      .maybeSingle();
    versionNumber = ((maxRow as { version_number: number } | null)?.version_number ?? 0) + 1;

    const { data: insertedVersion, error } = await svc.from("translation_versions").insert({
      segment_id: segmentId,
      version_number: versionNumber,
      source_type: input.sourceType,
      haitian_creole_text: text,
      translator_notes: input.translatorNotes ?? null,
      change_reason: input.changeReason,
      is_current: false,
    }).select("id").single();
    insErr = error;
    if (!error && insertedVersion) {
      versionId = (insertedVersion as { id: string }).id;
      break;
    }
    if (error?.code !== "23505") break; // only retry the version-number race
  }
  if (!versionId) {
    return { ok: false, message: `Version insert failed: ${insErr?.message ?? "missing inserted version id."}` };
  }

  // 4) Promote it to current: set the is_current flag explicitly (demote old,
  //    promote new — same pattern as promoteAIDraftToReview, immune to RPC
  //    drift), then let the RPC maintain the translation_current denorm +
  //    segment status.
  const targetStatus = input.approve ? "approved" : "in_review";
  if (markCurrent) {
    await svc
      .from("translation_versions")
      .update({ is_current: false })
      .eq("segment_id", segmentId)
      .eq("is_current", true)
      .neq("id", versionId);
    const { error: flagErr } = await svc
      .from("translation_versions")
      .update({ is_current: true })
      .eq("id", versionId);
    if (flagErr) {
      return { ok: false, message: `Current flag update failed: ${flagErr.message}` };
    }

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
  if (!(await hasRole("admin", "reviewer", "translator"))) {
    return { ok: false, message: TRANSLATION_WRITE_FORBIDDEN };
  }
  return writeTranslationVersion({
    ...input,
    sourceType: "imported",
    changeReason: "Imam import",
    auditAction: "imam_import",
    revalidatePaths: ["/import", "/dashboard", "/surahs", "/review-queue"],
  });
}

function extractJsonArray(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1]?.trim();
  const candidate = fenced ?? trimmed;
  const start = candidate.indexOf("[");
  const end = candidate.lastIndexOf("]");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("AI mapper did not return a JSON array.");
  }
  return JSON.parse(candidate.slice(start, end + 1));
}

async function mapDocumentWithAI(input: BulkImportInput): Promise<ParsedBulkImportRow[]> {
  const config = await resolveAITextGenerationConfig();
  if (config.provider !== "openrouter") {
    throw new Error("AI document mapping is currently configured for OpenRouter. Set AI provider to OpenRouter first.");
  }

  const result = await generateWithOpenRouter({
    model: config.model,
    temperature: 0,
    maxTokens: 8000,
    messages: [
      {
        role: "system",
        content:
          "You map Haitian Creole Qur'an meanings translation documents into structured import rows for human review. Do not translate, rewrite, approve, or fabricate any ayah text.",
      },
      {
        role: "user",
        content: `Extract Haitian Creole ayah translations from the document below.

Return only strict JSON. Shape:
[
  {"surahNumber":2,"ayahNumber":1,"haitianCreoleText":"...","translatorNotes":"optional note"}
]

Rules:
- Use surah ${input.defaultSurahNumber} when the document omits a surah number.
- Preserve the Haitian Creole wording exactly except for trimming whitespace.
- Only include rows that have a clear ayah number or clear sequential ayah structure.
- If the document is one translation per line without explicit ayah references, map the first line to ayah ${input.startAyahNumber ?? 1} and continue sequentially.
- Do not include Arabic source text as Haitian Creole text.
- Do not mark anything approved. This import tool records the human user's choice separately.

Document:
${input.rawText}`,
      },
    ],
  });

  const parsed = extractJsonArray(result.text);
  if (!Array.isArray(parsed)) throw new Error("AI mapper returned JSON, but it was not an array.");

  return parsed
    .map((row): ParsedBulkImportRow | null => {
      if (!row || typeof row !== "object") return null;
      const value = row as Record<string, unknown>;
      const surahNumber = Number(value.surahNumber ?? input.defaultSurahNumber);
      const ayahNumber = Number(value.ayahNumber);
      const haitianCreoleText = String(value.haitianCreoleText ?? "").trim();
      const translatorNotes =
        typeof value.translatorNotes === "string" && value.translatorNotes.trim()
          ? value.translatorNotes.trim()
          : undefined;
      if (!surahNumber || !ayahNumber || !haitianCreoleText) return null;
      return { surahNumber, ayahNumber, haitianCreoleText, translatorNotes };
    })
    .filter((row): row is ParsedBulkImportRow => Boolean(row));
}

export async function bulkImportTranslations(input: BulkImportInput): Promise<BulkImportResult> {
  if (!(await hasRole("admin", "reviewer", "translator"))) {
    return { ok: false, message: TRANSLATION_WRITE_FORBIDDEN, mappedCount: 0, savedCount: 0, failedCount: 0, errors: [] };
  }
  const rawText = input.rawText.trim();
  if (!rawText) {
    return { ok: false, message: "Paste or upload translation text first.", mappedCount: 0, savedCount: 0, failedCount: 0, errors: [] };
  }

  let rows: ParsedBulkImportRow[];
  try {
    rows =
      input.mode === "ai_document"
        ? await mapDocumentWithAI(input)
        : parseBulkImportRows({
            rawText,
            defaultSurahNumber: input.defaultSurahNumber,
            mode: input.mode,
            startAyahNumber: input.startAyahNumber,
          });
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Bulk import mapping failed.",
      mappedCount: 0,
      savedCount: 0,
      failedCount: 0,
      errors: [],
    };
  }

  if (rows.length === 0) {
    return { ok: false, message: "No ayah translations could be mapped from that input.", mappedCount: 0, savedCount: 0, failedCount: 0, errors: [] };
  }
  if (rows.length > 1000) {
    return { ok: false, message: "Bulk import is limited to 1,000 ayahs at a time.", mappedCount: rows.length, savedCount: 0, failedCount: rows.length, errors: [] };
  }

  let savedCount = 0;
  const errors: string[] = [];
  for (const row of rows) {
    const result = await writeTranslationVersion({
      surahNumber: row.surahNumber,
      ayahNumber: row.ayahNumber,
      haitianCreoleText: row.haitianCreoleText,
      translatorNotes: row.translatorNotes,
      markCurrent: input.markCurrent,
      approve: input.approve,
      sourceType: "imported",
      changeReason: input.mode === "ai_document" ? "AI-assisted imam document import" : "Bulk imam import",
      auditAction: input.mode === "ai_document" ? "ai_mapped_imam_import" : "bulk_imam_import",
      revalidatePaths: [],
    });

    if (result.ok) savedCount += 1;
    else errors.push(`Surah ${row.surahNumber}:${row.ayahNumber} — ${result.message}`);
  }

  const paths = ["/import", "/dashboard", "/surahs", "/review-queue", "/version-history", "/approved"];
  for (const path of paths) revalidatePath(path);
  for (const surahNumber of new Set(rows.map((row) => row.surahNumber))) {
    revalidatePath(`/surahs/${surahNumber}`);
    revalidatePath(`/approved/${surahNumber}`);
  }

  const failedCount = rows.length - savedCount;
  return {
    ok: savedCount > 0,
    message:
      failedCount === 0
        ? `Imported ${savedCount} mapped ayah translations.`
        : `Imported ${savedCount} of ${rows.length} mapped ayah translations.`,
    mappedCount: rows.length,
    savedCount,
    failedCount,
    errors: errors.slice(0, 10),
  };
}

export async function saveTranslationDraft(input: ImamImportInput): Promise<ImamImportResult> {
  if (!(await hasRole("admin", "reviewer", "translator"))) {
    return { ok: false, message: TRANSLATION_WRITE_FORBIDDEN };
  }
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
