// scripts/apply-text-edits.mjs
//
// Applies a REVIEWED list of exact find→replace edits to APPROVED segments.
// Used for corpus-wide consistency passes and for applying audit notes that
// Randy / the sheikh have accepted. Every edit is data, written out in a JSON
// file that is committed to the repo, so the change set is reviewable and
// reproducible (no regex improvisation at apply time).
//
// Edit file shape (scripts/data/consistency/*.json):
//   {
//     "batch": "2026-09-25-orthography",
//     "reason": "one line recorded in change_reason + audit_logs",
//     "maxSurah": 11,                       // hard ceiling — never touch the surah the sheikh is in
//     "edits": [
//       { "ref": "2:49", "find": "tap", "replace": "t'ap", "word": true, "all": true,
//         "rule": "D2 t'ap", "resolves": "<ayah_annotations.id>" }
//     ]
//   }
//   - `find` is matched literally. `word: true` requires a Unicode word edge on
//     both sides (never JS \b — it is ASCII-only, see audit-surah.mjs).
//   - Without `all`, `find` must occur EXACTLY once in the verse, otherwise the
//     edit is skipped and reported (ambiguous). With `all`, every occurrence.
//   - Edits for one ref apply in file order, each to the output of the last.
//   - `resolves` marks that reader annotation resolved once the verse is written.
//
// SAFETY: dry-run by default; prints every before→after and writes NOTHING.
// `--commit` writes each changed verse as ONE new append-only human_edit version,
// promoted through set_current_translation_version (both current-text tables stay
// in lockstep), plus an audit_logs row. Only approved/final_locked segments, and
// only surahs ≤ maxSurah, are eligible. An edit whose `find` no longer matches
// (the verse changed since review) is skipped, never forced.
//
// Usage:
//   node scripts/apply-text-edits.mjs --file scripts/data/consistency/X.json
//   node scripts/apply-text-edits.mjs --file … --commit
//   node scripts/apply-text-edits.mjs --file … --only 2:49,3:17

import { readFileSync } from "node:fs";
import { serviceClient } from "./_supabase.mjs";

const argv = process.argv.slice(2);
const opt = (name) => {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? null : argv[i + 1];
};
const COMMIT = argv.includes("--commit");
const FILE = opt("file");
const ONLY = opt("only") ? new Set(opt("only").split(",").map((s) => s.trim())) : null;
if (!FILE) {
  console.error("Usage: node scripts/apply-text-edits.mjs --file <edits.json> [--commit] [--only 2:49,3:17]");
  process.exit(1);
}

const spec = JSON.parse(readFileSync(FILE, "utf8"));
const MAX_SURAH = Number(spec.maxSurah);
if (!Number.isInteger(MAX_SURAH) || MAX_SURAH < 1) {
  console.error("Edit file must set an integer maxSurah (the ceiling below the surah the sheikh is in).");
  process.exit(1);
}

const LB = "(?<![\\p{L}\\p{M}\\p{N}])";
const RB = "(?![\\p{L}\\p{M}\\p{N}])";
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function applyOne(text, e) {
  const re = new RegExp(e.word ? `${LB}${esc(e.find)}${RB}` : esc(e.find), "gu");
  const n = (text.match(re) ?? []).length;
  if (n === 0) return { text, status: "no-match" };
  if (n > 1 && !e.all) return { text, status: `ambiguous (${n} matches)` };
  return { text: text.replace(re, () => e.replace), status: "ok", n };
}

const byRef = new Map();
for (const e of spec.edits) {
  if (ONLY && !ONLY.has(e.ref)) continue;
  if (!byRef.has(e.ref)) byRef.set(e.ref, []);
  byRef.get(e.ref).push(e);
}

