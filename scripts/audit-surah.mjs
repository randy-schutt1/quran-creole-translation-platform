// scripts/audit-surah.mjs
//
// Reusable per-surah audit. Four layers, in increasing order of judgment:
//
//   A. STRUCTURAL   — the dual-source-of-truth invariant (log.md 2026-07-08):
//                     translation_current present, exactly one is_current version,
//                     the denorm pointer and the flag agree, text non-empty.
//   B. MECHANICAL   — D1 names, D2 orthography, typography, typos, spacing.
//                     Split into AUTOFIX (unambiguous) and REPORT (needs the sheikh).
//   C. TERMINOLOGY  — the locked lexicon (TEMPLATE_SURAH_DRAFT.md §2) rendered
//                     consistently, and consistently WITH the already-approved
//                     surahs (drift detection across the corpus).
//   D. COMPLETENESS — unbalanced [ ] ( ) « », length vs the Saheeh reference
//                     (dropped/over-amplified clauses), and aqida-loaded verses
//                     that carry no translator note.
//
// SAFETY: dry-run by default; writes NOTHING. `--commit` applies ONLY the
// layer-B AUTOFIX class, as NEW append-only versions promoted through
// set_current_translation_version (both tables stay in lockstep) + audit_logs.
// Layers C and D are never auto-applied — they are meaning-adjacent.
//
// Usage:
//   node scripts/audit-surah.mjs --surah 3              # dry run, full report
//   node scripts/audit-surah.mjs --surah 3 --commit     # apply mechanical fixes
//   node scripts/audit-surah.mjs --surah 5 --status any # audit drafts too
//   node scripts/audit-surah.mjs --surah 3 --json out.json
//   node scripts/audit-surah.mjs --surah 21 --commit --skip 21:87,21:39
//       --skip holds those verses' mechanical fixes back: a verse that also carries a
//       judgment defect is annotated whole instead, so we don't mint a version that
//       still has the defect.

import { writeFileSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { serviceClient } from "./_supabase.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");

const argv = process.argv.slice(2);
const flag = (name, dflt) => {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? dflt : argv[i + 1];
};
const COMMIT = argv.includes("--commit");
const SURAH = Number(flag("surah", 3));
const STATUS = String(flag("status", "approved")); // "approved" | "any"
const JSON_OUT = flag("json", null);
const SKIP = new Set(
  String(flag("skip", "") ?? "")
    .split(",")
    .map((r) => r.trim())
    .filter(Boolean)
    .map((r) => (r.includes(":") ? r : `${SURAH}:${r}`)),
);

if (!Number.isInteger(SURAH) || SURAH < 1 || SURAH > 114) {
  console.error(`Bad --surah: ${flag("surah")}`);
  process.exit(1);
}

const EN = JSON.parse(readFileSync(join(ROOT, "lib/reference/en-saheeh.json"), "utf8"));
const FR = JSON.parse(readFileSync(join(ROOT, "lib/reference/fr-hamidullah.json"), "utf8"));

// ⚠️ JavaScript's \b is ASCII-only: `\w` is [A-Za-z0-9_], so an accented letter
// counts as a NON-word character and \b matches in the middle of a Creole word.
// `/\b([nlkmtyws]) ap\b/` therefore matches inside "lòt ap" (boundary between
// "ò" and "t") and would rewrite it to "lòt'ap". The `u` flag does NOT fix this.
// Every rule below that needs a word edge uses these Unicode-aware lookarounds.
const LB = "(?<![\\p{L}\\p{M}\\p{N}])"; // left boundary
const RB = "(?![\\p{L}\\p{M}\\p{N}])"; // right boundary
const uword = (body, flags = "gu") => new RegExp(`${LB}(?:${body})${RB}`, flags);

// ─────────────────────────────────────────────────────────────────────────────
// LAYER B — MECHANICAL
// ─────────────────────────────────────────────────────────────────────────────

