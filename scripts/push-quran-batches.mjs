#!/usr/bin/env node
// scripts/push-quran-batches.mjs
//
// Reads supabase/migrations/0005_quran_data.sql and outputs the surah INSERT
// + ayah-INSERT batches as separate files in supabase/migrations/chunks/.
// We then feed those to the MCP apply_migration tool one chunk at a time.

import { readFileSync, writeFileSync, mkdirSync } from "fs";

const sql = readFileSync("supabase/migrations/0005_quran_data.sql", "utf8");

// Split on the "-- Ayahs" marker we put in the file.
const [surahPart, ayahPartWithHeader] = sql.split("-- Ayahs (join surahs by surah_number)");
const ayahPart = ayahPartWithHeader.trim();

// Surah file is small — just write as-is.
mkdirSync("supabase/migrations/chunks", { recursive: true });
writeFileSync("supabase/migrations/chunks/01_surahs.sql", surahPart.trim());

// For ayahs, split the values list into batches of N rows.
const BATCH_SIZE = 500;

// Find the "values" block.
const valuesStart = ayahPart.indexOf("values\n");
const valuesEnd = ayahPart.indexOf(") as v(");
const valuesBlock = ayahPart.slice(valuesStart + "values\n".length, valuesEnd).trim();
const closing = ayahPart.slice(valuesEnd); // `) as v(...) join ... on conflict ...;`

const rows = valuesBlock.split(/,\n\s+/);
console.log(`Total ayah rows: ${rows.length}, batch size: ${BATCH_SIZE}`);

const numBatches = Math.ceil(rows.length / BATCH_SIZE);
for (let i = 0; i < numBatches; i++) {
  const batch = rows.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE);
  const batchSql = `-- Ayah batch ${i + 1}/${numBatches}
insert into quran_ht.ayahs (
  surah_id, surah_number, ayah_number, arabic_text, juz_number, page_number
)
select s.id, v.surah_number, v.ayah_number, v.arabic_text, v.juz_number, v.page_number
from (values
  ${batch.join(",\n  ")}
${closing}`;
  const name = `02_ayahs_${String(i + 1).padStart(2, "0")}.sql`;
  writeFileSync(`supabase/migrations/chunks/${name}`, batchSql);
}

console.log(`Wrote 1 surah file + ${numBatches} ayah batch files in supabase/migrations/chunks/.`);
