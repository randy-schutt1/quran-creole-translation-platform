#!/usr/bin/env node
/**
 * Seeds the public demo with a slice of the real translation work.
 *
 * Deliberately NOT synthetic. Every other app's demo runs on invented data,
 * but inventing a rendering of the meanings of the Qur'an would be both
 * inappropriate and pointless — the workflow is the thing being demonstrated,
 * and it is only legible over real text that a real reviewer actually worked
 * on. So this loads a handful of surahs from the same sources the production
 * importers use (scripts/data/juz-amma-source.json + scripts/data/final/), and
 * the demo presents them read-only.
 *
 * What IS arranged for the demo: the review states. Each surah is seeded at a
 * different point in the pipeline — published, locked, approved, in review,
 * awaiting review, freshly drafted — so a visitor can see the whole workflow
 * on one screen instead of one uniform wall of "approved".
 *
 * Usage:
 *   DEMO_SUPABASE_URL=... DEMO_SUPABASE_SERVICE_ROLE_KEY=... \
 *   node scripts/seed-demo.mjs --yes [--surahs=78-83]
 *
 * Note it does NOT use scripts/_supabase.mjs like the other scripts here: that
 * helper reads .env.local, which points at the real project. This one takes
 * DEMO_-prefixed variables precisely so the production credentials are never in
 * the process.
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import {
  readEnv,
  serviceClient,
  confirmOrExit,
  ensureDemoUser,
  insert,
  DRY_RUN,
} from "./seed-lib.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const { url, serviceKey } = readEnv({ requireDemoUser: false });
confirmOrExit(url);

const db = serviceClient(url, serviceKey, { db: { schema: "quran_ht" } });

// ── Which surahs, and at what stage ──────────────────────────────────────────
// The spread is the point: a demo where everything is "approved" shows nothing
// about how the work actually moves.

const STAGES = {
  78: { segment: "published", surah: "published" },
  79: { segment: "final_locked", surah: "final_locked" },
  80: { segment: "approved", surah: "approved" },
  81: { segment: "in_review", surah: "in_review" },
  82: { segment: "awaiting_review", surah: "in_review" },
  83: { segment: "ai_drafted", surah: "ai_drafted" },
};

const rangeArg = process.argv.find((a) => a.startsWith("--surahs="));
const surahNumbers = rangeArg
  ? (() => {
      const [from, to] = rangeArg.split("=")[1].split("-").map(Number);
      return Array.from({ length: to - from + 1 }, (_, i) => from + i);
    })()
  : Object.keys(STAGES).map(Number);

// ── Load the sources ─────────────────────────────────────────────────────────

const source = JSON.parse(
  readFileSync(join(ROOT, "scripts/data/juz-amma-source.json"), "utf8"),
);
const sourceBySurah = new Map(source.map((s) => [s.surah_number, s]));

function loadTranslation(surahNumber) {
  const padded = String(surahNumber).padStart(3, "0");
  return JSON.parse(
    readFileSync(join(ROOT, `scripts/data/final/surah-${padded}.json`), "utf8"),
  );
}

// ── People ───────────────────────────────────────────────────────────────────
// Two accounts so review comments and version history have named authors. They
// are created without passwords: the demo has no login path, and these rows
// exist only to own data.

const people = {};
for (const [key, email, display_name, default_role] of [
  ["translator", "translator@demo.invalid", "Demo Translator", "translator"],
  ["reviewer", "reviewer@demo.invalid", "Demo Reviewer", "reviewer"],
]) {
  const user = await ensureDemoUser(db, { email, metadata: { display_name } });
  people[key] = { id: user.id, display_name, email, default_role };
}

for (const person of Object.values(people)) {
  if (DRY_RUN) continue;
  const { error } = await db.from("profiles").upsert({
    id: person.id,
    display_name: person.display_name,
    email: person.email,
    default_role: person.default_role,
  });
  if (error) throw new Error(`profiles: ${error.message}`);
}
console.log(`  profiles: ${Object.keys(people).length}`);

// ── Clear ────────────────────────────────────────────────────────────────────
// Children first. translation_current restricts deletion of the version it
// points at, so it has to go before translation_versions.

for (const table of [
  "review_comments",
  "discussion_notes",
  "approvals",
  "ai_suggestions",
  "translation_current",
  "translation_versions",
  "segments",
  "ayahs",
  "surahs",
]) {
  if (DRY_RUN) continue;
  // Every row in these tables belongs to the demo, so an unfiltered delete is
  // correct here — and only reachable because DEMO_ credentials point at the
  // demo project.
  const { error } = await db.from(table).delete().not("id", "is", null);
  if (error && !/does not exist/i.test(error.message)) {
    throw new Error(`clear ${table}: ${error.message}`);
  }
}
console.log("  cleared 9 tables");

// ── Build ────────────────────────────────────────────────────────────────────

const surahRows = [];
const ayahRows = [];
const segmentRows = [];
const versionRows = [];
const currentRows = [];
const commentRows = [];

for (const surahNumber of surahNumbers) {
  const meta = sourceBySurah.get(surahNumber);
  if (!meta) throw new Error(`No Arabic source for surah ${surahNumber}.`);
  const translation = loadTranslation(surahNumber);
  const stage = STAGES[surahNumber] ?? { segment: "awaiting_review", surah: "in_review" };

  const creoleByAyah = new Map(translation.ayahs.map((a) => [a.ayah_number, a]));
  const surahId = randomUUID();

  const isDone = ["approved", "final_locked", "published"].includes(stage.segment);
  surahRows.push({
    id: surahId,
    surah_number: meta.surah_number,
    name_arabic: meta.name_arabic,
    name_english: meta.name_english,
    name_transliteration: meta.name_transliteration,
    revelation_place: meta.revelation_place,
    ayah_count: meta.ayah_count,
    status: stage.surah,
    completion_percentage: isDone ? 100 : stage.segment === "ai_drafted" ? 0 : 55,
  });

  for (const ayah of meta.ayahs) {
    const ayahId = randomUUID();
    const segmentId = randomUUID();
    const translated = creoleByAyah.get(ayah.ayah_number);
    if (!translated) continue;

    ayahRows.push({
      id: ayahId,
      surah_id: surahId,
      surah_number: meta.surah_number,
      ayah_number: ayah.ayah_number,
      arabic_text: ayah.arabic_text,
      juz_number: 30,
    });

    segmentRows.push({
      id: segmentId,
      surah_id: surahId,
      ayah_id: ayahId,
      segment_number: 1,
      arabic_segment_text: ayah.arabic_text,
      sort_order: ayah.ayah_number,
      status: stage.segment,
      priority: translated.flag_for_imam ? "high" : "normal",
    });

    // The drafted surah keeps a single AI version. Everything further along
    // carries the human edit on top, so the version history is real.
    const aiVersionId = randomUUID();
    const hasHumanEdit = stage.segment !== "ai_drafted";
    const humanVersionId = hasHumanEdit ? randomUUID() : null;

    versionRows.push({
      id: aiVersionId,
      segment_id: segmentId,
      version_number: 1,
      source_type: "ai_generated",
      created_by: people.translator.id,
      haitian_creole_text: translated.creole.trim(),
      translator_notes: translated.notes?.trim() || null,
      ai_confidence:
        typeof translated.confidence === "number"
          ? Math.max(0, Math.min(1, translated.confidence))
          : null,
      is_current: !hasHumanEdit,
    });

    if (hasHumanEdit) {
      versionRows.push({
        id: humanVersionId,
        segment_id: segmentId,
        version_number: 2,
        source_type: "human_edit",
        created_by: people.reviewer.id,
        haitian_creole_text: translated.creole.trim(),
        translator_notes: translated.review_note?.trim() || null,
        change_reason: translated.review_action
          ? `Revizyon: ${translated.review_action}`
          : "Revizyon reviewer",
        is_current: true,
      });
    }

    currentRows.push({
      id: randomUUID(),
      segment_id: segmentId,
      current_version_id: hasHumanEdit ? humanVersionId : aiVersionId,
      current_text: translated.creole.trim(),
      status: stage.segment,
      updated_by: hasHumanEdit ? people.reviewer.id : people.translator.id,
    });

    // Carry the real review notes through as comments — that's what makes the
    // review queue look like a review queue rather than an empty shell.
    if (translated.review_note?.trim()) {
      commentRows.push({
        id: randomUUID(),
        segment_id: segmentId,
        author_id: people.reviewer.id,
        comment_type: "review_note",
        comment_text: translated.review_note.trim(),
        visibility: "internal",
      });
    }
    if (translated.flag_for_imam) {
      commentRows.push({
        id: randomUUID(),
        segment_id: segmentId,
        author_id: people.translator.id,
        comment_type: "needs_discussion",
        comment_text: "Make pou imam an egzamine vèsè sa a.",
        visibility: "internal",
      });
    }
  }
}

await insert(db, "surahs", surahRows);
await insert(db, "ayahs", ayahRows);
await insert(db, "segments", segmentRows);
await insert(db, "translation_versions", versionRows);
await insert(db, "translation_current", currentRows);
await insert(db, "review_comments", commentRows);

console.log("\nDemo seed complete.");
