// scripts/repair-current-flags.mjs
//
// Repairs a denorm/flag desync: enforces the invariant that the translation_versions
// row referenced by translation_current.current_version_id is the one (and only one)
// with is_current = true for that segment.
//
// This does NOT change any displayed text — translation_current.current_text (what
// the reader / book / surah-list show) is the source of truth; this only re-syncs
// the is_current flag that the per-ayah review/section workspace reads, so all views
// agree. Idempotent. Safe to re-run.
//
// Usage:
//   node scripts/repair-current-flags.mjs            (dry run — report only)
//   node scripts/repair-current-flags.mjs --write    (apply fixes)

import { serviceClient } from "./_supabase.mjs";

const WRITE = process.argv.includes("--write");
const svc = serviceClient();

// Page through every translation_current row.
const rows = [];
const PAGE = 1000;
for (let from = 0; ; from += PAGE) {
  const { data, error } = await svc
    .from("translation_current")
    .select("segment_id, current_version_id")
    .range(from, from + PAGE - 1);
  if (error) throw error;
  rows.push(...(data ?? []));
  if (!data || data.length < PAGE) break;
}

let okCount = 0, fixSegments = 0, missingPointer = 0, pointerMissingVersion = 0;
const toFix = [];

for (const r of rows) {
  if (!r.current_version_id) { missingPointer++; continue; }
  const { data: vers } = await svc
    .from("translation_versions")
    .select("id, is_current")
    .eq("segment_id", r.segment_id);
  const pointed = vers.find((v) => v.id === r.current_version_id);
  if (!pointed) { pointerMissingVersion++; continue; }
  const currentlyFlagged = vers.filter((v) => v.is_current).map((v) => v.id);
  const correct = currentlyFlagged.length === 1 && currentlyFlagged[0] === r.current_version_id;
  if (correct) { okCount++; continue; }
  toFix.push({ segment_id: r.segment_id, versionId: r.current_version_id, badFlags: currentlyFlagged });
}

console.log(`translation_current rows: ${rows.length}`);
console.log(`  already correct: ${okCount}`);
console.log(`  NEED FIX (flag desynced): ${toFix.length}`);
console.log(`  rows with null current_version_id: ${missingPointer}`);
console.log(`  pointer to non-existent version: ${pointerMissingVersion}`);

if (!WRITE) { console.log(`\nDry run. Re-run with --write to repair ${toFix.length} segment(s).`); process.exit(0); }

let fixed = 0;
for (const f of toFix) {
  // demote any wrongly-flagged current versions
  const { error: e1 } = await svc.from("translation_versions")
    .update({ is_current: false }).eq("segment_id", f.segment_id).eq("is_current", true).neq("id", f.versionId);
  // promote the denorm-referenced version
  const { error: e2 } = await svc.from("translation_versions")
    .update({ is_current: true }).eq("id", f.versionId);
  if (e1 || e2) { console.error(`  segment ${f.segment_id} FAIL: ${e1?.message || e2?.message}`); continue; }
  fixed++;
}
console.log(`\nRepaired ${fixed}/${toFix.length} segments.`);
process.exit(0);
