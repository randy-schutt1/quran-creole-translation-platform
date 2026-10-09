// scripts/apply-draft-edits.mjs
//
// Applies a REVIEWED list of exact find→replace edits to the AI DRAFT files in
// scripts/data/translations/surah-0NN*.json — the source of truth for drafts the
// sheikh has not reached yet. Companion to apply-text-edits.mjs, which edits
// APPROVED verses in the database. Same edit-file shape, same matching rules:
//
//   {
//     "batch": "2026-09-26-drafts-names",
//     "reason": "one line, passed on to the loader's change_reason",
//     "minSurah": 13,                 // floor — must be ABOVE the surah the sheikh is in
//     "maxSurah": 28,
//     "edits": [
//       { "ref": "24:22", "find": "se Sila ki Padonnen, ki Gen Mizèrikòd", "replace": "Padonè, Plen Mizèrikòd",
//         "rule": "C4 divine Names", "word": false, "all": false, "note": "optional Creole text appended to the translator note" }
//     ]
//   }
//   - `"dir": "final"` targets scripts/data/final/ instead — the Juz Amma (78–114) drafts, which were
//     imported current with status `awaiting_review` (import-juz-amma.mjs) and are kept in sync there.
//   - `setNote` (optional, per edit) REPLACES the translator note instead of appending `note` — for a note
//     the edit makes wrong (e.g. one that still recommends the old wording).
//   - `find` is literal. `word: true` requires a Unicode word edge on both sides
//     (never JS \b — ASCII-only, see audit-surah.mjs). Without `all`, `find` must
//     occur EXACTLY once in the verse or the edit is skipped and reported.
//   - Edits for one ref apply in file order, each to the output of the last.
//
// SAFETY: dry-run by default — prints every before→after, writes nothing.
// `--write` rewrites only the touched draft files, editing the one ayah's string
// in place so the file's formatting is kept (no reserialization). Before anything
// is written, every touched verse is checked against the database:
//   - surah within [minSurah, maxSurah]
//   - segment still `ai_drafted` (or `awaiting_review` with `"dir": "final"`) — never approved / final_locked / in review
//   - no version other than ai_generated exists (the sheikh has not saved on it)
//   - the file text equals the latest ai_generated version (file and DB in sync)
// A verse that fails any check is refused, never forced.
//
// Then load each touched file (prints the commands):
//   node scripts/load-creole-drafts.mjs <file> --reason "<batch>"
//
// Usage:
//   node scripts/apply-draft-edits.mjs --file scripts/data/consistency/X.json
//   node scripts/apply-draft-edits.mjs --file … --write
//   node scripts/apply-draft-edits.mjs --file … --only 24:22,26:9

import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { serviceClient, ROOT } from "./_supabase.mjs";

const argv = process.argv.slice(2);
const opt = (name) => {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? null : argv[i + 1];
};
const WRITE = argv.includes("--write");
const FILE = opt("file");
const ONLY = opt("only") ? new Set(opt("only").split(",").map((s) => s.trim())) : null;
if (!FILE) {
  console.error("Usage: node scripts/apply-draft-edits.mjs --file <edits.json> [--write] [--only 24:22,26:9]");
  process.exit(1);
}

const spec = JSON.parse(readFileSync(FILE, "utf8"));
const MIN = Number(spec.minSurah);
const MAX = Number(spec.maxSurah);
if (!Number.isInteger(MIN) || !Number.isInteger(MAX) || MIN < 1 || MAX < MIN) {
  console.error("Edit file must set integer minSurah ≤ maxSurah (minSurah above the surah the sheikh is in).");
  process.exit(1);
}

const LB = "(?<![\\p{L}\\p{M}\\p{N}])";
const RB = "(?![\\p{L}\\p{M}\\p{N}])";
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function applyOne(text, e) {
  if (e.find == null) return { text, status: e.setNote != null || e.note ? "ok" : "no-match" }; // note-only edit
  const re = new RegExp(e.word ? `${LB}${esc(e.find)}${RB}` : esc(e.find), "gu");
  const n = (text.match(re) ?? []).length;
  if (n === 0) return { text, status: "no-match" };
  if (n > 1 && !e.all) return { text, status: `ambiguous (${n} matches)` };
  return { text: text.replace(re, () => e.replace), status: "ok", n };
}

