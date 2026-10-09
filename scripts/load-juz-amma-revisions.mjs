// scripts/load-juz-amma-revisions.mjs
//
// Loads revised Juz Amma (78–114) drafts from scripts/data/final/surah-NNN.json into the DB.
//
// Why not load-creole-drafts.mjs: Juz Amma was imported (import-juz-amma.mjs) as ONE CURRENT
// ai_generated version per ayah with status `awaiting_review` — it already shows in the reader.
// load-creole-drafts writes NON-current versions, so the reader would keep the old text. Here a
// changed ayah gets a new append-only ai_generated version that is made current through
// set_current_translation_version with status `awaiting_review` (never approved), so
// translation_versions.is_current and translation_current move together.
//
// Per ayah (file vs DB):
//   - text differs       → new version v(n+1), promoted via the RPC (status stays awaiting_review)
//   - only note differs  → translator_notes updated on the current version (the append-only
//                          trigger allows notes; it blocks text/version/segment/source/author changes)
//   - same               → skipped (idempotent: re-running after a partial run resumes cleanly)
// Note composition: `notes` + "⚑ …" when flag_for_imam. The original import's "Revize: <review_note>"
// part is kept only while the import's v1 is still current (it described that version).
//
// REFUSES (never forces) an ayah whose segment is not `awaiting_review` (the sheikh has started it),
// that has any non-ai_generated version, or whose is_current / translation_current are out of sync.
//
// Dry-run by default: prints every before→after. Writes happen per ayah (each one is complete and
// logged before the next), so an interrupted --write loses nothing; just run it again.
//
// Usage:
//   node scripts/load-juz-amma-revisions.mjs                         # dry run, 78–114
//   node scripts/load-juz-amma-revisions.mjs --surah 112             # one surah
//   node scripts/load-juz-amma-revisions.mjs --only 81:29,95:1
//   node scripts/load-juz-amma-revisions.mjs --write --reason "2026-10-08-juz-amma" [--model claude-opus-5-5]

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { serviceClient, ROOT } from "./_supabase.mjs";

const argv = process.argv.slice(2);
const opt = (name) => {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? null : argv[i + 1];
};
const WRITE = argv.includes("--write");
const REASON = opt("reason");
const MODEL = opt("model") ?? "claude-opus-5-5";
const ONLY = opt("only") ? new Set(opt("only").split(",").map((s) => s.trim())) : null;
const SURAHS = opt("surah")
  ? [Number(opt("surah"))]
  : Array.from({ length: 37 }, (_, i) => 78 + i);
const STATUS = "awaiting_review";
const FLAG_MARK = "⚑ Make pou imam an egzamine vèsè sa a.";

if (SURAHS.some((s) => !(s >= 78 && s <= 114))) {
  console.error("Juz Amma only: --surah must be 78–114.");
  process.exit(1);
}
if (WRITE && !REASON) {
  console.error("--write needs --reason <batch> (recorded in change_reason and audit_logs).");
  process.exit(1);
}

const composeNote = (a, withReview) => {
  const parts = [];
  if (a.notes && String(a.notes).trim()) parts.push(String(a.notes).trim());
  if (withReview && a.review_note && String(a.review_note).trim()) parts.push(`Revize: ${String(a.review_note).trim()}`);
  if (a.flag_for_imam) parts.push(FLAG_MARK);
  return parts.join(" | ") || null;
};

