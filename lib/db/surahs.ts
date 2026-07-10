// lib/db/surahs.ts
import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { fetchAllRows } from "@/lib/db/fetch-all";
import {
  surahs as mockSurahs,
  totals as mockTotals,
  alFatihah as mockAlFatihah,
  type Surah,
} from "@/lib/mock/surahs";
import { calculateOverallAyahProgress, calculateSurahProgress } from "@/lib/progress";
import type { SegmentStatus, SurahStatus } from "@/types/database";

export type { Surah };

// Mapping from DB SurahStatus → UI Status union. The UI's Status type is the
// superset of segment statuses; surahs only use a subset.
const surahStatusMap: Record<SurahStatus, Surah["status"]> = {
  not_started: "not_started",
  ai_drafted: "ai_drafted",
  in_review: "in_review",
  needs_revision: "needs_revision",
  approved: "approved",
  final_locked: "final_locked",
  published: "published",
};

export async function getSurahs(): Promise<Surah[]> {
  if (!SUPABASE_ENABLED) return mockSurahs;
  const supabase = createServiceRoleClient();
  const [{ data, error }, { rows: segmentData, error: segmentError }] = await Promise.all([
    supabase
    .from("surahs")
      .select("id, surah_number, name_arabic, name_english, name_transliteration, revelation_place, ayah_count, status, updated_at")
      .order("surah_number", { ascending: true }),
    // Full-corpus segment scan — page past the 1000-row cap (see fetch-all.ts).
    fetchAllRows((from, to) =>
      supabase
        .from("segments")
        .select("surah_id, ayah_id, status")
        .order("id")
        .range(from, to),
    ),
  ]);
  if (error || !data || data.length === 0) {
    if (error) console.warn("[db.getSurahs] supabase error — falling back to mock", error.message);
    return mockSurahs;
  }
  if (segmentError) {
    console.warn("[db.getSurahs] segment progress error — using zero progress", segmentError.message);
  }
  type SRow = {
    id: string;
    surah_number: number;
    name_arabic: string;
    name_english: string;
    name_transliteration: string;
    revelation_place: string | null;
    ayah_count: number;
    status: SurahStatus;
    updated_at: string | null;
  };
  type SegmentRow = {
    surah_id: string;
    ayah_id: string;
    status: SegmentStatus;
  };
  const segmentsBySurah = new Map<string, SegmentRow[]>();
  for (const segment of (segmentError ? [] : segmentData) as unknown as SegmentRow[]) {
    const rows = segmentsBySurah.get(segment.surah_id) ?? [];
    rows.push(segment);
    segmentsBySurah.set(segment.surah_id, rows);
  }

  return (data as unknown as SRow[]).map((s) => {
    const progress = calculateSurahProgress({
      ayahCount: s.ayah_count,
      segmentStatuses: (segmentsBySurah.get(s.id) ?? []).map((segment) => ({
        ayahId: segment.ayah_id,
        status: segment.status,
      })),
      storedStatus: s.status,
    });

    return {
      id: s.surah_number,
      number: s.surah_number,
      arabic: s.name_arabic,
      transliteration: s.name_transliteration,
      english: s.name_english,
      ayahs: s.ayah_count,
      revelation: (s.revelation_place ?? "Meccan") as Surah["revelation"],
      status: surahStatusMap[progress.status],
      progress: progress.progress,
      awaiting: progress.awaitingCount,
      lastUpdated: s.updated_at?.slice(0, 10) ?? "—",
    };
  });
}

export async function getSurah(id: string | number): Promise<Surah | undefined> {
  const all = await getSurahs();
  return all.find((s) => String(s.id) === String(id)) ?? all[0];
}

export interface SurahDetail {
  surahNumber: number;
  arabic: string;
  english: string;
  transliteration: string;
  revelationPlace: string | null;
  ayahCount: number;
  status: SurahStatus;
  juzStart: number | null;
  juzEnd: number | null;
  updatedAt: string | null;
}

export async function getSurahDetail(surahNumber: number): Promise<SurahDetail | null> {
  if (!SUPABASE_ENABLED) return null;
  const supabase = createServiceRoleClient();
  const { data } = await supabase
    .from("surahs")
    .select("surah_number, name_arabic, name_english, name_transliteration, revelation_place, ayah_count, status, juz_start, juz_end, updated_at")
    .eq("surah_number", surahNumber)
    .maybeSingle();
  if (!data) return null;
  const d = data as unknown as {
    surah_number: number;
    name_arabic: string;
    name_english: string;
    name_transliteration: string;
    revelation_place: string | null;
    ayah_count: number;
    status: SurahStatus;
    juz_start: number | null;
    juz_end: number | null;
    updated_at: string | null;
  };
  return {
    surahNumber: d.surah_number,
    arabic: d.name_arabic,
    english: d.name_english,
    transliteration: d.name_transliteration,
    revelationPlace: d.revelation_place,
    ayahCount: d.ayah_count,
    status: d.status,
    juzStart: d.juz_start,
    juzEnd: d.juz_end,
    updatedAt: d.updated_at,
  };
}

export interface SurahTotals {
  surahs: number;
  approved: number;
  inReview: number;
  awaitingReview: number;
  needsRevision: number;
  aiDrafted: number;
  totalAyahs: number;
  approvedAyahs: number;
}

