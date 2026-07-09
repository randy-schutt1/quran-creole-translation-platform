// scripts/reconcile-current.mjs
//
// Reconciles segments where the two "current translation" sources of truth have
// drifted apart:
//   - translation_versions.is_current   (workbench / version history read this)
//   - translation_current.current_*      (reader / book / progress read this)
//
// Unlike repair-current-flags.mjs (which blindly trusts translation_current and
// can DEMOTE the imam's human_edit back to a stale AI draft), this picks the
// version that best represents the reviewer's intent and then promotes it
// through set_current_translation_version() so BOTH sources move together.
//
// Resolution rule per segment (see lib/db/segment.ts, which mirrors it):
//   1. If a human_edit is flagged is_current -> that wins (imam's deliberate text;
//      the denorm just never caught up).
//   2. Else the version translation_current points at wins (recovers approved
//      ayat whose is_current flag was wiped).
//   3. Else whatever single row is flagged is_current.
// The segment's existing status (from translation_current, else the segment) is
// preserved.
//
// Dry-run by default. Pass --write to apply.
//
// Usage:
//   node scripts/reconcile-current.mjs            (report only)
//   node scripts/reconcile-current.mjs --write    (apply via RPC)

import { serviceClient } from "./_supabase.mjs";

const WRITE = process.argv.includes("--write");
const svc = serviceClient();

// Page through every translation_current row (the reader's source of truth).
const rows = [];
for (let from = 0; ; from += 1000) {
  const { data, error } = await svc
    .from("translation_current")
    .select("segment_id, current_version_id, status")
    .range(from, from + 999);
  if (error) throw error;
  rows.push(...(data ?? []));
  if (!data || data.length < 1000) break;
}

// Also catch segments that HAVE a flagged is_current but NO translation_current
// row at all (the reverse drift) — page translation_versions where is_current.
const flaggedNoDenorm = [];
{
  const denormSet = new Set(rows.map((r) => r.segment_id));
  for (let from = 0; ; from += 1000) {
    const { data, error } = await svc
      .from("translation_versions")
      .select("segment_id")
      .eq("is_current", true)
      .range(from, from + 999);
    if (error) throw error;
    for (const v of data ?? []) if (!denormSet.has(v.segment_id)) flaggedNoDenorm.push(v.segment_id);
    if (!data || data.length < 1000) break;
  }
}

async function locOf(segmentId) {
  const { data: seg } = await svc.from("segments").select("ayah_id, status").eq("id", segmentId).maybeSingle();
  if (!seg) return { loc: "?", segStatus: null };
  const { data: ay } = await svc.from("ayahs").select("surah_number, ayah_number").eq("id", seg.ayah_id).maybeSingle();
  return { loc: ay ? `${ay.surah_number}:${ay.ayah_number}` : "?", segStatus: seg.status };
}

const toFix = [];

for (const r of rows) {
  const { data: vers } = await svc
    .from("translation_versions")
    .select("id, version_number, is_current, source_type")
    .eq("segment_id", r.segment_id)
    .order("version_number");
  const flagged = vers.filter((v) => v.is_current);
  const okay = flagged.length === 1 && flagged[0].id === r.current_version_id;
  if (okay) continue;

  const humanFlagged = flagged.find((v) => v.source_type === "human_edit");
  const denomVer = vers.find((v) => v.id === r.current_version_id);
  const winner = humanFlagged ?? denomVer ?? flagged[0] ?? null;
  if (!winner) continue; // denorm points at a missing version and nothing flagged — skip, needs a human

  // Status to preserve: segments.status, NOT translation_current.status.
  // Review-queue approvals historically updated only segments.status, so the
  // denorm copy can be stale ("in_review") on an approved verse — passing the
  // stale value to the RPC would overwrite segments.status and UN-APPROVE it.
  const { data: segRow } = await svc.from("segments").select("status").eq("id", r.segment_id).maybeSingle();
  const status = segRow?.status ?? r.status ?? "in_review";
  toFix.push({ segmentId: r.segment_id, winner, status, vers, flagged, denorm: r.current_version_id });
}

console.log(`translation_current rows scanned: ${rows.length}`);
console.log(`flagged-but-no-denorm segments: ${flaggedNoDenorm.length}`);
console.log(`segments needing reconciliation: ${toFix.length}\n`);

for (const f of toFix) {
  const { loc } = await locOf(f.segmentId);
  const flaggedStr = f.flagged.map((v) => `v${v.version_number}(${v.source_type})`).join(",") || "NONE";
  const denomVer = f.vers.find((v) => v.id === f.denorm);
  console.log(
    `${loc.padEnd(8)} denorm->v${denomVer?.version_number}(${denomVer?.source_type}) | is_current=${flaggedStr} | => promote v${f.winner.version_number}(${f.winner.source_type}) status=${f.status}`,
  );
}
if (flaggedNoDenorm.length) {
  console.log(`\nflagged-but-no-denorm (will backfill translation_current):`);
  for (const segId of flaggedNoDenorm) {
    const { loc } = await locOf(segId);
    console.log(`  ${loc}  seg=${segId.slice(0, 8)}`);
  }
}

if (!WRITE) {
  console.log(`\nDRY RUN — nothing written. Re-run with --write to reconcile ${toFix.length + flaggedNoDenorm.length} segment(s).`);
  process.exit(0);
}

// NOTE: the deployed set_current_translation_version RPC maintains the
// translation_current denorm + segment status but does NOT reliably set the
// is_current flag (see log.md). So set the flag directly here, then call the
// RPC for the denorm — belt and suspenders.
async function promote(segmentId, versionId, status) {
  await svc.from("translation_versions").update({ is_current: false })
    .eq("segment_id", segmentId).eq("is_current", true).neq("id", versionId);
  const { error: flagErr } = await svc.from("translation_versions").update({ is_current: true }).eq("id", versionId);
  if (flagErr) return flagErr;
  const { error: rpcErr } = await svc.rpc("set_current_translation_version", {
    p_segment_id: segmentId, p_version_id: versionId, p_status: status, p_updated_by: null,
  });
  return rpcErr ?? null;
}

let fixed = 0;
for (const f of toFix) {
  const error = await promote(f.segmentId, f.winner.id, f.status);
  if (error) { console.error(`  ${f.segmentId} FAIL: ${error.message}`); continue; }
  fixed++;
}
// Backfill denorm for flagged-but-no-denorm segments.
for (const segId of flaggedNoDenorm) {
  const { data: fl } = await svc
    .from("translation_versions")
    .select("id")
    .eq("segment_id", segId)
    .eq("is_current", true)
    .maybeSingle();
  const { data: seg } = await svc.from("segments").select("status").eq("id", segId).maybeSingle();
  if (!fl) continue;
  const error = await promote(segId, fl.id, seg?.status ?? "in_review");
  if (error) { console.error(`  ${segId} BACKFILL FAIL: ${error.message}`); continue; }
  fixed++;
}
console.log(`\nReconciled ${fixed}/${toFix.length + flaggedNoDenorm.length} segment(s).`);
process.exit(0);
