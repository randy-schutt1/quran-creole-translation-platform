// scripts/load-creole-drafts.mjs
//
// Loads in-session (Claude Opus 4.8) Haitian Creole DRAFT translations and writes
// them as ai_generated translation_versions — same governance as the app's
// AI-draft pipeline:
//   - source_type = "ai_generated", is_current = FALSE, segment stays "ai_drafted"
//   - NEVER current, NEVER approved. The imam refines + approves.
//   - append-only: a new/changed draft becomes a new version; prior versions
//     (incl. the gpt-4.1-nano ones for 6-20) are preserved.
//   - REFUSES to touch a segment that is already approved/final_locked (e.g. 1-5).
//
// No external API is called — text is authored in-session, so $0 provider cost.
//
// Input: a JSON file in the project's standard shape (see TRANSLATION_GUIDE.md):
//   { "surah_number": 2, "ayahs": [ {ayah_number, arabic, creole, notes,
//                                    confidence, flag_for_imam}, ... ] }
//
// Usage: node scripts/load-creole-drafts.mjs scripts/data/translations/surah-002.partA.json
//          [--reason "2026-09-26-drafts-names"] [--model claude-opus-5-5]
//   --reason is appended to change_reason (e.g. the apply-draft-edits.mjs batch that revised the file);
//   --model records which in-session model authored/revised the text (default claude-opus-4-8).
// Idempotent: if the LATEST ai_generated version for an ayah is identical, skip.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { serviceClient } from "./_supabase.mjs";

const flagArg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? null : process.argv[i + 1];
};
const PROVIDER = "anthropic";
const MODEL = flagArg("model") ?? "claude-opus-4-8";
const REASON = flagArg("reason");
const PROMPT_VERSION = "translation-draft-opus-v1";

