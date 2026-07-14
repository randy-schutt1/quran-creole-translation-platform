"use server";

// lib/actions/ai.ts
//
// AI draft generation through the internal provider abstraction.
// OpenRouter is the default provider so different models can be tested by
// changing settings or passing a one-off model override from the UI.

import { revalidatePath } from "next/cache";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { recordAudit } from "@/lib/audit";
import { checkRateLimit } from "@/lib/rate-limit";
import { getActorLabel } from "@/lib/auth/actor";
import { hasRole } from "@/lib/auth/roles";
import { generateTranslationDraft } from "@/lib/ai/provider";
import type { AISuggestionType } from "@/types/database";

// AI drafting is translation work — comment-only volunteers are excluded so
// they can't spend the AI budget or write ai_generated versions.
const AI_FORBIDDEN = "Forbidden: AI drafting isn't available for your role.";

interface RequestDraftInput {
  surahNumber: number;
  ayahNumber: number;
  suggestionType?: AISuggestionType;
  model?: string;
  temperature?: number;
}

export interface AIDraftResult {
  ok: boolean;
  message: string;
  suggestedText?: string;
  confidence?: number;
}

export async function requestAIDraft(input: RequestDraftInput): Promise<AIDraftResult> {
  if (!(await hasRole("admin", "reviewer", "translator"))) {
    return { ok: false, message: AI_FORBIDDEN };
  }
  const { surahNumber, ayahNumber } = input;
  if (!surahNumber || !ayahNumber) {
    return { ok: false, message: "Surah and ayah numbers are required." };
  }

  // 15 AI draft requests per actor per 10 minutes.
  const actor = (await getActorLabel()) ?? "anon";
  const rl = checkRateLimit(`ai:${actor}`, 15, 600);
  if (!rl.ok) {
    return {
      ok: false,
      message: `AI rate limit exceeded. Try again in ${rl.retryAfterSec}s.`,
    };
  }

  if (!SUPABASE_ENABLED) {
    return { ok: false, message: "Database not configured." };
  }

  let svc;
  try {
    svc = createServiceRoleClient();
  } catch (err) {
    return { ok: false, message: `Server config error: ${err instanceof Error ? err.message : ""}`.trim() };
  }

  // 1) Fetch the Arabic source for the ayah.
  const { data: ayahRow, error: ayahErr } = await svc
    .from("ayahs")
    .select("id, surah_id, arabic_text")
    .eq("surah_number", surahNumber)
    .eq("ayah_number", ayahNumber)
    .maybeSingle();
  if (ayahErr) return { ok: false, message: `Ayah lookup failed: ${ayahErr.message}` };
  if (!ayahRow) {
    return { ok: false, message: `Ayah ${surahNumber}:${ayahNumber} not found.` };
  }
  const ayah = ayahRow as { id: string; surah_id: string; arabic_text: string };

  // 2) Call the configured AI provider. OpenRouter is the default because it
  //    makes model comparison a settings change instead of a code change.
  let generated: Awaited<ReturnType<typeof generateTranslationDraft>>;
  try {
    generated = await generateTranslationDraft({
      arabic: ayah.arabic_text,
      modelOverride: input.model,
      temperatureOverride: input.temperature,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, message: `AI provider error: ${msg}` };
  }

  const suggestedText = generated.text.trim();
  if (!suggestedText) {
    return { ok: false, message: "AI returned an empty response." };
  }

  // 3) Find or create the default segment for this ayah.
  let segmentId: string;
  const { data: existing } = await svc
    .from("segments")
    .select("id")
    .eq("ayah_id", ayah.id)
    .eq("segment_number", 1)
    .maybeSingle();
  if (existing) {
    segmentId = (existing as { id: string }).id;
  } else {
    const { data: newSeg, error: segErr } = await svc
      .from("segments")
      .insert({
        surah_id: ayah.surah_id,
        ayah_id: ayah.id,
        segment_number: 1,
        arabic_segment_text: ayah.arabic_text,
        sort_order: 1,
        status: "ai_drafted",
      })
      .select("id")
      .single();
    if (segErr || !newSeg) {
      return { ok: false, message: `Segment create failed: ${segErr?.message}` };
    }
    segmentId = (newSeg as { id: string }).id;
  }

  // 4) Record the ai_suggestions row.
  const { data: sug } = await svc
    .from("ai_suggestions")
    .insert({
      segment_id: segmentId,
      suggestion_type: input.suggestionType ?? "translation_draft",
      provider: generated.provider,
      model: generated.model,
      prompt_version: generated.promptVersion,
      input_payload: generated.inputPayload,
      output_payload: generated.outputPayload,
      suggested_text: suggestedText,
      confidence: generated.confidence,
      status: "drafted",
    })
    .select("id")
    .single();
  const suggestionId = sug ? (sug as { id: string }).id : null;

  // 5) Create a translation_versions row tagged as ai_generated. The
  //    version number is computed read-then-insert, so two concurrent
  //    generates can collide on unique(segment_id, version_number) —
  //    recompute and retry once, and NEVER report success if the insert
  //    failed (the draft the UI announces must actually exist).
  let versionNumber = 0;
  let insertError: { code?: string; message: string } | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const { data: maxRow } = await svc
      .from("translation_versions")
      .select("version_number")
      .eq("segment_id", segmentId)
      .order("version_number", { ascending: false })
      .limit(1)
      .maybeSingle();
    versionNumber = ((maxRow as { version_number: number } | null)?.version_number ?? 0) + 1;

    const { error } = await svc.from("translation_versions").insert({
      segment_id: segmentId,
      version_number: versionNumber,
      source_type: "ai_generated",
      haitian_creole_text: suggestedText,
      change_reason: `AI draft via ${generated.provider}:${generated.model}`,
      ai_confidence: generated.confidence,
      is_current: false,
    });
    insertError = error;
    if (!error) break;
    if (error.code !== "23505") break; // only retry the version-number race
  }
  if (insertError) {
    return { ok: false, message: `Draft was generated but could not be saved: ${insertError.message}` };
  }

  await recordAudit({
    actorId: null,
    action: "generated_ai_draft",
    objectType: "segment",
    objectId: segmentId,
    metadata: {
      surah: surahNumber,
      ayah: ayahNumber,
      suggestionId,
      versionNumber,
      provider: generated.provider,
      model: generated.model,
      promptVersion: generated.promptVersion,
      length: suggestedText.length,
    },
  });

  revalidatePath("/ai-drafts");
  revalidatePath("/dashboard");

  return {
    ok: true,
    message: `Draft generated (v${versionNumber}) with ${generated.model}.`,
    suggestedText,
    confidence: generated.confidence,
  };
}

