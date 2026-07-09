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

  // The workbench must resolve the SAME "current" version the reader shows, even
  // when the two sources of truth have drifted apart. Two things can point at the
  // current version and they can disagree:
  //   - translation_versions.is_current  (the flag; historically read here)
  //   - translation_current.current_version_id  (the denorm the reader/book read)
  // A stray script or a partial write can leave the flag pointing at a stale AI
  // draft while the denorm holds the imam's human_edit, or wipe the flag entirely
  // while the denorm still holds the approved text. Reading only the flag then
  // makes an approved ayah look "reverted" in the workbench. Reconcile both.
  const [{ data: curVer }, { data: curRow }, { data: aiVer }] = await Promise.all([
    svc
      .from("translation_versions")
      .select("id, version_number, haitian_creole_text, source_type, translator_notes")
      .eq("segment_id", seg.id)
      .eq("is_current", true)
      .maybeSingle(),
    svc
      .from("translation_current")
      .select("current_version_id")
      .eq("segment_id", seg.id)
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
  type VerRow = {
    id: string;
    version_number: number;
    haitian_creole_text: string;
    source_type: string;
    translator_notes: string | null;
  };
  const flagged = curVer as VerRow | null;
  const denormVersionId = (curRow as { current_version_id: string } | null)?.current_version_id ?? null;

  // Resolution order (see comment above):
  //   1. The imam's human_edit that is flagged current always wins — it is the
  //      most deliberate signal and the denorm may simply not have caught up.
  //   2. Otherwise trust the denorm pointer (what the reader shows), fetching its
  //      row when it isn't the flagged one. This recovers approved ayat whose
  //      is_current flag was wiped.
  //   3. Otherwise fall back to whatever is flagged (or nothing).
  let v: VerRow | null = null;
  if (flagged && flagged.source_type === "human_edit") {
    v = flagged;
  } else if (denormVersionId) {
    if (flagged && flagged.id === denormVersionId) {
      v = flagged;
    } else {
      const { data: denormVer } = await svc
        .from("translation_versions")
        .select("id, version_number, haitian_creole_text, source_type, translator_notes")
        .eq("id", denormVersionId)
        .maybeSingle();
      v = (denormVer as VerRow | null) ?? flagged;
    }
  } else {
    v = flagged;
  }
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
