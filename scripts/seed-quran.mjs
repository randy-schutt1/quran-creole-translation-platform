#!/usr/bin/env node
// scripts/seed-quran.mjs
//
// Fetches all 114 surahs + 6236 ayahs (Uthmani Arabic) from the AlQuran Cloud
// public API and emits SQL INSERT statements writeable to
// supabase/migrations/0005_quran_data.sql.
//
// Run once locally: `node scripts/seed-quran.mjs`
// Output is committed; subsequent runs are idempotent (ON CONFLICT DO NOTHING).

import { writeFileSync } from "fs";

const API = "https://api.alquran.cloud/v1/quran/quran-uthmani";

console.log("Fetching all 114 surahs from AlQuran Cloud…");
const res = await fetch(API);
if (!res.ok) {
  console.error(`Fetch failed: ${res.status}`);
  process.exit(1);
}
const json = await res.json();
const surahs = json.data.surahs;

console.log(`Got ${surahs.length} surahs.`);

const esc = (s) => (s == null ? "NULL" : `'${String(s).replaceAll("'", "''")}'`);

const surahRows = surahs
  .map((s) => {
    return `(${s.number}, ${esc(s.name)}, ${esc(s.englishName)}, ${esc(s.englishNameTranslation)}, ${esc(s.revelationType)}, ${s.ayahs.length})`;
  })
  .join(",\n  ");

const ayahRows = [];
for (const s of surahs) {
  for (const a of s.ayahs) {
    ayahRows.push(
      `(${s.number}, ${a.numberInSurah}, ${esc(a.text)}, ${a.juz ?? "NULL"}, ${a.page ?? "NULL"})`,
    );
  }
}
console.log(`Got ${ayahRows.length} ayahs total.`);

const sql = `-- 0005_quran_data.sql
-- Auto-generated from scripts/seed-quran.mjs (AlQuran Cloud "quran-uthmani" edition).
-- Inserts all 114 surahs + 6236 ayahs. Idempotent — re-running is a no-op.

-- Surahs
insert into quran_ht.surahs (
  surah_number, name_arabic, name_transliteration, name_english,
  revelation_place, ayah_count
) values
  ${surahRows}
on conflict (surah_number) do nothing;

-- Ayahs (join surahs by surah_number)
insert into quran_ht.ayahs (
  surah_id, surah_number, ayah_number, arabic_text, juz_number, page_number
)
select s.id, v.surah_number, v.ayah_number, v.arabic_text, v.juz_number, v.page_number
from (values
  ${ayahRows.join(",\n  ")}
) as v(surah_number, ayah_number, arabic_text, juz_number, page_number)
join quran_ht.surahs s on s.surah_number = v.surah_number
on conflict (surah_number, ayah_number) do nothing;
`;

writeFileSync("supabase/migrations/0005_quran_data.sql", sql);
console.log(
  `Wrote supabase/migrations/0005_quran_data.sql (${(sql.length / 1024).toFixed(1)} KB).`,
);
