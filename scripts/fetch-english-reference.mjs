// scripts/fetch-english-reference.mjs
//
// Fetches the English reference translation — Saheeh International — from the
// quran.com API (resource id 20), strips inline footnote markers, and writes a
// flat { "surah:ayah": "text" } map to lib/reference/en-saheeh.json.
//
// Saheeh International is a widely-used, faithful modern-English rendering and
// is freely distributable. Like the French reference, this is generated data
// committed to the repo; the app reads the JSON at runtime and never calls the
// API. Re-run to refresh.
//
// Run:  node scripts/fetch-english-reference.mjs

import { writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "..", "lib", "reference", "en-saheeh.json");

const RESOURCE_ID = 20; // Saheeh International (english)
const API = `https://api.quran.com/api/v4/quran/translations/${RESOURCE_ID}`;

// Canonical Hafs ayah counts per surah (1..114). Sum = 6236. The translations
// endpoint returns verses in this exact mushaf order, so we walk the counts to
// assign each entry its surah:ayah key.
const AYAH_COUNTS = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111,
  110, 98, 135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45,
  83, 182, 88, 75, 85, 54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55,
  78, 96, 29, 22, 24, 13, 14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56,
  40, 31, 50, 40, 46, 42, 29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8,
  8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6,
];

function stripFootnotes(html) {
  return html
    .replace(/<sup[^>]*>.*?<\/sup>/gis, "") // quran.com footnote markers
    .replace(/<[^>]+>/g, "") // any stray tags
    .replace(/\s+/g, " ")
    .trim();
}

async function main() {
  const total = AYAH_COUNTS.reduce((a, b) => a + b, 0);
  if (total !== 6236) throw new Error(`ayah counts sum to ${total}, expected 6236`);

  console.log(`Fetching English (Saheeh International, id ${RESOURCE_ID}) from quran.com…`);
  const res = await fetch(API);
  if (!res.ok) throw new Error(`API ${res.status} ${res.statusText}`);
  const json = await res.json();
  const items = json.translations;
  if (!Array.isArray(items) || items.length !== 6236) {
    throw new Error(`expected 6236 translations, got ${items?.length}`);
  }

  const map = {};
  let i = 0;
  for (let s = 0; s < 114; s++) {
    const surah = s + 1;
    for (let a = 1; a <= AYAH_COUNTS[s]; a++) {
      const text = stripFootnotes(items[i].text ?? "");
      if (text) map[`${surah}:${a}`] = text;
      i++;
    }
  }

  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(map, null, 0) + "\n", "utf8");
  const bytes = Buffer.byteLength(JSON.stringify(map));
  console.log(`Wrote ${Object.keys(map).length} ayahs → ${OUT} (${(bytes / 1024).toFixed(0)} KB)`);
  console.log(`Sample 1:1 → ${map["1:1"]}`);
  console.log(`Sample 112:1 → ${map["112:1"]}`);
}

main().catch((e) => {
  console.error("FAILED:", e.message);
  process.exit(1);
});
