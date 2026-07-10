// scripts/restore-imam-edits.mjs
//
// Recovery tool for the "Accept & Approve reverted my edit" bug (2026-07-09
// triage): the workbench showed Accept & Approve after the imam saved an
// edit, and promoteAIDraftToReview promoted the LATEST AI DRAFT over the
// imam's newer human_edit — reverting the verse to the original AI text.
// The imam's text was never lost (append-only): it is still a version row,
// just no longer current.
//
// This script finds every segment where:
//   - the CURRENT version (is_current flag, cross-checked against the
//     translation_current denorm) is ai_generated, AND
//   - a NEWER human_edit version exists (higher version_number),
// prints the full before→after diff plus the audit trail for the segment,
// and with --write promotes the newest human_edit back to current
// (explicit flag demote/promote + the RPC so BOTH sources of truth move
// together), preserving the segment's existing status.
//
// Dry-run by default — REVIEW THE DIFF WITH THE IMAM before --write.
//
// Usage:
//   node scripts/restore-imam-edits.mjs                    (report only)
//   node scripts/restore-imam-edits.mjs --surah 3          (limit to one surah)
//   node scripts/restore-imam-edits.mjs --write            (apply)

import { serviceClient } from "./_supabase.mjs";

const WRITE = process.argv.includes("--write");
const surahArgIdx = process.argv.indexOf("--surah");
const SURAH_FILTER = surahArgIdx !== -1 ? Number(process.argv[surahArgIdx + 1]) : null;
const svc = serviceClient();

// Page through all current pointers (denorm) — the corpus is > 1000 rows.
const denorm = [];
for (let from = 0; ; from += 1000) {
  const { data, error } = await svc
    .from("translation_current")
    .select("segment_id, current_version_id, status")
    .order("segment_id")
    .range(from, from + 999);
  if (error) throw error;
  denorm.push(...(data ?? []));
  if (!data || data.length < 1000) break;
}

const candidates = [];
for (const d of denorm) {
  const { data: vers, error } = await svc
    .from("translation_versions")
    .select("id, version_number, source_type, haitian_creole_text, is_current, created_at")
    .eq("segment_id", d.segment_id)
    .order("version_number");
  if (error) throw error;

  // Resolve current the same way the app does: flag first, else denorm pointer.
  const flagged = vers.find((v) => v.is_current);
  const cur = flagged ?? vers.find((v) => v.id === d.current_version_id);
  if (!cur || cur.source_type !== "ai_generated") continue;

  // Newest human_edit that is NEWER than the current AI version.
  const newerHuman = [...vers]
    .reverse()
    .find((v) => v.source_type === "human_edit" && v.version_number > cur.version_number);
  if (!newerHuman) continue;

  const { data: seg } = await svc
    .from("segments")
    .select("id, ayah_id, status")
    .eq("id", d.segment_id)
    .maybeSingle();
  if (!seg) continue;
  const { data: ay } = await svc
    .from("ayahs")
    .select("surah_number, ayah_number")
    .eq("id", seg.ayah_id)
    .maybeSingle();
  if (SURAH_FILTER && ay?.surah_number !== SURAH_FILTER) continue;

  candidates.push({
    segmentId: d.segment_id,
    loc: ay ? `${ay.surah_number}:${ay.ayah_number}` : "?",
    segStatus: seg.status,
    cur,
    newerHuman,
  });
}

console.log(`Segments where an AI draft is current but a NEWER human_edit exists: ${candidates.length}\n`);

for (const c of candidates) {
  // Audit trail for context (was this the accept-after-edit sequence?)
  const { data: audits } = await svc
    .from("audit_logs")
    .select("action, created_at, metadata")
    .eq("object_id", c.segmentId)
    .order("created_at", { ascending: false })
    .limit(6);
  console.log(`──── ${c.loc}  (segment ${c.segmentId.slice(0, 8)}, status=${c.segStatus}) ────`);
  console.log(`  CURRENT  v${c.cur.version_number} (ai_generated, ${c.cur.created_at}):`);
  console.log(`    ${c.cur.haitian_creole_text}`);
  console.log(`  IMAM     v${c.newerHuman.version_number} (human_edit, ${c.newerHuman.created_at}):`);
  console.log(`    ${c.newerHuman.haitian_creole_text}`);
  console.log(`  audit: ${(audits ?? []).map((a) => `${a.action}@${a.created_at.slice(0, 16)}`).join(" ← ")}\n`);
}

if (!WRITE) {
  console.log(candidates.length
    ? `DRY RUN — nothing written. Review the diff with the imam, then re-run with --write to restore ${candidates.length} verse(s) to the imam's edit.`
    : `DRY RUN — nothing to restore.`);
  process.exit(0);
}

let fixed = 0, failed = 0;
for (const c of candidates) {
  // Explicit flag demote/promote (immune to RPC drift), then the RPC keeps
  // the translation_current denorm + segments.status in lockstep. Preserve
  // the segment's existing status (the imam had approved his edit).
  await svc.from("translation_versions").update({ is_current: false })
    .eq("segment_id", c.segmentId).eq("is_current", true).neq("id", c.newerHuman.id);
  const { error: flagErr } = await svc.from("translation_versions")
    .update({ is_current: true }).eq("id", c.newerHuman.id);
  if (flagErr) { console.error(`  ${c.loc} FLAG FAIL: ${flagErr.message}`); failed++; continue; }
  const { error: rpcErr } = await svc.rpc("set_current_translation_version", {
    p_segment_id: c.segmentId, p_version_id: c.newerHuman.id,
    p_status: c.segStatus ?? "approved", p_updated_by: null,
  });
  if (rpcErr) { console.error(`  ${c.loc} RPC FAIL: ${rpcErr.message}`); failed++; continue; }
  await svc.from("audit_logs").insert({
    actor_id: null, action: "restored_imam_edit_over_ai", object_type: "segment", object_id: c.segmentId,
    metadata: {
      loc: c.loc, fromVersion: c.cur.version_number, toVersion: c.newerHuman.version_number,
      by: "scripts/restore-imam-edits.mjs", reason: "accept-and-approve reverted a newer human_edit (2026-07-09 bug)",
    },
  });
  console.log(`  ${c.loc}  restored imam's v${c.newerHuman.version_number} over AI v${c.cur.version_number} (status=${c.segStatus})`);
  fixed++;
}
console.log(`\nRestored ${fixed}/${candidates.length} (${failed} failed).`);
process.exit(failed ? 2 : 0);
