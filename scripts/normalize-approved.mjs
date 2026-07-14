// scripts/normalize-approved.mjs
//
// Normalization of APPROVED ayat to the sheikh's locked conventions
// (decided 2026-06-28, matching lib/ai/prompts.ts translation-draft-v4
// and TEMPLATE_SURAH_DRAFT.md):
//   D1  Prophet/proper names -> FRENCH-ONLY (drop the Arabic transliteration).
//   D2  Orthography -> APOSTROPHE proclitic contractions (n'ap, l'ap, m'ap,
//       k'ap, t'ap, y'ap, w'ap, s'ap). EXCEPTIONS stay spaced: negative
//       "p ap" (his explicit call) and deictic "tè a" (hyphen deictics like
//       "tè-a" are un-hyphenated). Apostrophes inside transliterations
//       (Kor'an, Ka'aba, Ra'ina) and al- terms are untouched.
//   +   French «guillemets» replace English curly quotes.
//   +   Mechanical-noise typos found in the approved corpus.
//
// (An earlier revision of this script applied the OPPOSITE D2 — all-spaced
// elisions. The sheikh's locked convention is apostrophes; this version
// matches surah 3 and prompts.ts v4.)
//
// SAFETY: dry-run by default. Prints a full before->after diff and writes
// NOTHING. Pass --commit to write each change as a NEW version (history
// preserved; nothing destroyed). Only approved/final_locked segments are
// touched. Badly-garbled tokens are NOT auto-fixed — reported for the sheikh.
// "Maqam Ibrahim" is NOT converted (place-name exemption still open) —
// shielded and reported.
//
// Usage:
//   node scripts/normalize-approved.mjs               # dry run surah 2
//   node scripts/normalize-approved.mjs --surah 3     # dry run another surah
//   node scripts/normalize-approved.mjs --commit      # write new versions

import { serviceClient } from "./_supabase.mjs";

const COMMIT = process.argv.includes("--commit");
const surahArg = process.argv.indexOf("--surah");
const SURAH = surahArg !== -1 ? Number(process.argv[surahArg + 1]) : 2;
if (!Number.isInteger(SURAH) || SURAH < 1 || SURAH > 114) {
  console.error(`Bad --surah value: ${process.argv[surahArg + 1]}`);
  process.exit(1);
}

