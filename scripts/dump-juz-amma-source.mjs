// scripts/dump-juz-amma-source.mjs
//
// Dumps the seeded Arabic source text for Juz Amma (surahs 78-114) to
// scripts/data/juz-amma-source.json. This is the source of truth that the
// translation agents work from — the exact text already in the database.

import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { serviceClient, ROOT } from "./_supabase.mjs";

const svc = serviceClient();

const { data: surahs, error: surahErr } = await svc
  .from("surahs")
  .select("surah_number, name_transliteration, name_english, name_arabic, ayah_count, revelation_place")
  .gte("surah_number", 78)
  .lte("surah_number", 114)
  .order("surah_number");
if (surahErr) throw surahErr;

const { data: ayahs, error: ayahErr } = await svc
  .from("ayahs")
  .select("surah_number, ayah_number, arabic_text")
  .gte("surah_number", 78)
  .lte("surah_number", 114)
  .order("surah_number")
  .order("ayah_number");
if (ayahErr) throw ayahErr;

const bySurah = new Map();
for (const s of surahs) {
  bySurah.set(s.surah_number, { ...s, ayahs: [] });
}
for (const a of ayahs) {
  bySurah.get(a.surah_number).ayahs.push({
    ayah_number: a.ayah_number,
    arabic_text: a.arabic_text,
  });
}

const out = [...bySurah.values()];
const total = ayahs.length;

mkdirSync(join(ROOT, "scripts/data"), { recursive: true });
writeFileSync(
  join(ROOT, "scripts/data/juz-amma-source.json"),
  JSON.stringify(out, null, 2),
  "utf8",
);

console.log(`Wrote ${out.length} surahs / ${total} ayahs to scripts/data/juz-amma-source.json`);
for (const s of out) {
  if (s.ayahs.length !== s.ayah_count) {
    console.warn(`  WARN surah ${s.surah_number}: ayah_count=${s.ayah_count} but loaded ${s.ayahs.length}`);
  }
}
