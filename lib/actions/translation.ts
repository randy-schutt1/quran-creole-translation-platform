"use server";

// lib/actions/translation.ts
//
// Server actions for translation_versions writes — append-only by design.
// Every meaningful edit creates a new version row; this is also enforced
// at the DB by trg_translation_versions_append_only.

import { revalidatePath } from "next/cache";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/roles";
import { recordAudit } from "@/lib/audit";
import type { TranslationSourceType } from "@/types/database";

interface CreateVersionInput {
  segmentId: string;
  haitianCreoleText: string;
  sourceType: TranslationSourceType;
  translatorNotes?: string;
  changeReason?: string;
  aiConfidence?: number;
  setCurrent?: boolean;
}

export async function createTranslationVersion(input: CreateVersionInput) {
  const session = await requireRole("admin", "reviewer", "translator");

  let newVersionId: string | null = null;
  let versionNumber = 1;

  if (SUPABASE_ENABLED) {
    const supabase = createServiceRoleClient();

    // Compute next version number for this segment (caller could pass it, but
    // doing it server-side avoids races for the common case).
    const { data: maxRow } = await supabase
      .from("translation_versions")
      .select("version_number")
      .eq("segment_id", input.segmentId)
      .order("version_number", { ascending: false })
      .limit(1)
      .maybeSingle();
    versionNumber = ((maxRow as { version_number: number } | null)?.version_number ?? 0) + 1;

    // Insert with is_current=false — inserting with the flag set would
    // violate the one-current-per-segment partial unique index whenever the
    // segment already has a current version (i.e. every restore). Promotion
    // happens below: explicit demote/promote (immune to RPC drift), then the
    // RPC for the translation_current denorm + segment status.
    const { data, error } = await supabase
      .from("translation_versions")
      .insert({
        segment_id: input.segmentId,
        version_number: versionNumber,
        source_type: input.sourceType,
        created_by: session.userId,
        haitian_creole_text: input.haitianCreoleText,
        translator_notes: input.translatorNotes ?? null,
        change_reason: input.changeReason ?? null,
        ai_confidence: input.aiConfidence ?? null,
        is_current: false,
      })
      .select("id")
      .single();
    if (error || !data) throw new Error(`translation_versions insert failed: ${error?.message}`);
    newVersionId = (data as { id: string }).id;

    if (input.setCurrent) {
      await supabase
        .from("translation_versions")
        .update({ is_current: false })
        .eq("segment_id", input.segmentId)
        .eq("is_current", true)
        .neq("id", newVersionId);
      const { error: flagErr } = await supabase
        .from("translation_versions")
        .update({ is_current: true })
        .eq("id", newVersionId);
      if (flagErr) throw new Error(`current flag update failed: ${flagErr.message}`);

      const { error: currentErr } = await supabase.rpc("set_current_translation_version", {
        p_segment_id: input.segmentId,
        p_version_id: newVersionId,
        p_status: "in_review",
        p_updated_by: session.userId,
      });
      if (currentErr) throw new Error(`current version update failed: ${currentErr.message}`);
    }
  }

  await recordAudit({
    actorId: session.userId,
    action: "created_translation_version",
    objectType: "segment",
    objectId: input.segmentId,
    metadata: {
      versionId: newVersionId,
      versionNumber,
      sourceType: input.sourceType,
      setCurrent: input.setCurrent === true,
    },
  });

  revalidatePath("/version-history");
  revalidatePath("/review-queue");
  revalidatePath(`/surahs`);
}

interface RestoreVersionInput {
  segmentId: string;
  versionIdToRestore: string;
}

/**
 * "Restore" creates a NEW version copying the text of an older one. The
 * original row remains untouched (append-only). Useful for the diff view's
 * "Restore" action.
 */
export async function restoreTranslationVersion(input: RestoreVersionInput) {
  const session = await requireRole("admin", "reviewer", "translator");

  if (SUPABASE_ENABLED) {
    const supabase = createServiceRoleClient();
    const { data: src, error: readErr } = await supabase
      .from("translation_versions")
      .select("haitian_creole_text, translator_notes")
      .eq("id", input.versionIdToRestore)
      .single();
    if (readErr || !src) throw new Error(`source version not found: ${readErr?.message}`);

    const source = src as { haitian_creole_text: string; translator_notes: string | null };
    await createTranslationVersion({
      segmentId: input.segmentId,
      haitianCreoleText: source.haitian_creole_text,
      sourceType: "restored",
      translatorNotes: source.translator_notes ?? undefined,
      changeReason: `Restored from version ${input.versionIdToRestore}`,
      setCurrent: true,
    });
  } else {
    await recordAudit({
      actorId: session.userId,
      action: "restored_translation_version",
      objectType: "segment",
      objectId: input.segmentId,
      metadata: { versionIdToRestore: input.versionIdToRestore, note: "mock-mode" },
    });
  }

  revalidatePath("/version-history");
}
