// scripts/build-draft-context.mjs
//
// Assembles the per-ayah DRAFTING CONTEXT PACK for one surah — everything the
// in-session drafter (Claude Opus 4.8) triangulates from, in one place:
//   - Arabic (from DB)
//   - Hamidullah FR reference (the "voice" anchor)
//   - Saheeh International EN reference (the "structure" + [ ] anchor)
//   - the canonical corpus-derived glossary (fixed lexicon)
//
// This is the mechanical half of "hand him a draft in his voice": the drafter
// reads this pack, applies TEMPLATE_SURAH_DRAFT.md conventions, and authors the
// Creole. Output is a drafting aid (write it to scratchpad, not committed data).
//
// Usage: node scripts/build-draft-context.mjs <surah> [outfile] [startAyah] [endAyah]
//   node scripts/build-draft-context.mjs 4 /tmp/nisa-context.json
//   node scripts/build-draft-context.mjs 4 /tmp/nisa-1-20.json 1 20
//
// READ-ONLY.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { serviceClient, ROOT } from "./_supabase.mjs";

const surah = Number(process.argv[2]);
const outfile = process.argv[3] || join(ROOT, `scripts/data/draft-context-surah-${String(surah).padStart(3, "0")}.json`);
const startAyah = process.argv[4] ? Number(process.argv[4]) : 1;
const endAyah = process.argv[5] ? Number(process.argv[5]) : 9999;
if (!surah) { console.error("Usage: build-draft-context.mjs <surah> [outfile] [start] [end]"); process.exit(1); }

const fr = JSON.parse(readFileSync(join(ROOT, "lib/reference/fr-hamidullah.json"), "utf8"));
const en = JSON.parse(readFileSync(join(ROOT, "lib/reference/en-saheeh.json"), "utf8"));
const glossary = JSON.parse(readFileSync(join(ROOT, "scripts/data/glossary-canonical.json"), "utf8"));

const svc = serviceClient();
const { data: ayahs, error } = await svc.from("ayahs")
  .select("ayah_number, arabic_text").eq("surah_number", surah)
  .gte("ayah_number", startAyah).lte("ayah_number", endAyah)
  .order("ayah_number", { ascending: true });
if (error) { console.error(error.message); process.exit(1); }

// compact glossary crib: transliteration -> standard (+ gloss)
const lexicon = glossary.entries.map(e => ({
  term: e.transliteration, use: e.creole_standard,
  ...(e.gloss ? { first_use_gloss: e.gloss } : {}),
  ...(e.note ? { note: e.note } : {}),
}));

const pack = {
  surah,
  range: `${startAyah}-${Math.min(endAyah, ayahs.at(-1)?.ayah_number ?? endAyah)}`,
  prompt_version: glossary.prompt_version,
  instructions: "Draft Haitian Creole per TEMPLATE_SURAH_DRAFT.md. Triangulate FR (voice) + EN (structure/[ ]). Use the lexicon verbatim. Flag loaded verses (flag_for_imam + Creole note). Output JSON per scripts/data/TRANSLATION_GUIDE.md shape. Then lint with scripts/lint-creole.mjs before loading.",
  lexicon,
  ayahs: ayahs.map(a => ({
    ayah_number: a.ayah_number,
    arabic: a.arabic_text,
    fr: fr[`${surah}:${a.ayah_number}`] ?? null,
    en: en[`${surah}:${a.ayah_number}`] ?? null,
  })),
};

writeFileSync(outfile, JSON.stringify(pack, null, 2));
const missing = pack.ayahs.filter(a => !a.fr || !a.en).map(a => a.ayah_number);
console.log(`Drafting context: surah ${surah} ayat ${pack.range} (${pack.ayahs.length}) -> ${outfile}`);
console.log(`Lexicon terms: ${lexicon.length}. Missing refs: ${missing.length ? missing.join(", ") : "none"}.`);