// ---- D1: French-only name map (word-boundary, case-sensitive on first letter) ----
// Only names that HAVE a French/Biblical form are mapped. Names with no French
// equivalent (Mouhammad, Harout, Marout) are intentionally LEFT AS-IS.
const NAME_MAP = [
  [/\bMou?za\b/g, "Moyiz"],            // Mouza
  [/\bMousa\b/g, "Moyiz"],
  [/\bMoïse\b/g, "Moyiz"],
  [/\bIbrahim\b/g, "Abraham"],
  [/\bIssa\b/g, "Jezi"],
  [/\bYakoub\b/g, "Jakòb"],
  [/\bYakòb\b/g, "Jakòb"],
  [/\bYa['’]?[qk]o?ub\b/g, "Jakòb"],   // Ya'qoub / Yaqoub / Ya’qoub
  [/\bDa[wv]oud\b/g, "David"],          // flagged below for sheikh review
  [/\bIshak\b/g, "Izarak"],
  [/\bSoulaymàn\b/g, "Salomon"],
  [/\bSouleyman\b/g, "Salomon"],
  // Maryam -> Mari only when standalone (avoid touching nothing else here)
  [/\bMaryam\b/g, "Mari"],
  // angels — FLAGGED below for sheikh review, applied tentatively
  [/\bJibril\b/g, "Gabriel"],
  [/\bMikal\b/g, "Michel"],
  // Prophet name — user decision 2026-07-13: "Muhammad" is the standard
  // spelling (unify the three variants Mouhammad / Muhammad / Mohammad).
  [/\bMouhammad\b/g, "Muhammad"],
  [/\bMohammad\b/g, "Muhammad"],
  // Aaron — user decision 2026-07-13: keep the French form Haitians recognize;
  // drop the Arabic-primary "Haroun (Aaron)" (2:248).
  [/\bHaroun \(Aaron\)/g, "Aaron"],
  // New French-only names — sheikh/user decisions 2026-07-14 (for Al-Imran + Nisa).
  // Glossed "X (French)" forms collapse via RESOLVE_DUP after these map to French.
  [/\bYahya\b/g, "Jan Batis"],          // John — "Jan Batis" avoids the jan/Jean collision
  [/\bJean\b/g, "Jan Batis"],
  [/\bZakariya\b/g, "Zacharie"],
  [/\bNouh\b/g, "Noe"],
  [/\bNuh\b/g, "Noe"],
  [/\bAyyub\b/g, "Job"],
  [/\bAyoub\b/g, "Job"],
  [/\bYunus\b/g, "Jonas"],
  [/\bYounous\b/g, "Jonas"],
  [/\bYousou?f\b/g, "Jozèf"],
  [/\bHaroun\b/g, "Aaron"],             // bare Haroun (after the glossed rule above)
  // Imran KEPT as-is (surah 3 namesake; French "Amram" obscure) — sheikh call 2026-07-14.
];

// Names left as-is on purpose (reported so the decision is visible):
const KEPT_NAMES = ["Muhammad", "Harout", "Marout", "Adam", "Abraham", "Ismayèl", "Ismael"];
// Tentative/flagged conversions the sheikh should eyeball:
const FLAG_NAMES = [
  "Gabriel (was Jibril)", "Michel (was Mikal)", "Ismayèl (kept — confirm vs 'Ismaël')",
  "David (was Dawoud)",
  "Talout/Jalout KEPT as-is (2:246-251) — French would be Saül/Goliath, but Hamidullah keeps Talout; sheikh call",
];

// "Maqam Ibrahim" is a PLACE name — exemption from D1 still open with the
// sheikh (TEMPLATE_SURAH_DRAFT.md §0). Shield it from NAME_MAP, report it.
const PLACE_SHIELD = [[/\bMaqam Ibrahim\b/g, "⟦MAQAM⟧"]];
const PLACE_RESTORE = [[/⟦MAQAM⟧/g, "Maqam Ibrahim"]];

// ---- D2: orthography -> apostrophe contractions ----
// Proclitic pronoun/particle + " ap" -> "'ap". Single letters n l m k t y w s
// (NOT p: the negative "p ap" stays spaced — sheikh's explicit call).
// Same rule as scripts/apostrophe-fix-surah003.mjs.
function apostrophize(t) {
  return t
    // unify curly apostrophes to straight EVERYWHERE (n’ap -> n'ap, Kor’an ->
    // Kor'an). The corpus never uses ’ as a quote mark (quotes are «guillemets»),
    // and the whole drafting pipeline (prompts v4, JSON drafts, loader) emits
    // straight — this pins one glyph so future text stays consistent.
    .replace(/’/g, "'")
    // enclitic 'n before ap: "sa'n ap" -> "sa n'ap" (space the enclitic,
    // contract the proclitic — matches locked n'ap form)
    .replace(/([A-Za-zàèéòù])'n ap\b/g, "$1 n'ap")
    .replace(/\b([nlmktywsNLMKTYWS]) ap\b/g, "$1'ap")
    // p'ap -> "p ap" (locked spaced form)
    .replace(/\bp'ap\b/g, "p ap");
}
function deHyphenDeictic(t) {
  // word-a / word-an / word-yo / pronoun-clitic  ->  spaced.
  // Excludes Arabic transliterations joined by "al-" (al-Kitab, al-asbat...).
  return t
    .replace(/([A-Za-zàèéòÀÈÉÒ])\s*=\s*a\b/g, "$1 a")          // stray "latè=a"
    .replace(/\bfi-n\b/g, "fin")                           // "fi-n kwè" is short "fini", not a clitic
    .replace(/\bvi-n\b/g, "vin")                           // "vi-n kwè" is short "vini", not a clitic
    .replace(/\bli-n\b/g, "lin")                           // "nouvèl li-n yo" = crescent moons "lin" (2:189), NOT clitic "li n"
    .replace(/\blama-n\b/g, "⟦LAMAN⟧")                     // "lama-n" (manna) — garbled, shield + report
    .replace(/\bal-/g, "AL ")                              // shield al-* (restore after)
    .replace(/([A-Za-zàèéòù])-(an?|yo|nan|n|m|l|w)\b/g, "$1 $2")
    .replace(/AL /g, "al-")
    .replace(/⟦LAMAN⟧/g, "lama-n");   // restore shield — left as-is, reported
}
// English curly quotes -> French «guillemets» (register rule; straight " left
// alone — none in the corpus, and ambiguous open/close).
function guillemets(t) {
  return t.replace(/“/g, "«").replace(/”/g, "»")
    // 2:55 — a stray straight ASCII open-quote (U+0022) before "O Moyiz"; its
    // matching close is already a » guillemet, so only the opener is wrong.
    .replace(/: "O Moyiz/g, ": «O Moyiz");
}
// Collapse redundant "X (X)" left after both halves of an "Arabic (French)"
// name pair map to the same French word, e.g. "Mousa (Moïse)" -> "Moyiz (Moyiz)" -> "Moyiz".
function collapseDupNames(t) {
  return t.replace(/\b([A-Za-zàèéòùÀÈÉÒ]+)\s*\(\s*\1\s*\)/g, "$1");
}

// ---- mechanical-noise typos (specific, conservative) ----
const TYPO_MAP = [
  [/obeyisana\b/g, "obeyisans"],
  [/\bm oun\b/g, "moun"],
  [/\bpam i\b/g, "pami"],
  [/\bbò- ?zèv\b/g, "bon zèv"],
  [/\bbo- ?zèv\b/g, "bon zèv"],
  [/E Allah konnen burn moun/g, "E Allah konnen moun"], // drop injected English "burn"
  [/\bnnou\b/g, "nou"],
  [/tou Piti\b/g, "tou piti"],
  [/soulaje\. pou yo/g, "soulaje pou yo"],
  [/\bmange\b/g, "manje"],                 // French spelling (2:22)
  [/\bjetel\b/g, "jete l"],                // "yo te jetel" -> "jete l" (2:100)
  [/sa yo Pat['’] dakò/g, "sa yo pa t dakò"], // random capital + glued past-negative (2:113)
  // ---- audit 2026-07-13: additional mechanical fixes (surah 1 & 2) ----
  // French spellings -> Creole
  [/\bchange\b/g, "chanje"],                  // 2:16, 2:41
  [/\blien\b/g, "lyen"],                       // 2:27
  // one-off typos
  [/\bParidi\b/g, "Paradi"],                   // 2:36
  [/\btitan\b/g, "ti tan"],                    // "yon titan" -> "yon ti tan" (2:36)
  [/\bkonkont\b/g, "kont"],                    // "viv pou konkont" -> "pou kont" (2:255, Ayat al-Kursi)
  [/\bokin\b/g, "okenn"],                      // 2:255
  [/\bkòmadman\b/g, "kòmandman"],              // 2:83
  [/Senye a di/g, "Senyè a di"],               // missing accent (2:126; clause grammar left for sheikh)
  [/\bSeyè/g, "Senyè"],                        // Rabb term spelling (1:2)
  [/\bn a jwenn\b/g, "n'a jwenn"],             // spaced proclitic future (2:135)
  // stray mid-clause capitals (context-bearing — high-confidence only)
  [/menm Jan ak/g, "menm jan ak"],             // 2:75
  [/Men, Apre sa/g, "Men, apre sa"],           // 2:83
  [/; Malgre sa/g, "; malgre sa"],             // 2:92
  [/dwe Konnen se/g, "dwe konnen se"],         // 2:97
  [/» MEN /g, "» Men "],                        // 2:120
  // missing space before "(" (targeted — deliberately NOT the salat verse 2:3)
  [/Mesaje a\(/g, "Mesaje a ("],               // 2:143
  [/ba ou\(/g, "ba ou ("],                     // 2:252
  [/jèn nan\(As-Siyâm\)/g, "jèn nan (As-Siyâm)"], // 2:187
  [/tèt nou\(al /g, "tèt nou (al "],           // 2:187 (space only; "(al" content left for sheikh)
  // missing space after ")" (2:255, Ayat al-Kursi)
  [/\)e Pi Gran/g, ") e Pi Gran"],
  [/\(\s+(\S)/g, "($1"],   // "( Mizilman" -> "(Mizilman"
  [/(\S)\s+\)/g, "$1)"],   // mirror: "text )" -> "text)"
  [/ +([,;?!])/g, "$1"],   // "konnen ," -> "konnen,"
  [/ +\.(?!\.)/g, "."],    // space before period (but keep " ..." ellipses)
  [/ {2,}/g, " "],   // collapse double spaces
];

// tokens too garbled to fix safely — report only, do not touch
const GARBLED = [
  { re: /opera an nou te touye/, ayahHint: 91, note: '"opera an" — garbled (autocorrect). Intended wording unknown.' },
  { re: /chatiman moun as yo/, ayahHint: 86, note: '"moun as yo" — garbled (autocorrect). Intended wording unknown.' },
  { re: /\blama-n\b/, ayahHint: 57, note: '"lama-n" (manna) — left as-is. Confirm intended spelling (lamàn? lamann?).' },
];

function normalize(t) {
  let s = t;
  for (const [re, to] of PLACE_SHIELD) s = s.replace(re, to);
  for (const [re, to] of NAME_MAP) s = s.replace(re, to);
  for (const [re, to] of PLACE_RESTORE) s = s.replace(re, to);
  s = collapseDupNames(s);
  s = apostrophize(s);
  s = deHyphenDeictic(s);
  s = guillemets(s);
  for (const [re, to] of TYPO_MAP) s = s.replace(re, to);
  return s.trim();
}

async function main() {
  const svc = serviceClient();
  const { data: ayahs } = await svc.from("ayahs")
    .select("id, ayah_number").eq("surah_number", SURAH).order("ayah_number");

  let changed = 0, unchanged = 0, garbledHits = [], placeHits = [];
  const writes = [];

  for (const ay of ayahs) {
    const { data: seg } = await svc.from("segments")
      .select("id, status").eq("ayah_id", ay.id).eq("segment_number", 1).maybeSingle();
    if (!seg) continue;
    if (seg.status !== "approved" && seg.status !== "final_locked") continue;

    const { data: cur } = await svc.from("translation_versions")
      .select("version_number, haitian_creole_text, is_current")
      .eq("segment_id", seg.id).eq("is_current", true).maybeSingle();
    if (!cur) continue;

    const before = cur.haitian_creole_text;
    const after = normalize(before);

    for (const g of GARBLED) if (g.re.test(before)) garbledHits.push(`${SURAH}:${ay.ayah_number} — ${g.note}`);
    if (/\bMaqam Ibrahim\b/.test(before)) placeHits.push(`${SURAH}:${ay.ayah_number} — "Maqam Ibrahim" kept (place-name exemption open with sheikh)`);

    if (before === after) { unchanged++; continue; }
    changed++;
    console.log(`\n──── ${SURAH}:${ay.ayah_number} ────`);
    console.log(`OLD: ${before}`);
    console.log(`NEW: ${after}`);
    writes.push({ segId: seg.id, ver: cur.version_number, after, status: seg.status });
  }

  console.log(`\n========================================`);
  console.log(`Surah ${SURAH} — Changed: ${changed} | Unchanged: ${unchanged}`);
  if (garbledHits.length) {
    console.log(`\n⚑ GARBLED (NOT auto-fixed — for the sheikh):`);
    for (const h of garbledHits) console.log(`   ${h}`);
  }
  if (placeHits.length) {
    console.log(`\n⚑ PLACE NAMES (NOT converted — for the sheikh):`);
    for (const h of placeHits) console.log(`   ${h}`);
  }
  console.log(`\nℹ️  Names kept as-is (no French form / already French): ${KEPT_NAMES.join(", ")}`);
  console.log(`⚑ Name conversions to confirm: ${FLAG_NAMES.join("; ")}`);

  if (!COMMIT) {
    console.log(`\nDRY RUN — nothing written. Re-run with --commit to write new versions.`);
    return;
  }

  console.log(`\nCOMMITTING ${writes.length} new versions...`);
  for (const w of writes) {
    // Next version number = MAX for the segment + 1 (NOT current + 1 — the
    // current version isn't necessarily the newest; e.g. an unpromoted AI
    // regeneration would collide on unique(segment_id, version_number)).
    const { data: maxRow } = await svc.from("translation_versions")
      .select("version_number").eq("segment_id", w.segId)
      .order("version_number", { ascending: false }).limit(1).maybeSingle();
    const nextVer = (maxRow?.version_number ?? w.ver) + 1;

    // Insert the new append-only version with is_current=false.
    const { data: inserted, error: insErr } = await svc.from("translation_versions").insert({
      segment_id: w.segId, version_number: nextVer, source_type: "human_edit",
      haitian_creole_text: w.after, is_current: false,
      change_reason: "Normalization to locked conventions (D1 French-only names, D2 apostrophe contractions, «guillemets», typo fixes) — sheikh decision 2026-06-28; incl. 2026-07-13 audit cleanup (Muhammad spelling, Haroun→Aaron, French spellings, stray caps, paren spacing, one-off typos)",
    }).select("id").single();
    if (insErr || !inserted) { console.error(`  seg ${w.segId}  INSERT FAIL: ${insErr?.message}`); continue; }

    // Set the is_current flag explicitly (demote old, promote new) — the
    // deployed RPC has drifted before and silently skipped the flag (log.md
    // Pattern B). Then the RPC keeps the translation_current denorm + status
    // in lockstep. Same belt-and-suspenders as the app's write paths.
    await svc.from("translation_versions").update({ is_current: false })
      .eq("segment_id", w.segId).eq("is_current", true).neq("id", inserted.id);
    const { error: flagErr } = await svc.from("translation_versions")
      .update({ is_current: true }).eq("id", inserted.id);
    if (flagErr) { console.error(`  seg ${w.segId}  FLAG FAIL: ${flagErr.message}`); continue; }

    const { error: rpcErr } = await svc.rpc("set_current_translation_version", {
      p_segment_id: w.segId, p_version_id: inserted.id, p_status: w.status, p_updated_by: null,
    });
    if (rpcErr) { console.error(`  seg ${w.segId}  RPC FAIL: ${rpcErr.message}`); continue; }

    await svc.from("audit_logs").insert({
      actor_id: null, action: "normalized_approved", object_type: "segment", object_id: w.segId,
      metadata: { surah: SURAH, fromVersion: w.ver, by: "scripts/normalize-approved.mjs" },
    });
    console.log(`  seg ${w.segId}  v${w.ver}->v${nextVer}  OK`);
  }
  console.log(`Done.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