async function main() {
  const dataArg = process.argv[2];
  if (!dataArg) { console.error("Usage: node scripts/load-creole-drafts.mjs <file.json>"); process.exit(1); }
  const doc = JSON.parse(readFileSync(resolve(dataArg), "utf8"));
  const surah = doc.surah_number;
  const ayahs = (doc.ayahs ?? []).slice().sort((a, b) => a.ayah_number - b.ayah_number);
  if (!surah || ayahs.length === 0) { console.error("File needs surah_number and a non-empty ayahs[]."); process.exit(1); }

  const svc = serviceClient();
  console.log(`Loading ${ayahs.length} Opus drafts for surah ${surah} (${ayahs[0].ayah_number}-${ayahs[ayahs.length-1].ayah_number})\n`);

  let created = 0, skipped = 0, failed = 0;

  for (const a of ayahs) {
    const ayahNumber = a.ayah_number;
    const ref = `${surah}:${ayahNumber}`;
    const text = String(a.creole ?? "").trim();
    if (!text) { console.error(`  ${ref}  FAIL (empty creole)`); failed++; continue; }

    const { data: ayah } = await svc.from("ayahs")
      .select("id, surah_id, arabic_text")
      .eq("surah_number", surah).eq("ayah_number", ayahNumber).maybeSingle();
    if (!ayah) { console.error(`  ${ref}  FAIL (ayah not in DB)`); failed++; continue; }

    let segmentId, segStatus;
    const { data: seg } = await svc.from("segments").select("id, status")
      .eq("ayah_id", ayah.id).eq("segment_number", 1).maybeSingle();
    if (seg) { segmentId = seg.id; segStatus = seg.status; }
    else {
      const { data: newSeg, error: segErr } = await svc.from("segments").insert({
        surah_id: ayah.surah_id, ayah_id: ayah.id, segment_number: 1,
        arabic_segment_text: ayah.arabic_text, sort_order: ayahNumber, status: "ai_drafted",
      }).select("id, status").single();
      if (segErr || !newSeg) { console.error(`  ${ref}  FAIL (segment): ${segErr?.message}`); failed++; continue; }
      segmentId = newSeg.id; segStatus = newSeg.status;
    }

    if (segStatus === "approved" || segStatus === "final_locked") {
      console.log(`  ${ref}  SKIP (segment already ${segStatus})`); skipped++; continue;
    }

    const { data: latestAi } = await svc.from("translation_versions")
      .select("id, haitian_creole_text, translator_notes").eq("segment_id", segmentId).eq("source_type", "ai_generated")
      .order("version_number", { ascending: false }).limit(1).maybeSingle();
    if (latestAi && latestAi.haitian_creole_text.trim() === text) {
      // Text is unchanged, so no new version is warranted (append-only history
      // shouldn't grow for a note edit). But a refined translator_note SHOULD
      // still reach the imam — notes are guidance, not translation. The
      // append-only trigger permits updating translator_notes; it only blocks
      // text/version_number/segment_id/source_type/created_by/created_at.
      const noteParts = [];
      if (a.notes && String(a.notes).trim()) noteParts.push(String(a.notes).trim());
      if (a.flag_for_imam) noteParts.push("⚑ Make pou imam an egzamine vèsè sa a.");
      const desiredNote = noteParts.join(" | ") || null;
      if ((latestAi.translator_notes ?? null) !== desiredNote) {
        const { error: noteErr } = await svc.from("translation_versions")
          .update({ translator_notes: desiredNote }).eq("id", latestAi.id);
        if (noteErr) { console.error(`  ${ref}  NOTE FAIL: ${noteErr.message}`); failed++; continue; }
        console.log(`  ${ref}  NOTE UPDATED (text unchanged)`);
        skipped++; continue;
      }
      console.log(`  ${ref}  SKIP (identical draft already loaded)`); skipped++; continue;
    }

    const { data: maxRow } = await svc.from("translation_versions")
      .select("version_number").eq("segment_id", segmentId)
      .order("version_number", { ascending: false }).limit(1).maybeSingle();
    const versionNumber = (maxRow?.version_number ?? 0) + 1;

    const noteParts = [];
    if (a.notes && String(a.notes).trim()) noteParts.push(String(a.notes).trim());
    if (a.flag_for_imam) noteParts.push("⚑ Make pou imam an egzamine vèsè sa a.");
    const note = noteParts.join(" | ") || null;
    const confidence = typeof a.confidence === "number" ? Math.max(0, Math.min(1, a.confidence)) : 0.9;

    const { data: sug } = await svc.from("ai_suggestions").insert({
      segment_id: segmentId, suggestion_type: "translation_draft",
      provider: PROVIDER, model: MODEL, prompt_version: PROMPT_VERSION,
      input_payload: { arabic: ayah.arabic_text, authored: "in-session, no external API" },
      output_payload: { text }, suggested_text: text, confidence, status: "drafted",
    }).select("id").single();

    const { error: insErr } = await svc.from("translation_versions").insert({
      segment_id: segmentId, version_number: versionNumber, source_type: "ai_generated",
      haitian_creole_text: text, translator_notes: note,
      change_reason: `AI draft via ${PROVIDER}:${MODEL} (in-session, no API cost)${REASON ? ` — ${REASON}` : ""}`,
      ai_confidence: confidence, is_current: false,
    });
    if (insErr) { console.error(`  ${ref}  FAIL (version): ${insErr.message}`); failed++; continue; }

    await svc.from("audit_logs").insert({
      actor_id: null, action: "generated_ai_draft", object_type: "segment", object_id: segmentId,
      metadata: { surah, ayah: ayahNumber, suggestionId: sug?.id ?? null, versionNumber,
        provider: PROVIDER, model: MODEL, promptVersion: PROMPT_VERSION,
        flag_for_imam: Boolean(a.flag_for_imam), length: text.length,
        seededBy: "scripts/load-creole-drafts.mjs", reason: REASON },
    });

    console.log(`  ${ref}  OK  v${versionNumber}${a.flag_for_imam ? "  ⚑" : ""}`);
    created++;
  }

  console.log(`\nDone. Created ${created}, skipped ${skipped}, failed ${failed}.`);
  process.exit(failed > 0 ? 2 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
