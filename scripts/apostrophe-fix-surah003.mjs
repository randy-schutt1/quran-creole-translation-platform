// scripts/apostrophe-fix-surah003.mjs
//
// Applies the sheikh's 2026-06-28 orthography update to the Al-Imran (surah 3)
// in-session drafts: pronoun/particle proclitic contractions take an apostrophe
// (n'ap, l'ap, m'ap, k'ap, t'ap, y'ap, w'ap, s'ap). The negative "pa" stays
// SPACED ("p ap"), and the deictic "-a" stays spaced ("tè a") — unchanged.
//
// Touches BOTH the source JSON files (scripts/data/translations/surah-003.part*.json)
// and the ai_generated draft rows in the DB. DB changes are APPEND-ONLY: each
// fix is a NEW translation_versions row (the trg_translation_versions_append_only
// trigger blocks in-place text UPDATEs — an earlier version of this script tried
// that and every row failed). The new row is NOT promoted (drafts aren't current),
// so nothing the imam approved can be affected; segments that are approved /
// final_locked or whose latest AI draft is already current are skipped and
// reported.
//
// JSON files are rewritten ONLY after every DB write succeeded, so the source
// files and the DB can't silently diverge.
//
// Dry-run by default (prints diff, writes nothing). Pass --commit to write.

import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { serviceClient, ROOT } from "./_supabase.mjs";

const COMMIT = process.argv.includes("--commit");
const DIR = join(ROOT, "scripts", "data", "translations");

// proclitic pronoun/particle + " ap" -> "'ap". Single letters n l m k t y w s
// (NOT p: the negative "p ap" stays spaced). Case-insensitive on the letter.
function apostrophize(t) {
  return t.replace(/\b([nlmktywsNLMKTYWS]) ap\b/g, "$1'ap");
}

function collectFileUpdates() {
  const files = readdirSync(DIR).filter((f) => /^surah-003\.part[A-J]\.json$/.test(f)).sort();
  let changedAyat = 0, totalReplacements = 0;
  const updates = []; // {ayah, before, after}
  const docs = [];    // {path, doc, changed}

  for (const f of files) {
    const path = join(DIR, f);
    const doc = JSON.parse(readFileSync(path, "utf8"));
    let fileChanged = false;
    for (const a of doc.ayahs) {
      const before = a.creole;
      const after = apostrophize(before);
      if (before !== after) {
        const n = (before.match(/\b[nlmktywsNLMKTYWS] ap\b/g) || []).length;
        totalReplacements += n;
        changedAyat++;
        updates.push({ ayah: a.ayah_number, before, after });
        a.creole = after;
        fileChanged = true;
      }
    }
    docs.push({ path, doc, changed: fileChanged });
  }
  return { updates, docs, changedAyat, totalReplacements };
}

async function commitDb(svc, updates) {
  let ok = 0, skipped = 0, failed = 0;
  for (const u of updates) {
    const ref = `3:${u.ayah}`;
    const { data: ay } = await svc.from("ayahs").select("id").eq("surah_number", 3).eq("ayah_number", u.ayah).maybeSingle();
    if (!ay) { console.log(`  ${ref}  SKIP (ayah not in DB)`); skipped++; continue; }
    const { data: seg } = await svc.from("segments").select("id, status").eq("ayah_id", ay.id).eq("segment_number", 1).maybeSingle();
    if (!seg) { console.log(`  ${ref}  SKIP (no segment/draft in DB yet)`); skipped++; continue; }
    if (seg.status === "approved" || seg.status === "final_locked") {
      console.log(`  ${ref}  SKIP (segment ${seg.status} — not touching approved work)`);
      skipped++; continue;
    }

    const { data: v } = await svc.from("translation_versions")
      .select("id, version_number, haitian_creole_text, is_current")
      .eq("segment_id", seg.id).eq("source_type", "ai_generated")
      .order("version_number", { ascending: false }).limit(1).maybeSingle();
    if (!v) { console.log(`  ${ref}  SKIP (no ai_generated version)`); skipped++; continue; }
    if (v.is_current) {
      console.log(`  ${ref}  SKIP (latest AI draft is CURRENT — fix via the workbench, not a script)`);
      skipped++; continue;
    }

    // Apply the rule to the DB text itself (it may have drifted from the JSON).
    const after = apostrophize(v.haitian_creole_text);
    if (after === v.haitian_creole_text) { ok++; continue; } // already conforms

    // Append-only: new version row, NOT promoted. Latest-AI-draft readers
    // (workbench, promote scripts) pick it up by version_number.
    const { data: maxRow } = await svc.from("translation_versions")
      .select("version_number").eq("segment_id", seg.id)
      .order("version_number", { ascending: false }).limit(1).maybeSingle();
    const nextVer = (maxRow?.version_number ?? v.version_number) + 1;
    const { error } = await svc.from("translation_versions").insert({
      segment_id: seg.id, version_number: nextVer, source_type: "ai_generated",
      haitian_creole_text: after, is_current: false,
      change_reason: "Apostrophe orthography update (n'ap/l'ap/... contractions) — sheikh decision 2026-06-28",
    });
    if (error) { console.error(`  ${ref}  FAIL: ${error.message}`); failed++; continue; }

    await svc.from("audit_logs").insert({
      actor_id: null, action: "apostrophe_fix_draft", object_type: "segment", object_id: seg.id,
      metadata: { surah: 3, ayah: u.ayah, fromVersion: v.version_number, toVersion: nextVer, by: "scripts/apostrophe-fix-surah003.mjs" },
    });
    ok++;
  }
  return { ok, skipped, failed };
}

async function main() {
  const { updates, docs, changedAyat, totalReplacements } = collectFileUpdates();

  // show a sample of the diff
  console.log(`Ayat changed: ${changedAyat} | total "X ap"->"X'ap" replacements: ${totalReplacements}\n`);
  for (const u of updates.slice(0, 6)) {
    console.log(`3:${u.ayah}`);
    console.log(`  - ${u.before.slice(0, 120)}`);
    console.log(`  + ${u.after.slice(0, 120)}\n`);
  }
  if (updates.length > 6) console.log(`... and ${updates.length - 6} more ayat\n`);

  if (!COMMIT) { console.log("DRY RUN — no files or DB rows written. Re-run with --commit."); return; }

  // 1) DB first (append-only new versions).
  const svc = serviceClient();
  const { ok, skipped, failed } = await commitDb(svc, updates);
  console.log(`\nDB: ${ok} draft(s) appended/conforming, ${skipped} skipped, ${failed} failed.`);

  // 2) JSON files only after a fully clean DB pass — otherwise the source
  //    files and the DB diverge silently.
  if (failed > 0) {
    console.error("JSON files NOT rewritten (DB pass had failures). Fix and re-run.");
    process.exit(2);
  }
  for (const d of docs) {
    if (d.changed) writeFileSync(d.path, JSON.stringify(d.doc, null, 2) + "\n");
  }
  console.log("JSON files rewritten.");
}

await main();
