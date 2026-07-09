// lib/db/reader.ts
//
// Data access for the public-style Qur'an Reader (read by surah, by juz, or
// straight through from the beginning). Unlike the review workspace, the reader
// surfaces the *current* translation text for every ayah regardless of review
// status, alongside a small status badge — so drafts awaiting the imam are
// readable now, clearly marked.

import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { fetchAllRows } from "@/lib/db/fetch-all";
import { getRefMap } from "@/lib/reference";
import type { SurahStatus, SegmentStatus } from "@/types/database";

export type ReaderStatus = SegmentStatus | "not_started";

export interface ReaderAyah {
  surahNumber: number;
  ayahNumber: number;
  arabic: string;
  creole: string;
  french: string;
  english: string;
  status: ReaderStatus;
}

export interface ReaderSurahGroup {
  surahNumber: number;
  nameArabic: string;
  nameTransliteration: string;
  nameEnglish: string;
  revelationPlace: string | null;
  ayahCount: number;
  ayahs: ReaderAyah[];
}

export interface ReaderSurahIndexEntry {
  surahNumber: number;
  nameArabic: string;
  nameTransliteration: string;
  nameEnglish: string;
  revelationPlace: string | null;
  ayahCount: number;
  juzStart: number | null;
  juzEnd: number | null;
  translatedCount: number;
  approvedCount: number;
}

type AyahJoinRow = {
  surah_number: number;
  ayah_number: number;
  arabic_text: string;
  segments:
    | { segment_number: number; status: SegmentStatus; translation_current: { current_text: string } | { current_text: string }[] | null }[]
    | null;
};

function readSegment(row: AyahJoinRow): { creole: string; status: ReaderStatus } {
  // The embed returns ALL segments of the ayah in unspecified order. The
  // whole-ayah default is segment_number 1 — pick it explicitly (fall back
  // to the lowest) rather than trusting element 0.
  const segs = row.segments ?? [];
  const seg =
    segs.find((s) => s.segment_number === 1) ??
    [...segs].sort((a, b) => a.segment_number - b.segment_number)[0];
  if (!seg) return { creole: "", status: "not_started" };
  const tc = Array.isArray(seg.translation_current) ? seg.translation_current[0] : seg.translation_current;
  return { creole: tc?.current_text ?? "", status: (seg.status ?? "not_started") as ReaderStatus };
}

/**
 * Surah list for the reader landing page, annotated with how many ayahs have a
 * translation and how many are approved — so the reader can show progress dots.
 */
export async function getReaderSurahIndex(): Promise<ReaderSurahIndexEntry[]> {
  if (!SUPABASE_ENABLED) return [];
  const supabase = createServiceRoleClient();

  const [{ data: surahData, error: surahErr }, { rows: segRows, error: segErr }] = await Promise.all([
    supabase
      .from("surahs")
      .select("id, surah_number, name_arabic, name_english, name_transliteration, revelation_place, ayah_count, juz_start, juz_end")
      .order("surah_number"),
    // Full-corpus segment scan: MUST page past the 1000-row cap or the
    // progress counts silently freeze once the corpus passes 1000 segments.
    fetchAllRows((from, to) =>
      supabase
        .from("segments")
        .select("surah_id, status, translation_current ( current_text )")
        .order("id")
        .range(from, to),
    ),
  ]);
  if (surahErr || !surahData) return [];
  if (segErr) console.warn("[db.getReaderSurahIndex] segment scan failed", segErr.message);

  type SRow = {
    id: string;
    surah_number: number;
    name_arabic: string;
    name_english: string;
    name_transliteration: string;
    revelation_place: string | null;
    ayah_count: number;
    juz_start: number | null;
    juz_end: number | null;
  };
  type SegRow = {
    surah_id: string;
    status: SegmentStatus;
    translation_current: { current_text: string } | { current_text: string }[] | null;
  };

  const translated = new Map<string, number>();
  const approved = new Map<string, number>();
  for (const seg of segRows as unknown as SegRow[]) {
    const tc = Array.isArray(seg.translation_current) ? seg.translation_current[0] : seg.translation_current;
    if (tc?.current_text && tc.current_text.trim()) {
      translated.set(seg.surah_id, (translated.get(seg.surah_id) ?? 0) + 1);
    }
    if (["approved", "final_locked", "published"].includes(seg.status)) {
      approved.set(seg.surah_id, (approved.get(seg.surah_id) ?? 0) + 1);
    }
  }

  return (surahData as unknown as SRow[]).map((s) => ({
    surahNumber: s.surah_number,
    nameArabic: s.name_arabic,
    nameTransliteration: s.name_transliteration,
    nameEnglish: s.name_english,
    revelationPlace: s.revelation_place,
    ayahCount: s.ayah_count,
    juzStart: s.juz_start,
    juzEnd: s.juz_end,
    translatedCount: translated.get(s.id) ?? 0,
    approvedCount: approved.get(s.id) ?? 0,
  }));
}