export interface PromoteResult {
  ok: boolean;
  message: string;
  versionNumber?: number;
  approved?: boolean;
}

/**
 * Promote the latest ai_generated translation_versions row for the given
 * (surah, ayah) into the segment's CURRENT translation.
 *
 * Default behaviour: status = in_review. The qualified reviewer (the imam)
 * then formally approves via the review queue.
 *
 * If `approve` is true, the segment is moved straight to `approved` and an
 * approvals row is written attributed to the actor cookie. This is the
 * "Accept" button on the simplified Surah Workspace — for the project
 * admin (and the imam, who IS the qualified reviewer), accepting the AI
 * draft IS the approval. No bureaucratic double-step.
 */
export async function promoteAIDraftToReview(input: {
  surahNumber: number;
  ayahNumber: number;
  approve?: boolean;
}): Promise<PromoteResult> {
  if (!(await hasRole("admin", "reviewer", "translator"))) {
    return { ok: false, message: AI_FORBIDDEN };
  }
  if (!input.surahNumber || !input.ayahNumber) {
    return { ok: false, message: "Surah and ayah numbers are required." };
  }
  if (!SUPABASE_ENABLED) {
    await recordAudit({
      actorId: null,
      action: "promote_ai_draft_mock",
      objectType: "ayah",
      metadata: { ...input, note: "mock-mode" },
    });
    return { ok: true, message: "Promoted (mock mode)." };
  }

  let svc;
  try {
    svc = createServiceRoleClient();
  } catch (err) {
    return { ok: false, message: `Server config error: ${err instanceof Error ? err.message : ""}`.trim() };
  }

  // Find segment
  const { data: ayahRow } = await svc
    .from("ayahs")
    .select("id")
    .eq("surah_number", input.surahNumber)
    .eq("ayah_number", input.ayahNumber)
    .maybeSingle();
  if (!ayahRow) return { ok: false, message: `Ayah ${input.surahNumber}:${input.ayahNumber} not found.` };

  const { data: segRow } = await svc
    .from("segments")
    .select("id")
    .eq("ayah_id", (ayahRow as { id: string }).id)
    .eq("segment_number", 1)
    .maybeSingle();
  if (!segRow) return { ok: false, message: "No segment exists for this ayah yet — generate a draft first." };
  const segmentId = (segRow as { id: string }).id;

  // Latest ai_generated version
  const { data: ver } = await svc
    .from("translation_versions")
    .select("id, version_number, haitian_creole_text")
    .eq("segment_id", segmentId)
    .eq("source_type", "ai_generated")
    .order("version_number", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!ver) return { ok: false, message: "No AI draft found for this ayah yet." };
  const v = ver as { id: string; version_number: number; haitian_creole_text: string };

  // GUARD: never demote deliberate human work. If the segment's current
  // version (flag first, else the denorm pointer) is a human_edit / import /
  // restore, promoting the AI draft over it would silently replace the
  // imam's text with the original AI verse — the exact "my change reverted
  // after Accept & Approve" bug. Refuse and change nothing.
  const [{ data: flaggedCur }, { data: denormCur }] = await Promise.all([
    svc
      .from("translation_versions")
      .select("id, version_number, source_type")
      .eq("segment_id", segmentId)
      .eq("is_current", true)
      .maybeSingle(),
    svc
      .from("translation_current")
      .select("current_version_id")
      .eq("segment_id", segmentId)
      .maybeSingle(),
  ]);
  type CurRow = { id: string; version_number: number; source_type: string };
  let cur = flaggedCur as CurRow | null;
  const denormId = (denormCur as { current_version_id: string } | null)?.current_version_id ?? null;
  if (!cur && denormId) {
    const { data: denormVer } = await svc
      .from("translation_versions")
      .select("id, version_number, source_type")
      .eq("id", denormId)
      .maybeSingle();
    cur = denormVer as CurRow | null;
  }
  if (cur && cur.source_type !== "ai_generated") {
    await recordAudit({
      actorId: null,
      action: "promote_ai_draft_blocked",
      objectType: "segment",
      objectId: segmentId,
      metadata: {
        surah: input.surahNumber,
        ayah: input.ayahNumber,
        reason: "current_version_is_human_work",
        currentVersionId: cur.id,
        currentSourceType: cur.source_type,
        blockedAIVersionId: v.id,
      },
    });
    return {
      ok: false,
      message: `This ayah's current translation is a ${cur.source_type.replace("_", " ")} (v${cur.version_number}) — not replacing it with the AI draft. Nothing was changed. Use Edit if you want a different text.`,
    };
  }

  const targetStatus = input.approve ? "approved" : "in_review";

  // Set the is_current flag explicitly (demote the old current, promote this
  // version) rather than relying on the RPC to do it. The saveTranslationDraft
  // path already sets is_current on its INSERT; doing the same here keeps all
  // write paths consistent and immune to any drift between the flag and the
  // translation_current denorm — accepting an AI draft used to leave is_current
  // unset, which made already-approved ayat look "reverted" in the workbench.
  await svc
    .from("translation_versions")
    .update({ is_current: false })
    .eq("segment_id", segmentId)
    .eq("is_current", true)
    .neq("id", v.id);
  const { error: flagErr } = await svc
    .from("translation_versions")
    .update({ is_current: true })
    .eq("id", v.id);
  if (flagErr) return { ok: false, message: `Current flag update failed: ${flagErr.message}` };

  // The RPC maintains the translation_current denorm + segment status atomically.
  const { error: currentErr } = await svc.rpc("set_current_translation_version", {
    p_segment_id: segmentId,
    p_version_id: v.id,
    p_status: targetStatus,
    p_updated_by: null,
  });
  if (currentErr) return { ok: false, message: `Current translation update failed: ${currentErr.message}` };

  // Mark all drafted suggestions for this segment as sent_to_review.
  await svc
    .from("ai_suggestions")
    .update({ status: "sent_to_review" })
    .eq("segment_id", segmentId)
    .eq("status", "drafted");

  // If the caller is approving in one step, write an approvals row too so
  // the formal audit trail captures "who approved what" — same shape the
  // /review-queue Approve button uses, just initiated from the workspace.
  if (input.approve) {
    const { error: approvalErr } = await svc.from("approvals").insert({
      segment_id: segmentId,
      version_id: v.id,
      approved_by: null,
      approval_level: "scholarly_review",
      approval_status: "approved",
      approval_note: "Approved via Surah Workspace Accept button",
    });
    if (approvalErr) {
      // Soft-fail: the segment is already approved, so we don't roll back —
      // but surface the approvals-row issue so it doesn't go unnoticed.
      console.warn("[promoteAIDraftToReview] approvals insert failed:", approvalErr.message);
    }
  }

  await recordAudit({
    actorId: null,
    action: input.approve ? "accepted_and_approved" : "promoted_ai_draft_to_review",
    objectType: "segment",
    objectId: segmentId,
    metadata: {
      surah: input.surahNumber,
      ayah: input.ayahNumber,
      versionId: v.id,
      versionNumber: v.version_number,
      status: targetStatus,
    },
  });

  revalidatePath("/ai-drafts");
  revalidatePath("/review-queue");
  revalidatePath("/dashboard");
  revalidatePath("/surahs");
  revalidatePath(`/surahs/${input.surahNumber}`);

  return {
    ok: true,
    message: input.approve
      ? `Approved (v${v.version_number} now current).`
      : `Sent to review (v${v.version_number} now current).`,
    versionNumber: v.version_number,
    approved: !!input.approve,
  };
}
