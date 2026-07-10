// scripts/promote-drafts-to-review.mjs
//
// Promotes the latest ai_generated draft of each ayah in a range to be the
// CURRENT version with status "in_review" — so it shows up as the working
// translation in the reader / surah workspace for the imam to refine.
// NOT approved. Uses the same set_current_translation_version RPC the app uses.
//
// Safety rails:
//   - DRY-RUN by default; pass --write to apply (workspace convention:
//     every bulk script dry-runs first).
//   - Skips approved/final_locked segments (e.g. the imam's Baqarah 1-5).
//   - Skips any segment whose CURRENT version is a human_edit — promoting
//     the AI draft there would silently replace the imam's working text.
//     "Current" is resolved the same way the app does: the flagged version,
//     else the translation_current pointer.
//
// Usage: node scripts/promote-drafts-to-review.mjs <surah> <from> <to> [--write]

import { serviceClient } from "./_supabase.mjs";

const WRITE = process.argv.includes("--write");
const [s, f, t] = process.argv.slice(2).filter((a) => a !== "--write").map(Number);
if (!s || !f || !t) { console.error("Usage: node scripts/promote-drafts-to-review.mjs <surah> <from> <to> [--write]"); process.exit(1); }
const svc = serviceClient();

const { data: ayahs } = await svc.from("ayahs").select("id, ayah_number")
  .eq("surah_number", s).gte("ayah_number", f).lte("ayah_number", t).order("ayah_number");

let promoted = 0, skipped = 0, failed = 0;
for (const a of ayahs) {
  const ref = `${s}:${a.ayah_number}`;
  const { data: seg } = await svc.from("segments").select("id, status").eq("ayah_id", a.id).eq("segment_number", 1).maybeSingle();
  if (!seg) { console.log(`  ${ref}  SKIP (no segment)`); skipped++; continue; }
  if (seg.status === "approved" || seg.status === "final_locked") { console.log(`  ${ref}  SKIP (${seg.status})`); skipped++; continue; }

  // Resolve the segment's current version (flag first, else denorm pointer)
  // and refuse to demote a human edit.
  const [{ data: flagged }, { data: denorm }] = await Promise.all([
    svc.from("translation_versions").select("id, source_type").eq("segment_id", seg.id).eq("is_current", true).maybeSingle(),
    svc.from("translation_current").select("current_version_id").eq("segment_id", seg.id).maybeSingle(),
  ]);
  let currentSourceType = flagged?.source_type ?? null;
  if (!currentSourceType && denorm?.current_version_id) {
    const { data: denormVer } = await svc.from("translation_versions")
      .select("source_type").eq("id", denorm.current_version_id).maybeSingle();
    currentSourceType = denormVer?.source_type ?? null;
  }
  if (currentSourceType === "human_edit") {
    console.log(`  ${ref}  SKIP (current version is the imam's human_edit — not demoting)`);
    skipped++;
    continue;
  }

  const { data: ver } = await svc.from("translation_versions")
    .select("id, version_number").eq("segment_id", seg.id).eq("source_type", "ai_generated")
    .order("version_number", { ascending: false }).limit(1).maybeSingle();
  if (!ver) { console.log(`  ${ref}  SKIP (no ai draft)`); skipped++; continue; }

  if (!WRITE) {
    console.log(`  ${ref}  WOULD promote v${ver.version_number} (ai_generated) -> in_review`);
    promoted++;
    continue;
  }

  const { error } = await svc.rpc("set_current_translation_version", {
    p_segment_id: seg.id, p_version_id: ver.id, p_status: "in_review", p_updated_by: null,
  });
  if (error) { console.error(`  ${ref}  FAIL: ${error.message}`); failed++; continue; }
  console.log(`  ${ref}  -> current (v${ver.version_number}, in_review)`);
  promoted++;
}
console.log(WRITE
  ? `\nDone. Promoted ${promoted}, skipped ${skipped}, failed ${failed}.`
  : `\nDRY RUN — nothing written. Would promote ${promoted}, skip ${skipped}. Re-run with --write to apply.`);
process.exit(failed ? 2 : 0);