async function planSurah(svc, s) {
  const path = join(ROOT, `scripts/data/final/surah-${String(s).padStart(3, "0")}.json`);
  if (!existsSync(path)) return { plans: [], problems: [`${s}: no file ${path}`] };
  const doc = JSON.parse(readFileSync(path, "utf8"));

  const { data: ayahs, error: aErr } = await svc.from("ayahs").select("id, ayah_number").eq("surah_number", s);
  if (aErr) throw aErr;
  const { data: segs, error: sErr } = await svc
    .from("segments").select("id, ayah_id, status").eq("segment_number", 1).in("ayah_id", ayahs.map((a) => a.id));
  if (sErr) throw sErr;
  const segIds = segs.map((g) => g.id);
  const { data: vers, error: vErr } = await svc
    .from("translation_versions")
    .select("id, segment_id, version_number, source_type, is_current, haitian_creole_text, translator_notes")
    .in("segment_id", segIds);
  if (vErr) throw vErr;
  const { data: curs, error: cErr } = await svc
    .from("translation_current").select("segment_id, current_version_id, current_text, status").in("segment_id", segIds);
  if (cErr) throw cErr;

  const plans = [];
  const problems = [];
  for (const a of doc.ayahs ?? []) {
    const ref = `${s}:${a.ayah_number}`;
    if (ONLY && !ONLY.has(ref)) continue;
    const ay = ayahs.find((x) => x.ayah_number === a.ayah_number);
    const seg = ay && segs.find((g) => g.ayah_id === ay.id);
    if (!seg) { problems.push(`${ref}: no segment in DB`); continue; }
    if (seg.status !== STATUS) { problems.push(`${ref}: segment is ${seg.status} — the sheikh has started it; refused`); continue; }
    const mine = vers.filter((v) => v.segment_id === seg.id).sort((x, y) => x.version_number - y.version_number);
    if (mine.some((v) => v.source_type !== "ai_generated")) { problems.push(`${ref}: has a non-AI version — refused`); continue; }
    const current = mine.filter((v) => v.is_current);
    const tc = curs.find((c) => c.segment_id === seg.id);
    if (current.length !== 1 || !tc || tc.current_version_id !== current[0].id || tc.current_text.trim() !== current[0].haitian_creole_text.trim()) {
      problems.push(`${ref}: is_current / translation_current out of sync — fix structure first (reconcile-current.mjs)`);
      continue;
    }
    const cur = current[0];
    const text = String(a.creole ?? "").trim();
    if (!text) { problems.push(`${ref}: empty creole in file`); continue; }
    const maxVer = mine.at(-1).version_number;

    if (text !== cur.haitian_creole_text.trim()) {
      plans.push({ kind: "text", ref, s, ayah: a, segId: seg.id, cur, nextVer: maxVer + 1, note: composeNote(a, false) });
    } else {
      const note = composeNote(a, cur.version_number === 1);
      if ((cur.translator_notes ?? null) !== note) plans.push({ kind: "note", ref, s, ayah: a, segId: seg.id, cur, note });
    }
  }
  return { plans, problems };
}

async function writeText(svc, p) {
  const confidence = typeof p.ayah.confidence === "number" ? Math.max(0, Math.min(1, p.ayah.confidence)) : 0.9;
  const text = String(p.ayah.creole).trim();
  const { data: sug } = await svc.from("ai_suggestions").insert({
    segment_id: p.segId, suggestion_type: "translation_draft",
    provider: "anthropic", model: MODEL, prompt_version: "translation-draft-opus-v1",
    input_payload: { authored: "in-session review, no external API", fromVersion: p.cur.version_number },
    output_payload: { text }, suggested_text: text, confidence, status: "drafted",
  }).select("id").single();

  const { data: inserted, error: insErr } = await svc.from("translation_versions").insert({
    segment_id: p.segId, version_number: p.nextVer, source_type: "ai_generated",
    haitian_creole_text: text, translator_notes: p.note, ai_confidence: confidence, is_current: false,
    change_reason: `AI draft revision via anthropic:${MODEL} (in-session, no API cost) — ${REASON} — scripts/load-juz-amma-revisions.mjs`.slice(0, 1000),
  }).select("id").single();
  if (insErr || !inserted) return `INSERT FAIL: ${insErr?.message}`;

  // Flag explicitly, then let the RPC sync translation_current + segment status (same sequence as
  // apply-text-edits.mjs — the deployed RPC has skipped the flag before). Roll the flags back if the RPC fails.
  await svc.from("translation_versions").update({ is_current: false }).eq("id", p.cur.id);
  const { error: flagErr } = await svc.from("translation_versions").update({ is_current: true }).eq("id", inserted.id);
  if (flagErr) {
    await svc.from("translation_versions").update({ is_current: true }).eq("id", p.cur.id);
    return `FLAG FAIL (rolled back): ${flagErr.message}`;
  }
  const { error: rpcErr } = await svc.rpc("set_current_translation_version", {
    p_segment_id: p.segId, p_version_id: inserted.id, p_status: STATUS, p_updated_by: null,
  });
  if (rpcErr) {
    await svc.from("translation_versions").update({ is_current: false }).eq("id", inserted.id);
    await svc.from("translation_versions").update({ is_current: true }).eq("id", p.cur.id);
    return `RPC FAIL (flags rolled back; new v${p.nextVer} kept as a non-current draft): ${rpcErr.message}`;
  }
  await svc.from("audit_logs").insert({
    actor_id: null, action: "juz_amma_draft_revised", object_type: "segment", object_id: p.segId,
    old_value: { version: p.cur.version_number, text: p.cur.haitian_creole_text },
    new_value: { version: p.nextVer, text },
    metadata: { ref: p.ref, reason: REASON, model: MODEL, suggestionId: sug?.id ?? null, status: STATUS,
      flag_for_imam: Boolean(p.ayah.flag_for_imam), by: "scripts/load-juz-amma-revisions.mjs" },
  });
  return null;
}

