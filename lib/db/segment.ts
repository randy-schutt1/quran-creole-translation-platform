// lib/db/segment.ts
//
// Resolve real segment/version state for a (surah, ayah). Used by the
// Surah Review Workspace to wire the Approve/Reject buttons and the
// Version History sidebar to actual rows instead of mocks.

import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";

export interface ResolvedSegmentVersion {
  segmentId: string;
  segmentStatus: string;
  currentVersionId: string | null;
  currentVersionNumber: number | null;
  currentText: string | null;
  currentSourceType: string | null;
  translatorNotes: string | null;
  updatedAt: string | null;
  /** Latest ai_generated draft for the segment, regardless of whether it's current. */
  latestAIText: string | null;
  latestAIVersionNumber: number | null;
}

export interface SegmentVersionRow {
  id: string;
  versionNumber: number;
  sourceType: string;
  haitianCreoleText: string;
  translatorNotes: string | null;
  isCurrent: boolean;
  createdAt: string;
  changeReason: string | null;
}

/** Return the default ("whole-ayah") segment + its current version, or null if none yet. */
export async function resolveSegmentForAyah(
  surahNumber: number,
  ayahNumber: number,
): Promise<ResolvedSegmentVersion | null> {
  if (!SUPABASE_ENABLED) return null;
  const svc = createServiceRoleClient();
  const { data: ayahRow } = await svc
    .from("ayahs")
    .select("id")
    .eq("surah_number", surahNumber)
    .eq("ayah_number", ayahNumber)
    .maybeSingle();
  if (!ayahRow) return null;
  const ayahId = (ayahRow as { id: string }).id;

  const { data: segRow } = await svc
    .from("segments")
    .select("id, status, updated_at")
    .eq("ayah_id", ayahId)
    .eq("segment_number", 1)
    .maybeSingle();
  if (!segRow) return null;
  const seg = segRow as { id: string; status: string; updated_at: string };

  const [{ data: curVer }, { data: aiVer }] = await Promise.all([
    svc
      .from("translation_versions")
      .select("id, version_number, haitian_creole_text, source_type, translator_notes")
      .eq("segment_id", seg.id)
      .eq("is_current", true)
      .maybeSingle(),
    svc
      .from("translation_versions")
      .select("version_number, haitian_creole_text")
      .eq("segment_id", seg.id)
      .eq("source_type", "ai_generated")
      .order("version_number", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const v = curVer as
    | {
        id: string;
        version_number: number;
        haitian_creole_text: string;
        source_type: string;
        translator_notes: string | null;
      }
    | null;
  const ai = aiVer as
    | { version_number: number; haitian_creole_text: string }
    | null;

  return {
    segmentId: seg.id,
    segmentStatus: seg.status,
    currentVersionId: v?.id ?? null,
    currentVersionNumber: v?.version_number ?? null,
    currentText: v?.haitian_creole_text ?? null,
    currentSourceType: v?.source_type ?? null,
    translatorNotes: v?.translator_notes ?? null,
    updatedAt: seg.updated_at,
    latestAIText: ai?.haitian_creole_text ?? null,
    latestAIVersionNumber: ai?.version_number ?? null,
  };
}

/** All versions for an ayah's segment, newest first. */
export async function listSegmentVersions(
  surahNumber: number,
  ayahNumber: number,
): Promise<SegmentVersionRow[]> {
  if (!SUPABASE_ENABLED) return [];
  const svc = createServiceRoleClient();
  const { data: ayahRow } = await svc
    .from("ayahs")
    .select("id")
    .eq("surah_number", surahNumber)
    .eq("ayah_number", ayahNumber)
    .maybeSingle();
  if (!ayahRow) return [];
  const { data: segRow } = await svc
    .from("segments")
    .select("id")
    .eq("ayah_id", (ayahRow as { id: string }).id)
    .eq("segment_number", 1)
    .maybeSingle();
  if (!segRow) return [];
  const { data } = await svc
    .from("translation_versions")
    .select("id, version_number, source_type, haitian_creole_text, translator_notes, is_current, created_at, change_reason")
    .eq("segment_id", (segRow as { id: string }).id)
    .order("version_number", { ascending: false });
  type R = {
    id: string;
    version_number: number;
    source_type: string;
    haitian_creole_text: string;
    translator_notes: string | null;
    is_current: boolean;
    created_at: string;
    change_reason: string | null;
  };
  return ((data ?? []) as unknown as R[]).map((r) => ({
    id: r.id,
    versionNumber: r.version_number,
    sourceType: r.source_type,
    haitianCreoleText: r.haitian_creole_text,
    translatorNotes: r.translator_notes,
    isCurrent: r.is_current,
    createdAt: r.created_at,
    changeReason: r.change_reason,
  }));
}
