// scripts/import-juz-amma.mjs
//
// Writes the reviewed Juz Amma (surahs 78-114) Haitian Creole translations into
// Supabase as AI-generated drafts awaiting the imam's review.
//
// For each ayah it creates, mirroring lib/actions/import.ts:
//   1. the default whole-ayah segment (segment_number=1, status 'awaiting_review')
//   2. a translation_versions row (source_type 'ai_generated', version 1, is_current)
//   3. a translation_current denorm row (status 'awaiting_review')
//
// Because Juz Amma is a clean slate (no existing segments/versions), this uses
// bulk inserts instead of the per-ayah RPC. It REFUSES to run if any segment
// already exists for surahs 78-114, to avoid creating duplicate versions.
//
// Usage:  node scripts/import-juz-amma.mjs           (dry run — counts only)
//         node scripts/import-juz-amma.mjs --write   (actually write)

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { serviceClient, ROOT } from "./_supabase.mjs";

const WRITE = process.argv.includes("--write");
const STATUS = "awaiting_review";
const svc = serviceClient();

// --- Load reviewed translations + Arabic source -----------------------------
const source = JSON.parse(readFileSync(join(ROOT, "scripts/data/juz-amma-source.json"), "utf8"));
const arabicByKey = new Map(); // "surah:ayah" -> arabic_text
for (const s of source) {
  for (const a of s.ayahs) arabicByKey.set(`${s.surah_number}:${a.ayah_number}`, a.arabic_text);
}

const rows = []; // {surah, ayah, creole, notes, confidence, flag}
for (const s of source) {
  const n = String(s.surah_number).padStart(3, "0");
  const t = JSON.parse(readFileSync(join(ROOT, `scripts/data/final/surah-${n}.json`), "utf8"));
  for (const a of t.ayahs) {
    const flag = Boolean(a.flag_for_imam);
    const noteParts = [];
    if (a.notes && a.notes.trim()) noteParts.push(a.notes.trim());
    if (a.review_note && a.review_note.trim()) noteParts.push(`Revize: ${a.review_note.trim()}`);
    if (flag) noteParts.push("⚑ Make pou imam an egzamine vèsè sa a.");
    rows.push({
      surah: s.surah_number,
      ayah: a.ayah_number,
      creole: a.creole.trim(),
      notes: noteParts.join(" | ") || null,
      confidence: typeof a.confidence === "number" ? Math.max(0, Math.min(1, a.confidence)) : null,
      flag,
    });
  }
}
console.log(`Loaded ${rows.length} reviewed ayahs (flagged: ${rows.filter((r) => r.flag).length}).`);

// --- Map ayahs -> ids -------------------------------------------------------
const { data: ayahRows, error: ayahErr } = await svc
  .from("ayahs")
  .select("id, surah_id, surah_number, ayah_number")
  .gte("surah_number", 78)
  .lte("surah_number", 114);
if (ayahErr) throw ayahErr;
const ayahByKey = new Map(ayahRows.map((a) => [`${a.surah_number}:${a.ayah_number}`, a]));

// --- Safety: refuse if segments already exist -------------------------------
const surahIds = [...new Set(ayahRows.map((a) => a.surah_id))]; // 37 ids — safe for .in()
const { count: existingSegs, error: segCntErr } = await svc
  .from("segments")
  .select("id", { count: "exact", head: true })
  .in("surah_id", surahIds);
if (segCntErr) throw segCntErr;
if (existingSegs && existingSegs > 0) {
  console.error(`ABORT: ${existingSegs} segment(s) already exist for surahs 78-114. ` +
    `This script only runs on a clean slate to avoid duplicate versions.`);
  process.exit(1);
}

// Verify every row maps to a real ayah.
const unmapped = rows.filter((r) => !ayahByKey.has(`${r.surah}:${r.ayah}`));
if (unmapped.length) {
  console.error(`ABORT: ${unmapped.length} ayahs don't exist in DB, e.g. ${unmapped.slice(0,3).map(r=>`${r.surah}:${r.ayah}`).join(", ")}`);
  process.exit(1);
}

if (!WRITE) {
  console.log("Dry run OK. Re-run with --write to insert.");
  console.log(`Would create ${rows.length} segments + ${rows.length} versions + ${rows.length} current rows, all status='${STATUS}'.`);
  process.exit(0);
}

// --- 1) Bulk insert segments ------------------------------------------------
const segPayload = rows.map((r) => {
  const ayah = ayahByKey.get(`${r.surah}:${r.ayah}`);
  return {
    surah_id: ayah.surah_id,
    ayah_id: ayah.id,
    segment_number: 1,
    arabic_segment_text: arabicByKey.get(`${r.surah}:${r.ayah}`) ?? "",
    sort_order: r.ayah,
    status: STATUS,
  };
});
const { data: insertedSegs, error: segErr } = await svc
  .from("segments")
  .insert(segPayload)
  .select("id, ayah_id");
if (segErr) throw segErr;
const segByAyahId = new Map(insertedSegs.map((s) => [s.ayah_id, s.id]));
console.log(`Inserted ${insertedSegs.length} segments.`);

// --- 2) Bulk insert translation_versions ------------------------------------
const verPayload = rows.map((r) => {
  const ayah = ayahByKey.get(`${r.surah}:${r.ayah}`);
  return {
    segment_id: segByAyahId.get(ayah.id),
    version_number: 1,
    source_type: "ai_generated",
    haitian_creole_text: r.creole,
    translator_notes: r.notes,
    change_reason: "AI draft (Juz Amma) — independently reviewed for accuracy",
    ai_confidence: r.confidence,
    is_current: true,
  };
});
const { data: insertedVers, error: verErr } = await svc
  .from("translation_versions")
  .insert(verPayload)
  .select("id, segment_id, haitian_creole_text");
if (verErr) throw verErr;
const verBySeg = new Map(insertedVers.map((v) => [v.segment_id, v]));
console.log(`Inserted ${insertedVers.length} translation versions.`);

// --- 3) Bulk insert translation_current ------------------------------------
const curPayload = insertedSegs.map((s) => {
  const v = verBySeg.get(s.id);
  return {
    segment_id: s.id,
    current_version_id: v.id,
    current_text: v.haitian_creole_text,
    status: STATUS,
    updated_by: null,
  };
});
const { error: curErr } = await svc.from("translation_current").insert(curPayload);
if (curErr) throw curErr;
console.log(`Inserted ${curPayload.length} translation_current rows.`);

// --- 4) Audit log -----------------------------------------------------------
const { error: auditErr } = await svc.from("audit_logs").insert({
  actor_id: null,
  action: "juz_amma_ai_draft_import",
  object_type: "surah",
  object_id: null,
  metadata: {
    surahs: "78-114",
    ayahs: rows.length,
    flagged: rows.filter((r) => r.flag).length,
    status: STATUS,
    note: "AI-generated Haitian Creole drafts, independently reviewed, imported awaiting imam review.",
  },
});
if (auditErr) console.warn("Audit log insert warning:", auditErr.message);

console.log(`\nDone. ${rows.length} Juz Amma ayahs written as '${STATUS}'.`);
