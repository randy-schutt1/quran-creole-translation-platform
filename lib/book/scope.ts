// lib/book/scope.ts
//
// What part of the Qur'an a preview or download covers (whole book, one surah,
// or one juz) and how verses are laid out (line by line, or merged into one
// paragraph per passage section). Pure and universal — used by the preview,
// compileBook(), and the export route. Type-only imports keep it runnable under
// node's test runner.

import type { BookSurah } from "@/lib/book/types";

export type BookScope =
  | { kind: "full" }
  | { kind: "surah"; surah: number }
  | { kind: "juz"; juz: number };

/** How verses are printed: one per line, or merged per passage section. */
export type AyahLayout = "lines" | "paragraphs";

export const FULL_SCOPE: BookScope = { kind: "full" };

/** Parse a scope key ("full" | "surah-36" | "juz-2"); anything invalid is the full book. */
export function parseBookScope(raw: string | null | undefined): BookScope {
  const m = /^(surah|juz)-(\d{1,3})$/.exec(raw ?? "");
  if (!m) return FULL_SCOPE;
  const n = Number(m[2]);
  if (m[1] === "surah" && n >= 1 && n <= 114) return { kind: "surah", surah: n };
  if (m[1] === "juz" && n >= 1 && n <= 30) return { kind: "juz", juz: n };
  return FULL_SCOPE;
}

export function bookScopeKey(scope: BookScope): string {
  if (scope.kind === "surah") return `surah-${scope.surah}`;
  if (scope.kind === "juz") return `juz-${scope.juz}`;
  return "full";
}

/** Download filename: koran-book-…, koran-sourat-036-…, or koran-juz-02-2026-10-30.pdf. */
export function bookScopeFilename(scope: BookScope, date: string, format: string): string {
  const part =
    scope.kind === "surah"
      ? `sourat-${String(scope.surah).padStart(3, "0")}`
      : scope.kind === "juz"
        ? `juz-${String(scope.juz).padStart(2, "0")}`
        : "book";
  return `koran-${part}-${date}.${format}`;
}

function ayahJuz(surah: BookSurah, a: BookSurah["ayahs"][number]): number | null {
  if (a.juz != null) return a.juz;
  // Mock/partial data without per-ayah juz: only a single-juz surah is unambiguous.
  return surah.juzStart != null && surah.juzStart === surah.juzEnd ? surah.juzStart : null;
}

/**
 * The surahs a scope covers, in order. For a juz, each surah keeps only the
 * ayahs inside that juz — so a juz that opens mid-surah (Juz 2 at Al-Baqarah 142)
 * starts at the right verse. Surahs with no ayahs in the juz are dropped.
 */
export function surahsInScope(surahs: BookSurah[], scope: BookScope): BookSurah[] {
  const sorted = [...surahs].sort((a, b) => a.number - b.number);
  if (scope.kind === "full") return sorted;
  if (scope.kind === "surah") return sorted.filter((s) => s.number === scope.surah);
  const out: BookSurah[] = [];
  for (const s of sorted) {
    const ayahs = s.ayahs.filter((a) => ayahJuz(s, a) === scope.juz);
    if (ayahs.length) out.push(ayahs.length === s.ayahs.length ? s : { ...s, ayahs });
  }
  return out;
}

/**
 * The verse range of a surah that a scope only partly covers, or null when the
 * whole surah is included. `continued` means it picks up after verse 1 — no
 * Bismillah or intro, and the header says so.
 */
export function partialRange(
  surah: BookSurah,
): { start: number; end: number; continued: boolean } | null {
  if (!surah.ayahs.length || surah.ayahs.length >= surah.ayahCount) return null;
  const start = surah.ayahs[0].number;
  const end = surah.ayahs[surah.ayahs.length - 1].number;
  return { start, end, continued: start > 1 };
}

/** Al-Fatihah always prints line by line, whatever the layout setting. */
export function usesParagraphs(layout: AyahLayout | undefined, surahNumber: number): boolean {
  return layout === "paragraphs" && surahNumber !== 1;
}

/**
 * Split a surah's ayahs into paragraphs, one per passage section (the section
 * whose start is the latest one at or before the verse). Ayahs before the first
 * section form their own paragraph. `section` is the start ayah of the section
 * the paragraph belongs to, or null.
 */
export function groupAyahsBySection<T extends { number: number }>(
  ayahs: T[],
  sectionStarts: number[],
): { section: number | null; ayahs: T[] }[] {
  const starts = [...sectionStarts].sort((a, b) => a - b);
  const groups: { section: number | null; ayahs: T[] }[] = [];
  for (const a of ayahs) {
    let section: number | null = null;
    for (const s of starts) {
      if (s <= a.number) section = s;
      else break;
    }
    const last = groups[groups.length - 1];
    if (last && last.section === section) last.ayahs.push(a);
    else groups.push({ section, ayahs: [a] });
  }
  return groups;
}
