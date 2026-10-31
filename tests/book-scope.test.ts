import assert from "node:assert/strict";
import test from "node:test";
import {
  bookScopeFilename,
  bookScopeKey,
  groupAyahsBySection,
  parseBookScope,
  partialRange,
  surahsInScope,
  usesParagraphs,
} from "../lib/book/scope.ts";
import type { BookSurah } from "../lib/book/types";

function surah(number: number, ayahCount: number, juzOf: (n: number) => number): BookSurah {
  return {
    number,
    nameArabic: "",
    nameTransliteration: `S${number}`,
    nameEnglish: "",
    revelationPlace: null,
    ayahCount,
    juzStart: juzOf(1),
    juzEnd: juzOf(ayahCount),
    ayahs: Array.from({ length: ayahCount }, (_, i) => ({
      number: i + 1,
      juz: juzOf(i + 1),
      arabic: "",
      creole: `v${i + 1}`,
      french: "",
      english: "",
      status: "ai_drafted" as const,
    })),
  };
}

// Al-Fatihah in juz 1; Al-Baqarah 1–141 in juz 1, 142–252 in juz 2, 253–286 in juz 3.
const FATIHA = surah(1, 7, () => 1);
const BAQARAH = surah(2, 286, (n) => (n <= 141 ? 1 : n <= 252 ? 2 : 3));

test("scope keys parse and round-trip; invalid keys fall back to the whole book", () => {
  assert.deepEqual(parseBookScope("juz-2"), { kind: "juz", juz: 2 });
  assert.deepEqual(parseBookScope("surah-36"), { kind: "surah", surah: 36 });
  for (const bad of [null, "", "full", "juz-31", "surah-0", "surah-115", "juz-2x"]) {
    assert.deepEqual(parseBookScope(bad), { kind: "full" }, String(bad));
  }
  assert.equal(bookScopeKey(parseBookScope("juz-30")), "juz-30");
});

test("download filenames name the selection", () => {
  assert.equal(bookScopeFilename({ kind: "full" }, "2026-10-30", "pdf"), "koran-book-2026-10-30.pdf");
  assert.equal(bookScopeFilename({ kind: "surah", surah: 36 }, "2026-10-30", "docx"), "koran-sourat-036-2026-10-30.docx");
  assert.equal(bookScopeFilename({ kind: "juz", juz: 2 }, "2026-10-30", "pdf"), "koran-juz-02-2026-10-30.pdf");
});

test("a juz keeps only its own verses, starting mid-surah where it does", () => {
  const juz2 = surahsInScope([BAQARAH, FATIHA], { kind: "juz", juz: 2 });
  assert.equal(juz2.length, 1);
  assert.equal(juz2[0].ayahs[0].number, 142);
  assert.equal(juz2[0].ayahs.at(-1)?.number, 252);
  assert.deepEqual(partialRange(juz2[0]), { start: 142, end: 252, continued: true });

  const juz1 = surahsInScope([BAQARAH, FATIHA], { kind: "juz", juz: 1 });
  assert.deepEqual(juz1.map((s) => s.number), [1, 2]);
  assert.equal(partialRange(juz1[0]), null); // all of Al-Fatihah
  assert.deepEqual(partialRange(juz1[1]), { start: 1, end: 141, continued: false });
});

test("surah scope returns just that surah, whole", () => {
  const [s] = surahsInScope([FATIHA, BAQARAH], { kind: "surah", surah: 2 });
  assert.equal(s.ayahs.length, 286);
  assert.equal(partialRange(s), null);
});

test("section by section never applies to Al-Fatihah", () => {
  assert.equal(usesParagraphs("paragraphs", 1), false);
  assert.equal(usesParagraphs("paragraphs", 2), true);
  assert.equal(usesParagraphs("lines", 2), false);
  assert.equal(usesParagraphs(undefined, 2), false);
});

test("verses group into one paragraph per passage section", () => {
  const ayahs = [3, 4, 5, 6, 7, 8, 9].map((number) => ({ number }));
  const groups = groupAyahsBySection(ayahs, [8, 1, 6]);
  assert.deepEqual(
    groups.map((g) => [g.section, g.ayahs.map((a) => a.number)]),
    [
      [1, [3, 4, 5]],
      [6, [6, 7]],
      [8, [8, 9]],
    ],
  );
  // Verses before the first section heading form their own paragraph.
  assert.deepEqual(groupAyahsBySection([{ number: 1 }, { number: 2 }], [2]).map((g) => g.section), [null, 2]);
});