/** Ayahs of a single surah, grouped (one group). Returns null if surah missing. */
export async function getSurahReader(surahNumber: number): Promise<ReaderSurahGroup | null> {
  if (!SUPABASE_ENABLED) return null;
  const supabase = createServiceRoleClient();

  const { data: surahData } = await supabase
    .from("surahs")
    .select("surah_number, name_arabic, name_transliteration, name_english, revelation_place, ayah_count")
    .eq("surah_number", surahNumber)
    .maybeSingle();
  if (!surahData) return null;
  const sd = surahData as unknown as {
    surah_number: number;
    name_arabic: string;
    name_transliteration: string;
    name_english: string;
    revelation_place: string | null;
    ayah_count: number;
  };

  const { data: ayahData } = await supabase
    .from("ayahs")
    .select(`surah_number, ayah_number, arabic_text, segments ( segment_number, status, translation_current ( current_text ) )`)
    .eq("surah_number", surahNumber)
    .order("ayah_number");

  const rows = (ayahData ?? []) as unknown as AyahJoinRow[];
  const french = getRefMap("fr");
  const english = getRefMap("en");
  return {
    surahNumber: sd.surah_number,
    nameArabic: sd.name_arabic,
    nameTransliteration: sd.name_transliteration,
    nameEnglish: sd.name_english,
    revelationPlace: sd.revelation_place,
    ayahCount: sd.ayah_count,
    ayahs: rows.map((r) => {
      const { creole, status } = readSegment(r);
      const key = `${r.surah_number}:${r.ayah_number}`;
      return {
        surahNumber: r.surah_number,
        ayahNumber: r.ayah_number,
        arabic: r.arabic_text,
        creole,
        french: french[key] ?? "",
        english: english[key] ?? "",
        status,
      };
    }),
  };
}

/** All ayahs in a juz (1-30), grouped by surah in mushaf order. */
export async function getJuzReader(juz: number): Promise<ReaderSurahGroup[]> {
  if (!SUPABASE_ENABLED) return [];
  const supabase = createServiceRoleClient();

  const { data: ayahData } = await supabase
    .from("ayahs")
    .select(`surah_number, ayah_number, arabic_text, segments ( segment_number, status, translation_current ( current_text ) )`)
    .eq("juz_number", juz)
    .order("surah_number")
    .order("ayah_number");
  const rows = (ayahData ?? []) as unknown as AyahJoinRow[];
  if (rows.length === 0) return [];

  type SurahMetaRow = {
    surah_number: number;
    name_arabic: string;
    name_transliteration: string;
    name_english: string;
    revelation_place: string | null;
    ayah_count: number;
  };
  const surahNumbers = [...new Set(rows.map((r) => r.surah_number))];
  const { data: surahData } = await supabase
    .from("surahs")
    .select("surah_number, name_arabic, name_transliteration, name_english, revelation_place, ayah_count")
    .in("surah_number", surahNumbers);
  const meta = new Map(
    ((surahData ?? []) as unknown as SurahMetaRow[]).map((s) => [s.surah_number, s]),
  );

  const french = getRefMap("fr");
  const english = getRefMap("en");
  const groups = new Map<number, ReaderSurahGroup>();
  for (const r of rows) {
    let g = groups.get(r.surah_number);
    if (!g) {
      const m = meta.get(r.surah_number);
      g = {
        surahNumber: r.surah_number,
        nameArabic: m?.name_arabic ?? "",
        nameTransliteration: m?.name_transliteration ?? `Surah ${r.surah_number}`,
        nameEnglish: m?.name_english ?? "",
        revelationPlace: m?.revelation_place ?? null,
        ayahCount: m?.ayah_count ?? 0,
        ayahs: [],
      };
      groups.set(r.surah_number, g);
    }
    const { creole, status } = readSegment(r);
    const key = `${r.surah_number}:${r.ayah_number}`;
    g.ayahs.push({
      surahNumber: r.surah_number,
      ayahNumber: r.ayah_number,
      arabic: r.arabic_text,
      creole,
      french: french[key] ?? "",
      english: english[key] ?? "",
      status,
    });
  }
  return [...groups.values()].sort((a, b) => a.surahNumber - b.surahNumber);
}

/** Static juz → name map (Arabic juz names by their opening words). */
export { JUZ_NAMES } from "@/lib/book/juz";
