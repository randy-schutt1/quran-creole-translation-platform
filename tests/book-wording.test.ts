import assert from "node:assert/strict";
import test from "node:test";
import {
  bismillahCreole,
  clearQuranCredit,
  filledBlocks,
  partialEditionNote,
  revelationLabel,
  surahMeta,
  unapprovedNote,
  verseRuns,
} from "../lib/book/wording.ts";
import type { BookSurah } from "../lib/book/types";

test("the basmala over each surah is the translation's own 1:1", () => {
  const fatiha = { number: 1, ayahs: [{ number: 1, creole: " Nan non Allah, X la. " }] } as unknown as BookSurah;
  assert.equal(bismillahCreole([fatiha]), "Nan non Allah, X la");
  assert.match(bismillahCreole([]), /^Nan non Allah, Sila a ki Gen anpil Mizèrikòd la/);
});

test("the revelation line is Creole", () => {
  assert.equal(revelationLabel("Meccan"), "Revele Lamèk");
  assert.equal(revelationLabel("Medinan"), "Revele Medin");
  assert.equal(revelationLabel(null), "");
  assert.equal(surahMeta({ revelationPlace: "Medinan", ayahCount: 286, range: null }), "Revele Medin · 286 vèsè");
  assert.equal(
    surahMeta({ revelationPlace: "Medinan", ayahCount: 286, range: { start: 142, end: 252, continued: true } }),
    "kontinye · vèsè 142–252 nan 286",
  );
});

test("the title page says so only when surahs are missing", () => {
  assert.equal(partialEditionNote(50), "Edisyon pasyèl: 50 nan 114 sourat yo");
  assert.equal(partialEditionNote(114), null);
  assert.equal(partialEditionNote(0), null);
});

test("empty front matter prints no page", () => {
  const block = (id: string, body: string) => ({ id, kind: "custom" as const, title: id, body });
  assert.deepEqual(filledBlocks([block("a", "  \n"), block("b", "tèks")]).map((b) => b.id), ["b"]);
});

test("the credit names the intros only when they print", () => {
  assert.match(clearQuranCredit(true), /^Entwodiksyon .*The Clear Quran®/);
  assert.match(clearQuranCredit(false), /^Tit seksyon yo adapte/);
});

test("a run of unapproved verses becomes one note", () => {
  const verse = (number: number, omitted: boolean) => ({ number, creole: `v${number}`, omitted });
  const runs = verseRuns([verse(1, false), verse(2, true), verse(3, true), verse(4, false), verse(5, true)]);
  assert.deepEqual(runs.map((r) => [r.start, r.end, r.omitted]), [[1, 1, false], [2, 3, true], [4, 4, false], [5, 5, true]]);
  assert.equal(unapprovedNote(2, 3), "[Vèsè 2–3 — poko apwouve]");
  assert.equal(unapprovedNote(221), "[Vèsè 221 — poko apwouve]");
});
