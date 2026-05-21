"use server";

// lib/actions/import.ts
//
// Imam Import server actions. Lets the imam paste/upload his Haitian Creole
// translations for any ayah of any surah. We:
//   1. Look up (or auto-create) a default "whole-ayah" segment for that ayah.
//   2. Insert a new translation_versions row (append-only by design — the
//      DB trigger blocks UPDATE on existing rows).
//   3. Refresh the dashboard + library so the new count flows through.
//
// Service-role client is used so RLS doesn't block — the shared-password
// gate is the security boundary in this deployment.

import { revalidatePath } from "next/cache";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { recordAudit } from "@/lib/audit";

export interface ImamImportInput {
  surahNumber: number;
  ayahNumber: number;
  haitianCreoleText: string;
  translatorNotes?: string;
  markCurrent?: boolean;
}

export interface ImamImportResult {
  ok: boolean;
  message: string;
  versionNumber?: number;
}

export async function importTranslation(input: ImamImportInput): Promise<ImamImportResult> {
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
      action: "imam_import_mock",
      objectType: "ayah",
      metadata: { ...input, note: "mock-mode" },
    });
    return { ok: true, message: "Saved (mock mode — no DB write)." };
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
      message: `Ayah ${input.surahNumber}:${input.ayahNumber} doesn't exist yet. (Surah may be out of range or ayah unimported.)`,
    };
  }
  const ayah = ayahRow as { id: string; surah_id: string };

  // 2) Find or create the default "whole-ayah" segment (segment_number = 1).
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
    // Need the arabic source to populate arabic_segment_text.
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

  // 4) If this version should become current, demote the previous one first.
  if (input.markCurrent !== false) {
    await svc
      .from("translation_versions")
      .update({ is_current: false })
      .eq("segment_id", segmentId)
      .eq("is_current", true);
  }

  // 5) Insert the new version. Append-only trigger ensures history is preserved.
  const { error: insErr } = await svc.from("translation_versions").insert({
    segment_id: segmentId,
    version_number: versionNumber,
    source_type: "imported",
    haitian_creole_text: text,
    translator_notes: input.translatorNotes ?? null,
    change_reason: "Imam import",
    is_current: input.markCurrent !== false,
  });
  if (insErr) {
    return { ok: false, message: `Version insert failed: ${insErr.message}` };
  }

  // 6) Maintain translation_current denorm so the review queue picks it up.
  await svc.from("translation_current").upsert(
    {
      segment_id: segmentId,
      current_version_id: null, // we'll backfill below
      current_text: text,
      status: "in_review",
    },
    { onConflict: "segment_id" },
  );
  // (Pulling current_version_id requires a select — small race window OK here.)
  const { data: cur } = await svc
    .from("translation_versions")
    .select("id")
    .eq("segment_id", segmentId)
    .eq("version_number", versionNumber)
    .single();
  if (cur) {
    await svc
      .from("translation_current")
      .update({ current_version_id: (cur as { id: string }).id })
      .eq("segment_id", segmentId);
  }

  await recordAudit({
    actorId: null,
    action: "imam_import",
    objectType: "segment",
    objectId: segmentId,
    metadata: {
      surah: input.surahNumber,
      ayah: input.ayahNumber,
      versionNumber,
      charCount: text.length,
    },
  });

  revalidatePath("/import");
  revalidatePath("/dashboard");
  revalidatePath("/surahs");
  revalidatePath("/review-queue");

  return {
    ok: true,
    message: `Saved as version ${versionNumber} for Surah ${input.surahNumber}:${input.ayahNumber}.`,
    versionNumber,
  };
}
