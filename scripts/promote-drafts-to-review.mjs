// scripts/promote-drafts-to-review.mjs
//
// Promotes the latest ai_generated draft of each ayah in a range to be the
// CURRENT version with status "in_review" — so it shows up as the working
// translation in the reader / surah workspace for the imam to refine.
// NOT approved. Uses the same set_current_translation_version RPC the app uses.
// Skips approved/final_locked segments (e.g. the imam's Baqarah 1-5).
//
// Usage: node scripts/promote-drafts-to-review.mjs <surah> <from> <to>

import { serviceClient } from "./_supabase.mjs";

const [s, f, t] = process.argv.slice(2).map(Number);
if (!s || !f || !t) { console.error("Usage: node scripts/promote-drafts-to-review.mjs <surah> <from> <to>"); process.exit(1); }
const svc = serviceClient();

const { data: ayahs } = await svc.from("ayahs").select("id, ayah_number")
  .eq("surah_number", s).gte("ayah_number", f).lte("ayah_number", t).order("ayah_number");

let promoted = 0, skipped = 0, failed = 0;
for (const a of ayahs) {
  const ref = `${s}:${a.ayah_number}`;
  const { data: seg } = await svc.from("segments").select("id, status").eq("ayah_id", a.id).eq("segment_number", 1).maybeSingle();
  if (!seg) { console.log(`  ${ref}  SKIP (no segment)`); skipped++; continue; }
  if (seg.status === "approved" || seg.status === "final_locked") { console.log(`  ${ref}  SKIP (${seg.status})`); skipped++; continue; }

  const { data: ver } = await svc.from("translation_versions")
    .select("id, version_number").eq("segment_id", seg.id).eq("source_type", "ai_generated")
    .order("version_number", { ascending: false }).limit(1).maybeSingle();
  if (!ver) { console.log(`  ${ref}  SKIP (no ai draft)`); skipped++; continue; }

  const { error } = await svc.rpc("set_current_translation_version", {
    p_segment_id: seg.id, p_version_id: ver.id, p_status: "in_review", p_updated_by: null,
  });
  if (error) { console.error(`  ${ref}  FAIL: ${error.message}`); failed++; continue; }
  console.log(`  ${ref}  -> current (v${ver.version_number}, in_review)`);
  promoted++;
}
console.log(`\nDone. Promoted ${promoted}, skipped ${skipped}, failed ${failed}.`);
process.exit(failed ? 2 : 0);
