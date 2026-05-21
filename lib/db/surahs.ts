// lib/db/surahs.ts
import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import {
  surahs as mockSurahs,
  totals as mockTotals,
  alFatihah as mockAlFatihah,
  type Surah,
} from "@/lib/mock/surahs";
import type { SurahStatus } from "@/types/database";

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
  const { data, error } = await supabase
    .from("surahs")
    .select("id, surah_number, name_arabic, name_english, name_transliteration, revelation_place, ayah_count, status, completion_percentage, updated_at")
    .order("surah_number", { ascending: true });
  if (error || !data || data.length === 0) {
    if (error) console.warn("[db.getSurahs] supabase error — falling back to mock", error.message);
    return mockSurahs;
  }
  type SRow = {
    surah_number: number;
    name_arabic: string;
    name_english: string;
    name_transliteration: string;
    revelation_place: string | null;
    ayah_count: number;
    status: SurahStatus;
    completion_percentage: number | string;
    updated_at: string | null;
  };
  return (data as unknown as SRow[]).map((s, i) => ({
    id: i + 1,
    number: s.surah_number,
    arabic: s.name_arabic,
    transliteration: s.name_transliteration,
    english: s.name_english,
    ayahs: s.ayah_count,
    revelation: (s.revelation_place ?? "Meccan") as Surah["revelation"],
    status: surahStatusMap[s.status],
    progress: Number(s.completion_percentage),
    awaiting: 0,
    lastUpdated: s.updated_at?.slice(0, 10) ?? "—",
  }));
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
  const [{ data: surahData, error: surahErr }, { data: segData, error: segErr }] = await Promise.all([
    supabase.from("surahs").select("status, ayah_count"),
    supabase.from("segments").select("status"),
  ]);
  if (surahErr || !surahData || surahData.length === 0) {
    if (surahErr) console.warn("[db.getSurahTotals] supabase error — falling back to mock", surahErr.message);
    return mockTotals;
  }
  const rows = surahData as unknown as { status: SurahStatus; ayah_count: number }[];
  const counts = (s: SurahStatus) => rows.filter((r) => r.status === s).length;

  const segs = ((segErr ? [] : segData) as unknown as { status: string }[]) ?? [];
  const segCounts = (...ss: string[]) => segs.filter((r) => ss.includes(r.status)).length;

  return {
    surahs: rows.length,
    approved: counts("approved") + counts("final_locked") + counts("published"),
    inReview: counts("in_review"),
    awaitingReview: segCounts("awaiting_review", "in_review"),
    needsRevision: segCounts("needs_revision"),
    aiDrafted: segCounts("ai_drafted"),
    totalAyahs: rows.reduce((s, r) => s + r.ayah_count, 0),
    approvedAyahs: rows
      .filter((r) => ["approved", "final_locked", "published"].includes(r.status))
      .reduce((s, r) => s + r.ayah_count, 0),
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
      segments ( id, status, translation_current ( current_text ) )
    `)
    .eq("surah_number", surahNumber)
    .order("ayah_number");
  type AyahRow = {
    ayah_number: number;
    arabic_text: string;
    segments: { status: Surah["status"]; translation_current: { current_text: string } | null }[] | null;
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
      const seg = r.segments?.[0];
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