// AUTOFIX: deterministic, meaning-preserving. Order matters.
const AUTOFIX = [
  {
    id: "curly-quotes",
    label: 'English curly quotes → «guillemets»',
    apply: (s) => s.replace(/[“]\s*/g, "« ").replace(/\s*[”]/g, " »"),
  },
  {
    id: "curly-apostrophe",
    // Surahs 1-2 (already normalized to the locked conventions) use the ASCII
    // apostrophe exclusively — 207 ASCII / 0 curly. Curly U+2019 is drift.
    label: "curly apostrophe ’ → ASCII ' (canonical per normalized surahs 1-2)",
    apply: (s) => s.replace(/’/g, "'"),
  },
  {
    id: "p-ap-spaced",
    label: "negative p'ap → p ap (sheikh's explicit exception to D2)",
    apply: (s) => s.replace(uword("p['’]ap"), "p ap"),
  },
  {
    id: "proclitic-apostrophe",
    // D2: pronoun/particle proclitics contract WITH an apostrophe. `p` is
    // excluded on purpose — the negative stays spaced (rule above).
    label: "spaced proclitic (n ap, l ap, k ap …) → apostrophe form",
    apply: (s) => s.replace(uword("([nlkmtywsNLKMTYWS]) ap"), "$1'ap"), // sentence-initial `Y ap` too (missed until 2026-10-08)
  },
  {
    id: "deictic-hyphen",
    // D2: the deictic determiner is spaced, never hyphenated. tè-a → tè a.
    label: "hyphenated deictic (tè-a, yo-a) → spaced (tè a)",
    apply: (s) => s.replace(new RegExp(`(\\p{L})-(an?|yo|nan|lan)${RB}`, "gu"), "$1 $2"),
  },
  {
    id: "stray-equals",
    label: "stray '=' used as a deictic hyphen (latè=a)",
    apply: (s) => s.replace(/(\p{L})=(\p{L})/gu, "$1 $2"),
  },
  {
    id: "space-before-punct",
    label: "space before , . ; : ? !  (French spacing leak)",
    apply: (s) => s.replace(/\s+([,.;:!?])/g, "$1"),
  },
  {
    id: "clitic-hyphen",
    // Hyphenated clitics found in the approved corpus. Each is listed
    // explicitly rather than handled by a general rule, because the correct
    // resolution differs: "fi-n" closes up to "fin", the others take a space.
    label: "hyphenated clitic (fi-n, pou-n, do-l, e-n) → correct form",
    apply: (s) =>
      s
        .replace(uword("fi-n"), "fin")
        .replace(uword("pou-n"), "pou n")
        .replace(uword("do-l"), "do l")
        .replace(uword("e-n"), "e n"),
  },
  {
    id: "kap-contraction",
    // D2: the proclitic takes an apostrophe. "kap" with no separator is the
    // same defect class as the spaced "k ap" handled above.
    label: "kap → k'ap (D2 proclitic)",
    apply: (s) => s.replace(new RegExp(`${LB}kap(?= \\p{L})`, "gu"), "k'ap"),
  },
  {
    id: "common-typo",
    // Misspellings confirmed against the rest of the corpus, where the correct
    // form is used consistently (okenn, pwòp, jwenn, tèt, n'ap).
    label: "confirmed misspelling (oken, pròp, jwen, tète, n'aq)",
    apply: (s) =>
      s
        .replace(uword("oken"), "okenn")
        .replace(uword("pròp"), "pwòp")
        .replace(uword("jwen"), "jwenn")
        .replace(uword("tète"), "tèt")
        .replace(uword("n['’]aq"), "n'ap"),
  },
  {
    id: "missing-space-bracket",
    label: "missing space around ( ) and [ ]",
    apply: (s) =>
      s
        .replace(/(\p{L})\(/gu, "$1 (")
        .replace(/\)(\p{L})/gu, ") $1")
        .replace(/(\p{L})\[/gu, "$1 [")
        .replace(/\](\p{L})/gu, "] $1"),
  },
  {
    id: "bracket-padding",
    label: "padding inside ( ) and [ ]",
    apply: (s) =>
      s
        .replace(/\(\s+/g, "(")
        .replace(/\s+\)/g, ")")
        .replace(/\[\s+/g, "[")
        .replace(/\s+\]/g, "]"),
  },
  {
    id: "multi-space",
    label: "double/multiple spaces",
    apply: (s) => s.replace(/[ \t]{2,}/g, " "),
  },
  {
    id: "trim",
    label: "leading/trailing whitespace",
    apply: (s) => s.trim(),
  },
];

