// lib/book/wording.ts
//
// The fixed Creole wording the book prints around the verses, shared by the
// on-screen preview and the PDF / DOCX renderers so they can't drift apart.
// Pure, with type-only imports, so it runs under node's test runner.

import type { BookSurah, FrontMatterBlock } from "@/lib/book/types";

/** The approved wording of 1:1, used only if Al-Fatihah isn't loaded. */
const BISMILLAH_FALLBACK =
  "Nan non Allah, Sila a ki Gen anpil Mizèrikòd la, Sila a ki Toujou Gen Mizèrikòd la";

/** The Creole basmala over each surah: the translation's own 1:1, without its full stop. */
export function bismillahCreole(surahs: BookSurah[]): string {
  const verse = surahs.find((s) => s.number === 1)?.ayahs.find((a) => a.number === 1)?.creole.trim();
  return (verse || BISMILLAH_FALLBACK).replace(/\.$/, "");
}

/** Where a surah was revealed, with the city names the verses use. */
export function revelationLabel(place: string | null): string {
  if (!place) return "";
  if (/^mec|^mek|^mak/i.test(place)) return "Revele Lamèk";
  if (/^med/i.test(place)) return "Revele Medin";
  return place;
}

/** "Revele Medin · 286 vèsè", or for part of a surah "kontinye · vèsè 142–252 nan 286". */
export function surahMeta(s: {
  revelationPlace: string | null;
  ayahCount: number;
  range: { start: number; end: number; continued: boolean } | null;
}): string {
  const label = revelationLabel(s.revelationPlace);
  const place = label ? `${label} · ` : "";
  if (!s.range) return `${place}${s.ayahCount} vèsè`;
  return `${s.range.continued ? "kontinye · " : place}vèsè ${s.range.start}–${s.range.end} nan ${s.ayahCount}`;
}

/** Title-page line saying the book is not the whole Qur'an, or null when it is. */
export function partialEditionNote(surahsIncluded: number): string | null {
  if (surahsIncluded <= 0 || surahsIncluded >= 114) return null;
  return `Edisyon pasyèl: ${surahsIncluded} nan 114 sourat yo`;
}

/** Credit for The Clear Quran material, shown on the copyright page. */
export function clearQuranCredit(includesIntros: boolean): string {
  const what = includesIntros ? "Entwodiksyon sourat yo ak tit seksyon yo" : "Tit seksyon yo";
  return `${what} adapte apati The Clear Quran® Dr. Mustafa Khattab.`;
}

/** Stands in for the Creole of a verse the reviewer has not approved yet. */
export function unapprovedNote(start: number, end = start): string {
  return `[Vèsè ${start === end ? start : `${start}–${end}`} — poko apwouve]`;
}

/** Front/back matter pages that have something on them; an empty one would print blank. */
export function filledBlocks(blocks: FrontMatterBlock[]): FrontMatterBlock[] {
  return blocks.filter((b) => b.body.trim());
}

/** Merge neighbouring unapproved verses so a gap prints one note, not one per verse. */
export function verseRuns<T extends { number: number; creole: string; omitted: boolean }>(
  ayahs: T[],
): { start: number; end: number; omitted: boolean; creole: string }[] {
  const runs: { start: number; end: number; omitted: boolean; creole: string }[] = [];
  for (const a of ayahs) {
    const last = runs[runs.length - 1];
    if (a.omitted && last?.omitted && last.end === a.number - 1) last.end = a.number;
    else runs.push({ start: a.number, end: a.number, omitted: a.omitted, creole: a.creole });
  }
  return runs;
}