// ref → { file, doc, ayah } for every draft file in range
if (spec.dir && spec.dir !== "translations" && spec.dir !== "final") {
  console.error(`Edit file "dir" must be "translations" (default) or "final".`);
  process.exit(1);
}
const DIR = join(ROOT, "scripts/data", spec.dir ?? "translations");
// final/ holds the Juz Amma drafts, imported as `awaiting_review`; still pre-sheikh while every version is AI.
const EDITABLE = spec.dir === "final" ? new Set(["ai_drafted", "awaiting_review"]) : new Set(["ai_drafted"]);
const drafts = new Map();
for (const f of readdirSync(DIR).filter((f) => /^surah-\d{3}\..*json$|^surah-\d{3}\.json$/.test(f))) {
  const s = Number(f.slice(6, 9));
  if (s < MIN || s > MAX) continue;
  const path = join(DIR, f);
  const doc = JSON.parse(readFileSync(path, "utf8"));
  for (const a of doc.ayahs ?? []) drafts.set(`${doc.surah_number}:${a.ayah_number}`, { path, ayah: a });
}

// Locate the `"creole": "…"` value belonging to ayah N inside the raw file text.
function locateCreole(raw, ayahNumber) {
  const head = new RegExp(`"ayah_number"\\s*:\\s*${ayahNumber}(?!\\d)`, "g");
  const m = head.exec(raw);
  if (!m) return null;
  const next = raw.indexOf('"ayah_number"', m.index + m[0].length);
  const end = next === -1 ? raw.length : next;
  const key = raw.indexOf('"creole"', m.index);
  if (key === -1 || key > end) return null;
  const valStart = raw.indexOf('"', raw.indexOf(":", key) + 1);
  let i = valStart + 1;
  while (i < raw.length && raw[i] !== '"') i += raw[i] === "\\" ? 2 : 1;
  return { start: valStart, stop: i + 1, blockStart: m.index, blockEnd: end };
}

