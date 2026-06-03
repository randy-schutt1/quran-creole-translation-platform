import assert from "node:assert/strict";
import test from "node:test";
import { parseBulkImportRows } from "../lib/import-parser.ts";

test("parses CSV rows with explicit surah and ayah numbers", () => {
  const rows = parseBulkImportRows({
    rawText: "surah,ayah,translation,notes\n2,1,Sa se tradiksyon youn,revize\n2,2,Sa se tradiksyon de,",
    defaultSurahNumber: 2,
    mode: "explicit",
  });

  assert.deepEqual(rows, [
    { surahNumber: 2, ayahNumber: 1, haitianCreoleText: "Sa se tradiksyon youn", translatorNotes: "revize" },
    { surahNumber: 2, ayahNumber: 2, haitianCreoleText: "Sa se tradiksyon de", translatorNotes: undefined },
  ]);
});

test("maps one translation per line sequentially from a selected surah", () => {
  const rows = parseBulkImportRows({
    rawText: "Premye tradiksyon\n\nDezyem tradiksyon",
    defaultSurahNumber: 3,
    mode: "sequential",
    startAyahNumber: 5,
  });

  assert.deepEqual(rows, [
    { surahNumber: 3, ayahNumber: 5, haitianCreoleText: "Premye tradiksyon", translatorNotes: undefined },
    { surahNumber: 3, ayahNumber: 6, haitianCreoleText: "Dezyem tradiksyon", translatorNotes: undefined },
  ]);
});
