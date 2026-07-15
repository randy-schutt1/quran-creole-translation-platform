// lib/db/annotations.ts
//
// Read layer for reader annotations (per-ayah comments + colored highlights
// left on /read). Written by any gate role including comment-only volunteers.
// See supabase/migrations/0009_ayah_annotations.sql.

import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";

export type AnnotationColor = "yellow" | "pink" | "blue" | "green" | "red";
export type AnnotationTarget = "creole" | "arabic";
export type AnnotationStatus = "open" | "resolved";

export interface AyahAnnotation {
  id: string;
  surahNumber: number;
  ayahNumber: number;
  target: AnnotationTarget;
  startOffset: number | null;
  endOffset: number | null;
  selectedText: string | null;
  color: AnnotationColor | null;
  comment: string | null;
  authorLabel: string | null;
  status: AnnotationStatus;
  createdAt: string;
}

interface AnnotationRow {
  id: string;
  surah_number: number;
  ayah_number: number;
  target: AnnotationTarget;
  start_offset: number | null;
  end_offset: number | null;
  selected_text: string | null;
  color: AnnotationColor | null;
  comment: string | null;
  author_label: string | null;
  status: AnnotationStatus;
  created_at: string;
}

function mapRow(r: AnnotationRow): AyahAnnotation {
  return {
    id: r.id,
    surahNumber: r.surah_number,
    ayahNumber: r.ayah_number,
    target: r.target,
    startOffset: r.start_offset,
    endOffset: r.end_offset,
    selectedText: r.selected_text,
    color: r.color,
    comment: r.comment,
    authorLabel: r.author_label,
    status: r.status,
    createdAt: r.created_at,
  };
}

/** Key for grouping annotations by ayah: `"<surah>:<ayah>"`. */
export function ayahKey(surahNumber: number, ayahNumber: number): string {
  return `${surahNumber}:${ayahNumber}`;
}

/**
 * Annotations for one or more surahs, grouped by `"<surah>:<ayah>"`. Returns an
 * empty map in mock mode or if the table doesn't exist yet (migration 0009 not
 * run). One query regardless of how many surahs are requested.
 */
export async function getAnnotationsForSurahs(
  surahNumbers: number[],
): Promise<Map<string, AyahAnnotation[]>> {
  const byAyah = new Map<string, AyahAnnotation[]>();
  if (!SUPABASE_ENABLED || surahNumbers.length === 0) return byAyah;

  let svc;
  try {
    svc = createServiceRoleClient();
  } catch {
    return byAyah;
  }

  const { data, error } = await svc
    .from("ayah_annotations")
    .select(
      "id, surah_number, ayah_number, target, start_offset, end_offset, selected_text, color, comment, author_label, status, created_at",
    )
    .in("surah_number", surahNumbers)
    .order("created_at", { ascending: true });

  // Missing table (migration not yet applied) or any other error → no
  // annotations. The reader must still render.
  if (error || !data) return byAyah;

  for (const row of data as unknown as AnnotationRow[]) {
    const a = mapRow(row);
    const key = ayahKey(a.surahNumber, a.ayahNumber);
    const list = byAyah.get(key);
    if (list) list.push(a);
    else byAyah.set(key, [a]);
  }
  return byAyah;
}

/**
 * All annotations for a single surah, grouped by `"<surah>:<ayah>"`.
 */
export async function getAnnotationsForSurah(
  surahNumber: number,
): Promise<Map<string, AyahAnnotation[]>> {
  return getAnnotationsForSurahs([surahNumber]);
}

/** Flat list of all annotations across the corpus (for a review/feedback list). */
export async function getAllAnnotations(
  status?: AnnotationStatus,
): Promise<AyahAnnotation[]> {
  if (!SUPABASE_ENABLED) return [];
  let svc;
  try {
    svc = createServiceRoleClient();
  } catch {
    return [];
  }
  let q = svc
    .from("ayah_annotations")
    .select(
      "id, surah_number, ayah_number, target, start_offset, end_offset, selected_text, color, comment, author_label, status, created_at",
    )
    .order("created_at", { ascending: false });
  if (status) q = q.eq("status", status);
  const { data, error } = await q;
  if (error || !data) return [];
  return (data as unknown as AnnotationRow[]).map(mapRow);
}