async function main() {
  const byRef = new Map();
  for (const e of spec.edits) {
    if (ONLY && !ONLY.has(e.ref)) continue;
    if (!byRef.has(e.ref)) byRef.set(e.ref, []);
    byRef.get(e.ref).push(e);
  }

  const svc = serviceClient();
  const plans = [];
  const problems = [];

  for (const [ref, edits] of byRef) {
    const [s, a] = ref.split(":").map(Number);
    if (!(s >= MIN && s <= MAX)) {
      problems.push(`${ref}: surah ${s} outside ${MIN}–${MAX} — refused`);
      continue;
    }
    const d = drafts.get(ref);
    if (!d) {
      problems.push(`${ref}: no draft file entry`);
      continue;
    }

    const { data: ay } = await svc.from("ayahs").select("id").eq("surah_number", s).eq("ayah_number", a).maybeSingle();
    const { data: seg } = ay
      ? await svc.from("segments").select("id, status").eq("ayah_id", ay.id).eq("segment_number", 1).maybeSingle()
      : { data: null };
    if (!seg) {
      problems.push(`${ref}: no segment in DB`);
      continue;
    }
    if (!EDITABLE.has(seg.status)) {
      problems.push(`${ref}: segment is ${seg.status} — the sheikh is on it; refused`);
      continue;
    }
    const { data: vs } = await svc
      .from("translation_versions")
      .select("version_number, source_type, haitian_creole_text")
      .eq("segment_id", seg.id)
      .order("version_number", { ascending: true });
    if ((vs ?? []).some((v) => v.source_type !== "ai_generated")) {
      problems.push(`${ref}: has a non-AI version (the sheikh saved on it) — refused`);
      continue;
    }
    const latest = (vs ?? []).filter((v) => v.source_type === "ai_generated").pop();
    const fileText = String(d.ayah.creole ?? "").trim();
    if (latest && latest.haitian_creole_text.trim() !== fileText) {
      problems.push(`${ref}: draft file and DB differ — load the file first, then re-run`);
      continue;
    }

    let text = fileText;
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
    const notes = applied.map((e) => e.note).filter(Boolean);
    const setNote = applied.filter((e) => e.setNote != null).map((e) => e.setNote).pop() ?? null;
    if (text === fileText && !notes.length && setNote == null) continue;
    plans.push({ ref, path: d.path, ayahNumber: a, from: fileText, after: text, notes, setNote, oldNote: d.ayah.notes ?? null, applied });
  }

  console.log(`\n${spec.batch} — ${plans.length} draft verses to change, ${problems.length} problems`);
  for (const p of plans) {
    console.log(`\n  ${p.ref}  [${[...new Set(p.applied.map((e) => e.rule))].join("; ")}]`);
    console.log(`  OLD: ${p.from}`);
    console.log(`  NEW: ${p.after}`);
    if (p.setNote != null) console.log(`  =NOTE: ${p.setNote || "(cleared)"}  [was: ${p.oldNote || "—"}]`);
    for (const n of p.notes) console.log(`  +NOTE: ${n}`);
  }
  if (problems.length) {
    console.log(`\n── problems ──`);
    for (const x of problems) console.log(`  ${x}`);
  }

  if (!WRITE) {
    console.log(`\nDRY RUN — nothing written. Re-run with --write to update ${new Set(plans.map((p) => p.path)).size} draft files.`);
    return;
  }

  const byFile = new Map();
  for (const p of plans) {
    if (!byFile.has(p.path)) byFile.set(p.path, []);
    byFile.get(p.path).push(p);
  }
  for (const [path, ps] of byFile) {
    let raw = readFileSync(path, "utf8");
    for (const p of ps) {
      const loc = locateCreole(raw, p.ayahNumber);
      if (!loc || JSON.parse(raw.slice(loc.start, loc.stop)).trim() !== p.from) {
        console.error(`  ${p.ref}  could not locate its creole string in ${relative(ROOT, path)} — skipped`);
        continue;
      }
      raw = raw.slice(0, loc.start) + JSON.stringify(p.after) + raw.slice(loc.stop);
      if (p.notes.length || p.setNote != null) {
        const newNote = [p.setNote != null ? p.setNote : p.oldNote, ...p.notes].filter(Boolean).join(" ");
        const at = locateCreole(raw, p.ayahNumber);
        const noteKey = raw.slice(at.blockStart, at.blockEnd).search(/"notes"\s*:/);
        if (noteKey === -1) {
          raw = raw.slice(0, at.stop) + `, "notes": ${JSON.stringify(newNote)}` + raw.slice(at.stop);
        } else {
          const abs = at.blockStart + noteKey;
          const vStart = raw.indexOf('"', raw.indexOf(":", abs) + 1);
          let i = vStart + 1;
          while (i < raw.length && raw[i] !== '"') i += raw[i] === "\\" ? 2 : 1;
          raw = raw.slice(0, vStart) + JSON.stringify(newNote) + raw.slice(i + 1);
        }
      }
    }
    JSON.parse(raw); // must still be valid JSON
    writeFileSync(path, raw);
    console.log(`  wrote ${relative(ROOT, path)} (${ps.length} verses)`);
  }
  if (spec.dir === "final") {
    // Juz Amma segments already have a CURRENT ai_generated version (awaiting_review). load-creole-drafts.mjs
    // writes non-current versions, so the reader would keep the old text — the revision must be promoted
    // through set_current_translation_version with status awaiting_review instead.
    console.log(`\nNOT loaded. Do not use load-creole-drafts.mjs for final/ (it leaves the old text current).`);
    return;
  }
  console.log(`\nNow load the touched files:`);
  for (const path of byFile.keys()) console.log(`  node scripts/load-creole-drafts.mjs ${relative(ROOT, path)} --reason "${spec.batch}"`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