async function main() {
  const svc = serviceClient();
  const plans = [];
  const problems = [];

  for (const [ref, edits] of byRef) {
    const [s, a] = ref.split(":").map(Number);
    if (!(s >= 1 && s <= MAX_SURAH)) {
      problems.push(`${ref}: surah ${s} is above maxSurah ${MAX_SURAH} — refused`);
      continue;
    }
    const { data: ayah } = await svc.from("ayahs").select("id").eq("surah_number", s).eq("ayah_number", a).maybeSingle();
    const { data: seg } = ayah
      ? await svc.from("segments").select("id, status").eq("ayah_id", ayah.id).eq("segment_number", 1).maybeSingle()
      : { data: null };
    if (!seg) {
      problems.push(`${ref}: no segment`);
      continue;
    }
    if (seg.status !== "approved" && seg.status !== "final_locked") {
      problems.push(`${ref}: status ${seg.status} — only approved verses are edited here`);
      continue;
    }
    const { data: cur } = await svc
      .from("translation_versions")
      .select("id, version_number, haitian_creole_text")
      .eq("segment_id", seg.id)
      .eq("is_current", true)
      .maybeSingle();
    const { data: denorm } = await svc
      .from("translation_current")
      .select("current_version_id")
      .eq("segment_id", seg.id)
      .maybeSingle();
    if (!cur || !denorm || denorm.current_version_id !== cur.id) {
      problems.push(`${ref}: is_current / translation_current out of sync — fix structure first (repair-current-flags.mjs)`);
      continue;
    }

    let text = cur.haitian_creole_text;
    const applied = [];
    for (const e of edits) {
      const r = applyOne(text, e);
      if (r.status !== "ok") {
        problems.push(`${ref}: «${e.find}» → ${r.status} — skipped [${e.rule ?? ""}]`);
        continue;
      }
      text = r.text;
      applied.push(e);
    }
    if (!applied.length || text === cur.haitian_creole_text) continue;
    plans.push({ ref, segId: seg.id, status: seg.status, from: cur, after: text, applied });
  }

  console.log(`\n${spec.batch} — ${plans.length} verses to change, ${problems.length} problems`);
  for (const p of plans) {
    console.log(`\n  ${p.ref}  v${p.from.version_number}  [${[...new Set(p.applied.map((e) => e.rule))].join("; ")}]`);
    console.log(`  OLD: ${p.from.haitian_creole_text}`);
    console.log(`  NEW: ${p.after}`);
  }
  if (problems.length) {
    console.log(`\n── problems ──`);
    for (const x of problems) console.log(`  ${x}`);
  }

  if (!COMMIT) {
    console.log(`\nDRY RUN — nothing written. Re-run with --commit to write ${plans.length} new versions.`);
    return;
  }

  let ok = 0;
  for (const p of plans) {
    const rules = [...new Set(p.applied.map((e) => e.rule).filter(Boolean))];
    const nextVer = p.from.version_number + 1;
    const { data: inserted, error: insErr } = await svc
      .from("translation_versions")
      .insert({
        segment_id: p.segId,
        version_number: nextVer,
        source_type: "human_edit",
        haitian_creole_text: p.after,
        is_current: false,
        change_reason: `${spec.reason} (${rules.join("; ")}) — scripts/apply-text-edits.mjs ${spec.batch}`.slice(0, 1000),
      })
      .select("id")
      .single();
    if (insErr || !inserted) {
      console.error(`  ${p.ref}  INSERT FAIL: ${insErr?.message}`);
      continue;
    }
    // Flag explicitly, then let the RPC sync translation_current + segment status
    // (same sequence as audit-surah.mjs — the deployed RPC has skipped the flag before).
    await svc.from("translation_versions").update({ is_current: false }).eq("segment_id", p.segId).eq("is_current", true).neq("id", inserted.id);
    const { error: flagErr } = await svc.from("translation_versions").update({ is_current: true }).eq("id", inserted.id);
    if (flagErr) {
      console.error(`  ${p.ref}  FLAG FAIL: ${flagErr.message}`);
      continue;
    }
    const { error: rpcErr } = await svc.rpc("set_current_translation_version", {
      p_segment_id: p.segId,
      p_version_id: inserted.id,
      p_status: p.status,
      p_updated_by: null,
    });
    if (rpcErr) {
      console.error(`  ${p.ref}  RPC FAIL: ${rpcErr.message}`);
      continue;
    }
    await svc.from("audit_logs").insert({
      actor_id: null,
      action: "text_edit_applied",
      object_type: "segment",
      object_id: p.segId,
      metadata: { ref: p.ref, batch: spec.batch, fromVersion: p.from.version_number, toVersion: nextVer, rules, by: "scripts/apply-text-edits.mjs" },
    });
    for (const id of new Set(p.applied.map((e) => e.resolves).filter(Boolean))) {
      await svc
        .from("ayah_annotations")
        .update({ status: "resolved", resolved_by: `apply-text-edits ${spec.batch}`, resolved_at: new Date().toISOString() })
        .eq("id", id);
    }
    ok++;
    console.log(`  ${p.ref}  v${p.from.version_number}→v${nextVer}  OK`);
  }
  console.log(`\nDone — ${ok}/${plans.length} verses written.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