async function writeNote(svc, p) {
  const { error } = await svc.from("translation_versions").update({ translator_notes: p.note }).eq("id", p.cur.id);
  if (error) return `NOTE FAIL: ${error.message}`;
  await svc.from("audit_logs").insert({
    actor_id: null, action: "juz_amma_note_revised", object_type: "segment", object_id: p.segId,
    old_value: { translator_notes: p.cur.translator_notes }, new_value: { translator_notes: p.note },
    metadata: { ref: p.ref, reason: REASON, version: p.cur.version_number, by: "scripts/load-juz-amma-revisions.mjs" },
  });
  return null;
}

async function main() {
  const svc = serviceClient();
  const plans = [];
  const problems = [];
  for (const s of SURAHS) {
    const r = await planSurah(svc, s);
    plans.push(...r.plans);
    problems.push(...r.problems);
  }
  const texts = plans.filter((p) => p.kind === "text");
  const notes = plans.filter((p) => p.kind === "note");

  for (const p of plans) {
    if (p.kind === "text") {
      console.log(`\n  ${p.ref}  v${p.cur.version_number}→v${p.nextVer}${p.ayah.flag_for_imam ? "  ⚑" : ""}`);
      console.log(`  OLD: ${p.cur.haitian_creole_text}`);
      console.log(`  NEW: ${String(p.ayah.creole).trim()}`);
    } else {
      console.log(`\n  ${p.ref}  note only (v${p.cur.version_number})${p.ayah.flag_for_imam ? "  ⚑" : ""}`);
    }
    if ((p.cur.translator_notes ?? null) !== p.note) {
      console.log(`  NOTE was: ${p.cur.translator_notes ?? "—"}`);
      console.log(`  NOTE now: ${p.note ?? "—"}`);
    }
  }
  console.log(`\nSurahs ${SURAHS[0]}–${SURAHS.at(-1)}: ${texts.length} new versions, ${notes.length} note-only updates, ${problems.length} problems.`);
  if (problems.length) {
    console.log(`── problems ──`);
    for (const x of problems) console.log(`  ${x}`);
  }
  if (!WRITE) {
    console.log(`\nDRY RUN — nothing written. Re-run with --write --reason <batch>.`);
    return;
  }

  let ok = 0, failed = 0;
  for (const [i, p] of plans.entries()) {
    const err = p.kind === "text" ? await writeText(svc, p) : await writeNote(svc, p);
    if (err) { failed++; console.error(`  [${i + 1}/${plans.length}] ${p.ref}  ${err}`); continue; }
    ok++;
    console.log(`  [${i + 1}/${plans.length}] ${p.ref}  ${p.kind === "text" ? `v${p.nextVer} current (${STATUS})` : "note updated"}  ${new Date().toISOString()}`);
  }
  console.log(`\nDone — ${ok} written, ${failed} failed. Re-run to retry failures (completed ayat are skipped).`);
  console.log(`Then post the sheikh's flags: node scripts/post-audit-annotations.mjs --surah N --file scripts/data/audit-findings/surah-N.json --commit`);
  process.exit(failed ? 2 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