// REPORT-ONLY: real findings, but the fix touches word choice or an open
// decision — the sheikh rules, not the script.
const REPORT_MECHANICAL = [
  {
    id: "bondye",
    severity: "high",
    label: '"Bondye" used for the divine name — must be "Allah"',
    re: /\bBondye\b/g,
  },
  {
    id: "d1-arabic-name",
    severity: "medium",
    label: "Arabic prophet-name form where D1 mandates the French form",
    // Maqam Ibrahim is shielded — the place-name exemption is still open.
    re: /\b(Mousa|Mouza|Issa|Yakoub|Ya['’]?qoub|Yak[òo]b|Maryam|Ishak|Dawoud|Da[wv]oud|Souleyman|Soulaym[àa]n)\b/g,
    shield: [/\bMaqam Ibrahim\b/g],
  },
  {
    id: "d1-ibrahim",
    severity: "medium",
    label: '"Ibrahim" outside "Maqam Ibrahim" — D1 wants "Abraham"',
    re: /\bIbrahim\b/g,
    shield: [/\bMaqam Ibrahim\b/g],
  },
  {
    id: "french-spelling",
    severity: "low",
    label: "French spelling leaking into Creole",
    re: /\b(change|changer|lien|liens|passion|piety|priere|prière|seigneur|foi)\b/g,
  },
  {
    id: "english-word",
    severity: "medium",
    label: "stray English word",
    re: /\b(and|the|with|from|their|they|which|who|God|Lord)\b/g,
  },
  {
    id: "mid-word-space",
    severity: "medium",
    label: "word split by a stray space (m oun, pam i)",
    re: /\b(m oun|pam i|obeyisan[ac]|k on|s a k|n ou m)\b/g,
  },
  {
    id: "repeated-word",
    severity: "low",
    label: "word repeated back-to-back",
    // NB: was /\b(\p{L}{3,})\s+\1\b/ — ASCII \b made "fèmen men" (9:67) match
    // as "men men". Unicode lookarounds, same fix as the other rules.
    re: new RegExp(`${LB}(\\p{L}{3,})\\s+\\1${RB}`, "giu"),
    // "pitit pitit" = grandchildren (16:72) — a real Creole compound, not a typo;
    // "anpil anpil" = intensive reduplication (33:41, dhikran kathiran).
    shield: [/pitit pitit/gi, /anpil anpil/gi],
  },
  // ── House-style locks of 2026-09-25 (TEMPLATE_SURAH_DRAFT.md §2), applied to all of 1–11
  // and to drafts 13–28. Report-only: the fix depends on the Arabic Name pair and its connector.
  {
    id: "style-divine-name",
    severity: "medium",
    label: "divine Name outside the locked forms (Padonè · Plen Mizèrikòd · Pwisan · Saj · Konnen · Tande · byen Enfòme · Diy pou lwanj)",
    // Padonnen only as an attribute (no object after it — the verb "padonnen yo" is fine);
    // Mizèrikòdye only as a verse-final Name ("pi Mizèrikòdye nan moun…" is arham ar-rahimin);
    // "Gen Mizèrikòd" except the basmala's "Toujou Gen" and ar-Rahman's "Gen Anpil";
    // "byen okouran" only after a divine subject (7:187 uses it of the Prophet, correctly).
    re: new RegExp(
      `${LB}(?:Pisan|Mizèrikòdye(?= *[.,;»])|Li Gen Sajès|(?:Allah|Li|Ou) (?:toujou )?byen okouran|Merite (?:tout )?Lwanj|` +
        `(?:ki|toujou|Allah|Li|Ou|Mwen) Padonnen(?! (?:mwen|m|nou|n|yo|li|l|peche)${RB})|` +
        `(?<!(?:[Aa]npil|Toujou) )Gen Mizèrikòd|se Sila ki (?:Padonnen|Konnen|Tande|Saj|Pwisan))${RB}`,
      "gu",
    ),
  },
  {
    id: "style-prophet-name",
    severity: "medium",
    label: 'Prophet\'s name — house form is "Mouhammad"',
    re: new RegExp(`${LB}(?:Muhammad|Mohammad|Mohamed|Mouhamed|Mohammed)${RB}`, "gu"),
  },
  {
    id: "style-satan",
    severity: "medium",
    label: 'Satan — house form is "dyab la (shaytan)" / "dyab yo (shaytan yo)"',
    re: new RegExp(`${LB}(?:Satan|Chaytan|Chaitan)${RB}`, "gu"),
  },
  {
    id: "quote-close-period",
    severity: "low",
    label: 'period inside the closing guillemet — house form is "»." (period outside)',
    re: /\.»/g,
  },
  {
    id: "glued-allah",
    severity: "high",
    // e.g. 3:151 "yo asosye Allahak bagay" — a missing space swallowed a word.
    // Unambiguous to a reader but NOT auto-fixed: the corpus is sacred text and
    // the split point is inferred, so the sheikh confirms.
    label: '"Allah" glued to the following word (missing space)',
    re: /\bAllah(?!\b)(?:ak|yo|nan|la|an|ki|se|pa)\b/g,
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// LAYER C — TERMINOLOGY (TEMPLATE_SURAH_DRAFT.md §2)
// Each entry: the canonical rendering, plus variants that indicate drift.
// ─────────────────────────────────────────────────────────────────────────────
const LEXICON = [
  { concept: "Divine name", canonical: /\bAllah\b/, drift: [{ re: /\bBondye\b/, as: "Bondye" }] },
  {
    concept: "Rabb → Senyè",
    canonical: /\bSeny[èe]\b/,
    // NB: bare "Mèt" is NOT drift. Verified across Surah 3 (3:26, 74, 152, 174):
    // it renders Mālik al-Mulk / Dhu'l-Faḍl ("Owner / Possessor"), never Rabb.
    // Only the French "Seigneur" is a genuine leak.
    drift: [{ re: /\bSeigneur\b/, as: "Seigneur" }],
  },
  {
    concept: "salat → As-Salat",
    canonical: /\bAs-Salat\b|\bsalat\b/i,
    drift: [{ re: /\betabli lapriy[èe]\b/i, as: "etabli lapriyè" }, { re: /\blapriy[èe]\b/i, as: "lapriyè" }],
  },
  { concept: "zakat", canonical: /\bzakat\b/i, drift: [{ re: /\bdim\b/i, as: "dim" }] },
  {
    concept: "taqwa → pyete",
    canonical: /\bpyete\b|\bkrentif\b|\blakrentif\b/i,
    drift: [{ re: /\bpiety\b/i, as: "piety" }, { re: /\bpiete\b/, as: "piete (no accent)" }],
  },
  { concept: "Paradise → Paradi", canonical: /\bParadi\b/, drift: [{ re: /\bsyèl la\b.*\brekonpans\b/i, as: "paraphrase" }] },
  { concept: "Qur'an → Kor'an", canonical: /\bKor['’]an\b/, drift: [{ re: /\bCoran\b/, as: "Coran (FR)" }, { re: /\bKoran\b/, as: "Koran (no apostrophe)" }, { re: /\bKo[uw]ran\b/, as: "Kouran/Kowran" }] },
  { concept: "Ahl al-Kitab", canonical: /\bMoun Liv la\b|\bAhl al-Kitab\b/, drift: [{ re: /\bgen[ s]du livre\b/i, as: "FR calque" }] },
  // "Jou Jijman an" is itself locked (Yawm ad-Din), so only the lowercase form is drift —
  // the old /i flag flagged every correct Yawm ad-Din (15:35, 26:82) as a Qiyama error.
  { concept: "Resurrection", canonical: /\bJou Rezir[èe]ksyon\b/i, drift: [{ re: /\bjou jijman\b/, as: "jou jijman (lowercase; Yawm ad-Din = Jou Jijman an)" }] },
  { concept: "Satan → dyab/shaytan", canonical: /\bdyab\b|\bshaytan\b|\bShaytan\b/, drift: [{ re: /\bsatan\b/, as: "satan (lowercase, untransliterated)" }] },
  // No drift rule for lowercase "dife": Creole uses it for ordinary fire, which
  // is correct at 3:103 ("pit of fire"), 7:12 ("created me from fire") and 7:41
  // ("coverings of fire"). Three false positives, zero true ones — the context
  // needed to tell Hell from fire isn't available to a regex.
  { concept: "Hell → Dife", canonical: /\bDife\b|\bLanf[èe]\b|\bJahim\b/, drift: [] },
];

// ─────────────────────────────────────────────────────────────────────────────
// LAYER D — COMPLETENESS
// ─────────────────────────────────────────────────────────────────────────────

// Verses whose Arabic carries aqida/fiqh weight should carry a translator note.
// Detected off the ENGLISH reference so it works before the Creole exists.
const SENSITIVE_TRIGGERS = [
  { id: "istawa", re: /\b(established Himself|rose over|ascended)\b/i, note: "istawa — kenbe literal, san ta'wil" },
  // NB: deliberately case-SENSITIVE. With /i this matched "he drew out his hand"
  // (Mūsā's hand, 7:108) as though it were a divine attribute. The capital in
  // "His Hand" is the only thing distinguishing the two in the Saheeh text.
  { id: "attributes", re: /\b(His Hand|His Face|His eyes|His Self|Throne|Kursi|Footstool)\b/, note: "atribi divin — fòmilasyon an se pou imam an" },
  { id: "sihr", re: /\bmagic|sorcery|sihr\b/i, note: "sihr — chwa mo a gen konsekans doktrinal" },
  { id: "ruh", re: /\b(Holy Spirit|Spirit of|Ruh)\b/i, note: "Ruh al-Qudus — Sentespri a" },
  { id: "hudud", re: /\b(cut off (their|his) hands|lash|flog|stoning|retribution|qisas)\b/i, note: "houdoud/qisas — presizyon fiqh obligatwa" },
  { id: "khamr", re: /\b(intoxicants|wine|gambling|maysir|khamr)\b/i, note: "khamr/maysir — entèdiksyon fòmèl" },
  { id: "wudu", re: /\b(ablution|wipe your heads|wash your faces)\b/i, note: "woudou — detay fiqh, pa senplifye" },
  // Bare "three" is far too generic (it matched "three days" at 3:41), so the
  // trigger requires the actual trinitarian phrasing.
  { id: "trinity", re: /\b(trinity|son of God|third of three|begotten)\b/i, note: "akida — refitasyon trinite, mo pa mo" },
  { id: "apostasy", re: /\b(apostat|turns back from his religion|reverts from)\b/i, note: "irtidad — chwa mo sansib" },
  { id: "hanif", re: /\b(inclining toward truth|hanif|upright)\b/i, note: "hanif — dwat, monoteyis pi" },
  { id: "predestination", re: /\b(decreed|whom He wills|leads astray|guides whom)\b/i, note: "qadar — fòmilasyon dwe egzat" },
];

// ─────────────────────────────────────────────────────────────────────────────

function applyAutofix(text) {
  let out = text;
  const applied = [];
  for (const rule of AUTOFIX) {
    const before = out;
    out = rule.apply(out);
    if (out !== before) applied.push(rule);
  }
  return { out, applied };
}

function countMatches(text, re, shields = []) {
  let probe = text;
  for (const sh of shields) probe = probe.replace(sh, (m) => "█".repeat(m.length));
  const m = probe.match(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g"));
  return m ? m : [];
}

function balanceIssues(text) {
  const issues = [];
  const pairs = [
    ["(", ")", "parenthesis"],
    ["[", "]", "square bracket"],
  ];
  for (const [open, close, name] of pairs) {
    const o = (text.match(new RegExp("\\" + open, "g")) || []).length;
    const c = (text.match(new RegExp("\\" + close, "g")) || []).length;
    if (o !== c) issues.push(`unbalanced ${name} (${o} open, ${c} close)`);
  }
  // NB: guillemets are deliberately NOT checked per-ayah. A quotation legitimately
  // spans consecutive ayat (3:26 opens → 3:27 closes), so a per-ayah check reports
  // dozens of false positives. They are balanced surah-wide in guillemetSpans().
  return issues;
}

// Walk the surah in order, tracking quotation depth across ayah boundaries.
// Reports only genuine defects: a » with nothing open, and a « never closed.
function guillemetSpans(texts) {
  const issues = [];
  let openAt = null; // ayah number where the current quote opened
  for (const { ayah, text } of texts) {
    for (const ch of text) {
      if (ch === "«") {
        if (openAt !== null) {
          issues.push({ ayah, label: `new « opened at ${ayah} while the quote from ayah ${openAt} is still unclosed` });
        }
        openAt = ayah;
      } else if (ch === "»") {
        if (openAt === null) {
          issues.push({ ayah, label: `closing » with no open quotation (stray mark)` });
        } else {
          if (ayah - openAt > 6) {
            issues.push({ ayah, label: `quotation spans ${ayah - openAt + 1} ayat (opened at ${openAt}) — verify it should run that long` });
          }
          openAt = null;
        }
      }
    }
  }
  if (openAt !== null) {
    issues.push({ ayah: openAt, label: `« opened here is never closed anywhere in the surah` });
  }
  return issues;
}

async function main() {
  const svc = serviceClient();

  const { data: surahRow } = await svc
    .from("surahs")
    .select("id, surah_number, name_arabic, name_english, ayah_count")
    .eq("surah_number", SURAH)
    .maybeSingle();
  if (!surahRow) {
    console.error(`Surah ${SURAH} not found.`);
    process.exit(1);
  }

  const { data: ayahs } = await svc
    .from("ayahs")
    .select("id, ayah_number, arabic_text")
    .eq("surah_number", SURAH)
    .order("ayah_number");

  // ── Pre-fetch everything in batches ──
  // Doing this per-ayah meant ~4 sequential round trips × N ayat (824 for
  // Surah 7), which took minutes and timed out. Three batched passes instead.
  const chunk = (arr, n) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));
  const ayahIds = ayahs.map((a) => a.id);

  const allSegments = [];
  for (const part of chunk(ayahIds, 200)) {
    const { data } = await svc.from("segments").select("id, ayah_id, status").in("ayah_id", part).eq("segment_number", 1);
    allSegments.push(...(data ?? []));
  }
  const segByAyah = new Map(allSegments.map((s) => [s.ayah_id, s]));
  const segmentIds = allSegments.map((s) => s.id);

  const allVersions = [];
  for (const part of chunk(segmentIds, 200)) {
    const { data } = await svc
      .from("translation_versions")
      .select("id, segment_id, version_number, haitian_creole_text, translator_notes, source_type, is_current")
      .in("segment_id", part);
    allVersions.push(...(data ?? []));
  }
  const versionsBySeg = new Map();
  for (const v of allVersions) {
    if (!versionsBySeg.has(v.segment_id)) versionsBySeg.set(v.segment_id, []);
    versionsBySeg.get(v.segment_id).push(v);
  }

  const allDenorm = [];
  for (const part of chunk(segmentIds, 200)) {
    const { data } = await svc.from("translation_current").select("segment_id, current_version_id, current_text, status").in("segment_id", part);
    allDenorm.push(...(data ?? []));
  }
  const denormBySeg = new Map(allDenorm.map((d) => [d.segment_id, d]));

  const findings = [];
  const writes = [];
  const termUsage = new Map(); // concept -> Map(variant -> [ayah numbers])
  const orderedTexts = []; // for the surah-wide guillemet span check
  let audited = 0;
  let skipped = 0;

  const structural = { missingSegment: [], missingCurrent: [], missingFlag: [], mismatch: [], empty: [], multiFlag: [] };

  for (const ay of ayahs) {
    const ref = `${SURAH}:${ay.ayah_number}`;

    const seg = segByAyah.get(ay.id);
    if (!seg) {
      structural.missingSegment.push(ay.ayah_number);
      continue;
    }
    if (STATUS === "approved" && seg.status !== "approved" && seg.status !== "final_locked") {
      skipped++;
      continue;
    }

    // ---- LAYER A: structural ----
    const segVersions = versionsBySeg.get(seg.id) ?? [];
    const flagged = segVersions.filter((v) => v.is_current);
    const denorm = denormBySeg.get(seg.id) ?? null;

    // A segment still in draft (ai_drafted / in_review) is SUPPOSED to have no
    // current version — an AI draft is never current. The structural invariant
    // only applies once a segment is approved; for drafts we lint the latest
    // version instead, so a draft can be checked before the sheikh sees it.
    const isApproved = seg.status === "approved" || seg.status === "final_locked";

    let cur = flagged?.[0];
    if (isApproved) {
      if (!flagged || flagged.length === 0) structural.missingFlag.push(ay.ayah_number);
      if (flagged && flagged.length > 1) structural.multiFlag.push(ay.ayah_number);
      if (!denorm) structural.missingCurrent.push(ay.ayah_number);
      if (flagged?.[0] && denorm && denorm.current_version_id !== flagged[0].id) {
        structural.mismatch.push(ay.ayah_number);
      }
    } else if (!cur) {
      cur = segVersions.slice().sort((a, b) => b.version_number - a.version_number)[0];
      // A draft that is current would be a governance violation — flag it.
      if (flagged && flagged.length > 0) structural.multiFlag.push(ay.ayah_number);
    }

    const text = (cur?.haitian_creole_text ?? denorm?.current_text ?? "").toString();
    if (!text.trim()) {
      structural.empty.push(ay.ayah_number);
      continue;
    }
    audited++;
    orderedTexts.push({ ayah: ay.ayah_number, text });

    const enRef = EN[`${SURAH}:${ay.ayah_number}`] ?? "";
    const frRef = FR[`${SURAH}:${ay.ayah_number}`] ?? "";

    // ---- LAYER B: mechanical ----
    const { out: fixed, applied } = applyAutofix(text);
    if (fixed !== text && cur) {
      writes.push({
        ayah: ay.ayah_number,
        segId: seg.id,
        versionId: cur.id,
        ver: cur.version_number,
        before: text,
        after: fixed,
        rules: applied.map((r) => r.id),
        status: seg.status,
      });
      for (const r of applied) {
        findings.push({ ref, ayah: ay.ayah_number, layer: "B-mechanical", severity: "auto", id: r.id, label: r.label, autofix: true });
      }
    }

    for (const rule of REPORT_MECHANICAL) {
      const hits = countMatches(text, rule.re, rule.shield ?? []);
      if (hits.length) {
        findings.push({
          ref,
          ayah: ay.ayah_number,
          layer: "B-mechanical",
          severity: rule.severity,
          id: rule.id,
          label: rule.label,
          detail: [...new Set(hits)].slice(0, 5).join(", "),
          autofix: false,
        });
      }
    }

    // ---- LAYER C: terminology ----
    for (const entry of LEXICON) {
      for (const d of entry.drift) {
        if (d.re.test(text)) {
          findings.push({
            ref,
            ayah: ay.ayah_number,
            layer: "C-terminology",
            severity: "medium",
            id: `term:${entry.concept}`,
            label: `terminology drift on "${entry.concept}" — found "${d.as}"`,
            autofix: false,
          });
          const m = termUsage.get(entry.concept) ?? new Map();
          m.set(d.as, [...(m.get(d.as) ?? []), ay.ayah_number]);
          termUsage.set(entry.concept, m);
        }
      }
      if (entry.canonical.test(text)) {
        const m = termUsage.get(entry.concept) ?? new Map();
        m.set("✓ canonical", [...(m.get("✓ canonical") ?? []), ay.ayah_number]);
        termUsage.set(entry.concept, m);
      }
    }

    // ---- LAYER D: completeness ----
    for (const issue of balanceIssues(text)) {
      findings.push({ ref, ayah: ay.ayah_number, layer: "D-completeness", severity: "high", id: "balance", label: issue, autofix: false });
    }

    if (enRef) {
      // Creole runs longer than English on average; flag only strong outliers.
      // Length ratio is a WEAK signal — Creole/English length varies a lot by
      // verse. It is emitted as a "candidate" for the human meaning pass to
      // adjudicate, never as a defect in its own right.
      const ratio = text.length / enRef.length;
      if (ratio < 0.72) {
        findings.push({
          ref,
          ayah: ay.ayah_number,
          layer: "D-completeness",
          severity: "candidate",
          id: "short-vs-ref",
          label: `short vs Saheeh (${(ratio * 100).toFixed(0)}%) — check for a dropped clause`,
          detail: `EN: ${enRef.slice(0, 160)}`,
          autofix: false,
        });
      } else if (ratio > 2.2) {
        findings.push({
          ref,
          ayah: ay.ayah_number,
          layer: "D-completeness",
          severity: "candidate",
          id: "long-vs-ref",
          label: `long vs Saheeh (${(ratio * 100).toFixed(0)}%) — check for over-amplification`,
          autofix: false,
        });
      }

      const notes = (cur?.translator_notes ?? "").toString();
      for (const trig of SENSITIVE_TRIGGERS) {
        if (trig.re.test(enRef) && !notes.trim()) {
          findings.push({
            ref,
            ayah: ay.ayah_number,
            layer: "D-completeness",
            severity: "medium",
            id: `unnoted:${trig.id}`,
            label: `aqida/fiqh-loaded verse (${trig.id}) with no translator note`,
            detail: trig.note,
            autofix: false,
          });
          break;
        }
      }
    }
  }

  // ---- LAYER D (surah-wide): quotation spans ----
  for (const iss of guillemetSpans(orderedTexts)) {
    findings.push({
      ref: `${SURAH}:${iss.ayah}`,
      ayah: iss.ayah,
      layer: "D-completeness",
      severity: "high",
      id: "guillemet-span",
      label: iss.label,
      autofix: false,
    });
  }

  // ── report ──
  const line = "═".repeat(74);
  console.log(`\n${line}`);
  console.log(`AUDIT — Surah ${SURAH} (${surahRow.name_english ?? surahRow.name_arabic})`);
  console.log(`${audited} segments audited · ${skipped} skipped (not approved) · status filter: ${STATUS}`);
  console.log(line);

  console.log(`\n▌LAYER A — STRUCTURAL INTEGRITY`);
  const structOk = Object.values(structural).every((a) => a.length === 0);
  if (structOk) {
    console.log(`  ✓ clean — every APPROVED segment has exactly one is_current version,`);
    console.log(`    a matching translation_current pointer, and non-empty text.`);
    console.log(`    Draft segments correctly carry no current version (an AI draft is`);
    console.log(`    never current); their latest version was linted instead.`);
  } else {
    for (const [k, v] of Object.entries(structural)) {
      if (v.length) console.log(`  ✗ ${k}: ${v.length} → ${v.slice(0, 30).join(", ")}`);
    }
  }

  const byLayer = (l) => findings.filter((f) => f.layer.startsWith(l));
  const printLayer = (code, title) => {
    const rows = byLayer(code);
    console.log(`\n▌LAYER ${code[0]} — ${title}  (${rows.length} findings)`);
    if (!rows.length) {
      console.log(`  ✓ clean`);
      return;
    }
    const grouped = new Map();
    for (const f of rows) {
      const key = `${f.severity}|${f.label}`;
      grouped.set(key, [...(grouped.get(key) ?? []), f]);
    }
    const order = { high: 0, medium: 1, auto: 2, candidate: 3, low: 4 };
    for (const [key, fs] of [...grouped.entries()].sort(
      (a, b) => (order[a[1][0].severity] ?? 9) - (order[b[1][0].severity] ?? 9)
    )) {
      const [sev, label] = key.split("|");
      const mark = sev === "high" ? "✗" : sev === "auto" ? "→" : "⚑";
      console.log(`  ${mark} [${sev}] ${label}`);
      console.log(`     ${fs.length}× — ${fs.map((f) => f.ref).slice(0, 30).join(", ")}${fs.length > 30 ? " …" : ""}`);
      const detail = fs.find((f) => f.detail)?.detail;
      if (detail) console.log(`     e.g. ${detail.slice(0, 150)}`);
    }
  };

  printLayer("B-mechanical", "MECHANICAL (D1 names, D2 orthography, typography)");
  printLayer("C-terminology", "TERMINOLOGY CONSISTENCY");
  printLayer("D-completeness", "COMPLETENESS & BRACKETS");

  console.log(`\n▌TERMINOLOGY USAGE MAP`);
  for (const [concept, variants] of termUsage) {
    const parts = [...variants.entries()].map(([v, ns]) => `${v} (${ns.length})`);
    const drifted = [...variants.keys()].some((k) => k !== "✓ canonical");
    console.log(`  ${drifted ? "⚑" : " "} ${concept}: ${parts.join("  |  ")}`);
  }

  console.log(`\n${line}`);
  console.log(`AUTO-FIXABLE: ${writes.length} ayat`);
  console.log(`REPORT-ONLY : ${findings.filter((f) => !f.autofix).length} findings`);
  console.log(line);

  if (writes.length) {
    console.log(`\n── proposed mechanical diffs ──`);
    for (const w of writes) {
      console.log(`\n  ${SURAH}:${w.ayah}  [${w.rules.join(", ")}]`);
      console.log(`  OLD: ${w.before}`);
      console.log(`  NEW: ${w.after}`);
    }
  }

  if (JSON_OUT) {
    writeFileSync(
      JSON_OUT,
      JSON.stringify({ surah: SURAH, audited, structural, findings, writes, generated: "scripts/audit-surah.mjs" }, null, 2)
    );
    console.log(`\nJSON written → ${JSON_OUT}`);
  }

  if (!COMMIT) {
    const wouldHold = writes.filter((w) => SKIP.has(`${SURAH}:${w.ayah}`));
    if (wouldHold.length) console.log(`\n--skip would hold: ${wouldHold.map((w) => `${SURAH}:${w.ayah}`).join(", ")}`);
    console.log(`\nDRY RUN — nothing written. Re-run with --commit to apply the ${writes.length - wouldHold.length} mechanical fixes.`);
    return;
  }

  const held = writes.filter((w) => SKIP.has(`${SURAH}:${w.ayah}`));
  const toWrite = writes.filter((w) => !SKIP.has(`${SURAH}:${w.ayah}`));
  if (held.length) console.log(`\nHELD (--skip, judgment pending): ${held.map((w) => `${SURAH}:${w.ayah}`).join(", ")}`);
  console.log(`\nCOMMITTING ${toWrite.length} mechanical fixes as new versions…`);
  for (const w of toWrite) {
    const { data: maxRow } = await svc
      .from("translation_versions")
      .select("version_number")
      .eq("segment_id", w.segId)
      .order("version_number", { ascending: false })
      .limit(1)
      .maybeSingle();
    const nextVer = (maxRow?.version_number ?? w.ver) + 1;

    const { data: inserted, error: insErr } = await svc
      .from("translation_versions")
      .insert({
        segment_id: w.segId,
        version_number: nextVer,
        source_type: "human_edit",
        haitian_creole_text: w.after,
        is_current: false,
        change_reason: `Mechanical normalization (${w.rules.join(", ")}) — scripts/audit-surah.mjs`,
      })
      .select("id")
      .single();
    if (insErr || !inserted) {
      console.error(`  ${SURAH}:${w.ayah}  INSERT FAIL: ${insErr?.message}`);
      continue;
    }

    // Set the flag explicitly (the deployed RPC has drifted before and silently
    // skipped it — log.md Pattern B), THEN let the RPC sync the denorm + status.
    await svc.from("translation_versions").update({ is_current: false }).eq("segment_id", w.segId).eq("is_current", true).neq("id", inserted.id);
    const { error: flagErr } = await svc.from("translation_versions").update({ is_current: true }).eq("id", inserted.id);
    if (flagErr) {
      console.error(`  ${SURAH}:${w.ayah}  FLAG FAIL: ${flagErr.message}`);
      continue;
    }

    const { error: rpcErr } = await svc.rpc("set_current_translation_version", {
      p_segment_id: w.segId,
      p_version_id: inserted.id,
      p_status: w.status,
      p_updated_by: null,
    });
    if (rpcErr) {
      console.error(`  ${SURAH}:${w.ayah}  RPC FAIL: ${rpcErr.message}`);
      continue;
    }

    await svc.from("audit_logs").insert({
      actor_id: null,
      action: "normalized_approved",
      object_type: "segment",
      object_id: w.segId,
      metadata: { surah: SURAH, ayah: w.ayah, fromVersion: w.ver, toVersion: nextVer, rules: w.rules, by: "scripts/audit-surah.mjs" },
    });

    console.log(`  ${SURAH}:${w.ayah}  v${w.ver}→v${nextVer}  OK  [${w.rules.join(", ")}]`);
  }
  console.log(`Done.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