export async function getSurahTotals(): Promise<SurahTotals> {
  if (!SUPABASE_ENABLED) return mockTotals;
  const supabase = createServiceRoleClient();
  // Count surahs by status, plus segment-level counts so the dashboard KPIs
  // reflect actual translation progress (not just surah-level status).
  const [{ data: surahData, error: surahErr }, { rows: segData, error: segErr }] = await Promise.all([
    supabase.from("surahs").select("id, status, ayah_count"),
    // Full-corpus segment scan — page past the 1000-row cap (see fetch-all.ts).
    fetchAllRows((from, to) =>
      supabase
        .from("segments")
        .select("surah_id, ayah_id, status")
        .order("id")
        .range(from, to),
    ),
  ]);
  if (surahErr || !surahData || surahData.length === 0) {
    if (surahErr) console.warn("[db.getSurahTotals] supabase error — falling back to mock", surahErr.message);
    return mockTotals;
  }
  const rows = surahData as unknown as { id: string; status: SurahStatus; ayah_count: number }[];

  const segs = ((segErr ? [] : segData) as unknown as {
    surah_id: string;
    ayah_id: string;
    status: SegmentStatus;
  }[]) ?? [];
  const segCounts = (...ss: string[]) => segs.filter((r) => ss.includes(r.status)).length;
  const segmentsBySurah = new Map<string, typeof segs>();
  for (const segment of segs) {
    const list = segmentsBySurah.get(segment.surah_id) ?? [];
    list.push(segment);
    segmentsBySurah.set(segment.surah_id, list);
  }
  const surahProgress = rows.map((surah) =>
    calculateSurahProgress({
      ayahCount: surah.ayah_count,
      segmentStatuses: (segmentsBySurah.get(surah.id) ?? []).map((segment) => ({
        ayahId: segment.ayah_id,
        status: segment.status,
      })),
      storedStatus: surah.status,
    }),
  );
  const overall = calculateOverallAyahProgress({
    totalAyahs: rows.reduce((sum, row) => sum + row.ayah_count, 0),
    completedAyahs: surahProgress.reduce((sum, progress) => sum + progress.completedAyahs, 0),
  });

  return {
    surahs: rows.length,
    approved: surahProgress.filter((p) => ["approved", "final_locked", "published"].includes(p.status)).length,
    inReview: surahProgress.filter((p) => p.status === "in_review").length,
    awaitingReview: segCounts("awaiting_review", "in_review"),
    needsRevision: segCounts("needs_revision"),
    aiDrafted: segCounts("ai_drafted"),
    totalAyahs: overall.totalAyahs,
    approvedAyahs: overall.completedAyahs,
  };
}

export type AlFatihahPayload = typeof mockAlFatihah;

/**
 * Load any surah's ayahs with current translation (if any). Returns the same
 * shape as `getAlFatihah()` so pages can swap in directly.
 */
export async function getSurahAyahs(surahNumber: number): Promise<AlFatihahPayload> {
  if (!SUPABASE_ENABLED) return mockAlFatihah;
  const supabase = createServiceRoleClient();
  // Surah metadata
  const { data: surahData } = await supabase
    .from("surahs")
    .select("surah_number, name_arabic, name_transliteration, name_english, ayah_count, revelation_place, status")
    .eq("surah_number", surahNumber)
    .maybeSingle();
  type SurahRow = {
    surah_number: number;
    name_arabic: string;
    name_transliteration: string;
    name_english: string;
    ayah_count: number;
    revelation_place: string | null;
    status: SurahStatus;
  };
  const sd = surahData as unknown as SurahRow | null;

  // Ayahs + current translation (LEFT JOIN through segments).
  const { data: ayahData } = await supabase
    .from("ayahs")
    .select(`
      ayah_number, arabic_text,
      segments ( id, segment_number, status, translation_current ( current_text ) )
    `)
    .eq("surah_number", surahNumber)
    .order("ayah_number");
  type AyahRow = {
    ayah_number: number;
    arabic_text: string;
    segments: { segment_number: number; status: Surah["status"]; translation_current: { current_text: string } | null }[] | null;
  };
  const rows = (ayahData ?? []) as unknown as AyahRow[];

  return {
    surah: {
      ...mockAlFatihah.surah,
      id: surahNumber,
      number: surahNumber,
      arabic: sd?.name_arabic ?? mockAlFatihah.surah.arabic,
      transliteration: sd?.name_transliteration ?? mockAlFatihah.surah.transliteration,
      english: sd?.name_english ?? mockAlFatihah.surah.english,
      ayahs: sd?.ayah_count ?? rows.length,
      revelation: (sd?.revelation_place ?? "Meccan") as Surah["revelation"],
      status: surahStatusMap[sd?.status ?? "not_started"],
    },
    ayahs: rows.map((r) => {
      // Pick the whole-ayah default segment explicitly, not element 0 —
      // the embed's order is unspecified.
      const segs = r.segments ?? [];
      const seg =
        segs.find((s) => s.segment_number === 1) ??
        [...segs].sort((a, b) => a.segment_number - b.segment_number)[0];
      return {
        id: r.ayah_number,
        arabic: r.arabic_text,
        creole: seg?.translation_current?.current_text ?? "",
        status: (seg?.status ?? "not_started") as Surah["status"],
      };
    }),
  };
}

/** Kept for backwards compatibility. Use getSurahAyahs(1) instead. */
export async function getAlFatihah(): Promise<AlFatihahPayload> {
  return getSurahAyahs(1);
}
