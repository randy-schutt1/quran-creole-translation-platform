// lib/book/content.ts
//
// Bulk content loader for the Book Builder. Unlike the per-surah reader, this
// pulls the *entire* mushaf in one go (paginated past Supabase's 1000-row cap)
// in a compact shape the client preview and the export renderers both consume.
//
// Content-source filtering (approved-only vs all-current) is intentionally NOT
// applied here — every ayah ships with its status so the client can toggle
// instantly without a server round-trip. Exporters apply the filter themselves.

import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { getRefMap } from "@/lib/reference";
import type { SegmentStatus } from "@/types/database";
import {
  APPROVED_STATUSES,
  type BookAyah,
  type BookAyahStatus,
  type BookContent,
  type BookSurah,
} from "@/lib/book/types";

const EMPTY: BookContent = { surahs: [], translatedCount: 0, approvedCount: 0, totalAyahs: 0 };

type SurahRow = {
  surah_number: number;
  name_arabic: string;
  name_transliteration: string;
  name_english: string;
  revelation_place: string | null;
  ayah_count: number;
  juz_start: number | null;
  juz_end: number | null;
};

type AyahRow = {
  surah_number: number;
  ayah_number: number;
  juz_number: number | null;
  arabic_text: string;
  segments:
    | { segment_number: number; status: SegmentStatus; translation_current: { current_text: string } | { current_text: string }[] | null }[]
    | null;
};

function readSegment(row: AyahRow): { creole: string; status: BookAyahStatus } {
  // Pick the whole-ayah default segment (segment_number 1) explicitly —
  // the embed's order is unspecified, so element 0 could be any segment.
  const segs = row.segments ?? [];
  const seg =
    segs.find((s) => s.segment_number === 1) ??
    [...segs].sort((a, b) => a.segment_number - b.segment_number)[0];
  if (!seg) return { creole: "", status: "not_started" };
  const tc = Array.isArray(seg.translation_current) ? seg.translation_current[0] : seg.translation_current;
  return { creole: tc?.current_text ?? "", status: (seg.status ?? "not_started") as BookAyahStatus };
}

/** Load the entire mushaf: every surah with every ayah and its translation. */
export async function getBookContent(): Promise<BookContent> {
  if (!SUPABASE_ENABLED) return EMPTY;
  const svc = createServiceRoleClient();

  const { data: surahData, error: surahErr } = await svc
    .from("surahs")
    .select(
      "surah_number, name_arabic, name_transliteration, name_english, revelation_place, ayah_count, juz_start, juz_end",
    )
    .order("surah_number");
  if (surahErr || !surahData) {
    console.warn("[book.getBookContent] surah query failed", surahErr?.message);
    return EMPTY;
  }

  // Page through ayahs — the mushaf has ~6236 rows, past Supabase's 1000 cap.
  const ayahRows: AyahRow[] = [];
  const PAGE = 1000;
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await svc
      .from("ayahs")
      .select(
        "surah_number, ayah_number, juz_number, arabic_text, segments ( segment_number, status, translation_current ( current_text ) )",
      )
      .order("surah_number")
      .order("ayah_number")
      .range(from, from + PAGE - 1);
    if (error) {
      console.warn("[book.getBookContent] ayah page failed", error.message);
      break;
    }
    const page = (data ?? []) as unknown as AyahRow[];
    ayahRows.push(...page);
    if (page.length < PAGE) break;
  }

  const french = getRefMap("fr");
  const english = getRefMap("en");
  const bySurah = new Map<number, BookAyah[]>();
  let translatedCount = 0;
  let approvedCount = 0;
  for (const r of ayahRows) {
    const { creole, status } = readSegment(r);
    if (creole.trim()) translatedCount += 1;
    if (APPROVED_STATUSES.includes(status)) approvedCount += 1;
    const list = bySurah.get(r.surah_number) ?? [];
    const key = `${r.surah_number}:${r.ayah_number}`;
    list.push({
      number: r.ayah_number,
      juz: r.juz_number,
      arabic: r.arabic_text,
      creole,
      french: french[key] ?? "",
      english: english[key] ?? "",
      status,
    });
    bySurah.set(r.surah_number, list);
  }

  const surahs: BookSurah[] = (surahData as unknown as SurahRow[]).map((s) => ({
    number: s.surah_number,
    nameArabic: s.name_arabic,
    nameTransliteration: s.name_transliteration,
    nameEnglish: s.name_english,
    revelationPlace: s.revelation_place,
    ayahCount: s.ayah_count,
    juzStart: s.juz_start,
    juzEnd: s.juz_end,
    ayahs: (bySurah.get(s.surah_number) ?? []).sort((a, b) => a.number - b.number),
  }));

  return {
    surahs,
    translatedCount,
    approvedCount,
    totalAyahs: ayahRows.length,
  };
}
