// scripts/lint-creole.mjs
//
// Convention lint for the Creole translation. Encodes the sheikh's LOCKED rules
// (verified against his approved corpus — see build-glossary-from-corpus.mjs) so
// mechanical drift is caught BEFORE a draft is loaded and BEFORE an ayah is approved.
//
// ERROR = hard house-style violation (blocks: exit code 1).
// WARN  = worth a look, not blocking.
//
// Usage:
//   node scripts/lint-creole.mjs scripts/data/translations/surah-004.partA.json  # lint a draft file
//   node scripts/lint-creole.mjs --surah 4                                        # lint DB current text
//   node scripts/lint-creole.mjs --surah 2 --approved-only
//
// READ-ONLY. Never writes.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// ── Rules ────────────────────────────────────────────────────────────────────
// Each rule: { id, sev, re, msg, fix? }. `re` must be global. Matches inside
// parenthetical Arabic glosses like "(al-Kitab)" are tolerated where noted.
const ARABIC_NAME = [
  [/\bMou?sa\b|\bMouza\b/g, "Moyiz"],
  [/(?<!Maqam )\bIbrahim\b/g, "Abraham (person) — keep only in 'Maqam Ibrahim'"],
  [/\bIssa\b/g, "Jezi"],
  [/\bMaryam\b/g, "Mari"],
  [/\bYa'?qoub\b|\bYakoub\b/g, "Jakòb"],
  [/\bIshak\b|\bIshaq\b/g, "Izarak"],
  [/\bSoulaym[aà]n\b/g, "Salomon"],
  [/\bDawoud\b/g, "David"],
  [/\bFir'?awn\b/g, "Farawon"],
  [/\bJibril\b/g, "Gabriel"],
  [/\bMikal\b/g, "Michel"],
  [/\bMou?hammad\b|\bMohammad\b/g, "Muhammad"],
  [/\bHaroun\b/g, "Aaron"],
  [/\bNouh\b|\bNuh\b/g, "Noe"],
  [/\bAyoub\b|\bAyyub\b/g, "Job"],
  [/\bYounous\b|\bYunus\b/g, "Jonas"],
  [/\bYousou?f\b/g, "Jozèf"],
  [/\bYahya\b/g, "Jan Batis"],
  [/\bJean\b/g, "Jan Batis"],
  [/\bZakariya\b/g, "Zacharie"],
];
const FRENCH_SPELLING = [
  [/\bchange\b/gi, "chanje"], [/\blien\b/gi, "lyen"], [/\bpassion\b/gi, "pasyon"],
  [/\bpiety\b/gi, "pyete/lakrentif"], [/\bchemin\b/gi, "chemen"],
];
const ENGLISH_INJECT = [/\bburn\b/gi, /\bthe\b/g, /\band\b/g, /\bwith\b/gi];

const RULES = [
  { id: "no-bondye", sev: "ERROR", re: /Bondye/gi, msg: "use 'Allah', never 'Bondye'" },
  // JS \b is unreliable next to accented vowels (treats the final consonant of
  // "soumèt" as isolated), so require a real space/open-delimiter before the clitic.
  { id: "contraction-spaced", sev: "ERROR", re: /(?:^|[\s(«])([nlmktysw]) (ap|a|di)\b/g,
    msg: "proclitic contraction must use an apostrophe (e.g. n'ap, l'ap, m'a)" },
  { id: "neg-pa-apostrophe", sev: "ERROR", re: /\bp'ap\b/g, msg: "negative 'pa' stays SPACED: write 'p ap' (not p'ap)" },
  { id: "deictic-hyphen", sev: "ERROR", re: /[a-zàèéòù]-(an?|yo)\b/gi, msg: "deictic stays spaced: 'tè a' not 'tè-a'" },
  { id: "curly-apostrophe", sev: "WARN", re: /’/g, msg: "use a straight apostrophe '" },
  { id: "english-quotes", sev: "WARN", re: /[“”]/g, msg: "use «guillemets» for speech, not curly quotes" },
  { id: "straight-dquote", sev: "WARN", re: /"/g, msg: "use «guillemets» for speech, not straight \" quotes" },
  { id: "double-space", sev: "ERROR", re: / {2,}/g, msg: "double space" },
  { id: "space-before-punct", sev: "ERROR", re: / +([,;.!?»])/g, msg: "space before punctuation" },
  { id: "space-in-paren", sev: "ERROR", re: /\( +| +\)/g, msg: "space just inside parentheses" },
  { id: "stray-equals", sev: "ERROR", re: /=/g, msg: "stray '=' (deictic typo like 'latè=a')" },
  { id: "etabli-lapriye", sev: "WARN", re: /etabli lapriy[eè]/gi, msg: "prefer 'lapriyè (As-Salat)' over 'etabli lapriyè'" },
];

// ── Lint one text; return array of findings ──────────────────────────────────
function lintText(ref, text) {
  const out = [];
  const push = (sev, id, hit, msg) => out.push({ ref, sev, id, hit, msg });
  for (const r of RULES) {
    r.re.lastIndex = 0;
    const hits = text.match(r.re);
    if (hits) for (const h of new Set(hits)) push(r.sev, r.id, JSON.stringify(h), r.msg);
  }
  for (const [re, fix] of ARABIC_NAME) {
    re.lastIndex = 0; const hits = text.match(re);
    if (hits) for (const h of new Set(hits)) push("ERROR", "arabic-name", h, `use French form → ${fix}`);
  }
  for (const [re, fix] of FRENCH_SPELLING) {
    re.lastIndex = 0; const hits = text.match(re);
    if (hits) for (const h of new Set(hits)) push("ERROR", "french-spelling", h, `Creole spelling → ${fix}`);
  }
  for (const re of ENGLISH_INJECT) {
    re.lastIndex = 0; const hits = text.match(re);
    if (hits) for (const h of new Set(hits)) push("WARN", "english-word", h, "possible injected English word — check");
  }
  return out;
}

// ── Sources ──────────────────────────────────────────────────────────────────
async function fromFile(path) {
  const doc = JSON.parse(readFileSync(resolve(path), "utf8"));
  const surah = doc.surah_number;
  return (doc.ayahs || []).map(a => ({ ref: `${surah}:${a.ayah_number}`, text: String(a.creole ?? "") }));
}
async function fromDb(surah, approvedOnly) {
  const { serviceClient } = await import("./_supabase.mjs");
  const svc = serviceClient();
  const { data: ayahs } = await svc.from("ayahs").select("id, ayah_number")
    .eq("surah_number", surah).order("ayah_number", { ascending: true });
  const rows = [];
  for (const a of ayahs) {
    const { data: seg } = await svc.from("segments").select("id, status")
      .eq("ayah_id", a.id).eq("segment_number", 1).maybeSingle();
    if (!seg) continue;
    if (approvedOnly && seg.status !== "approved" && seg.status !== "final_locked") continue;
    const { data: tc } = await svc.from("translation_current")
      .select("current_text").eq("segment_id", seg.id).maybeSingle();
    let text = tc?.current_text ?? null;
    // Not yet promoted to current (e.g. a freshly-drafted surah): fall back to the
    // latest ai_generated draft so the gate is usable before approval too.
    if (!text) {
      const { data: latest } = await svc.from("translation_versions")
        .select("haitian_creole_text")
        .eq("segment_id", seg.id).order("version_number", { ascending: false }).limit(1).maybeSingle();
      text = latest?.haitian_creole_text ?? null;
    }
    if (text) rows.push({ ref: `${surah}:${a.ayah_number}`, text });
  }
  return rows;
}

async function main() {
  const args = process.argv.slice(2);
  const surahIdx = args.indexOf("--surah");
  const approvedOnly = args.includes("--approved-only");
  let rows;
  if (surahIdx !== -1) rows = await fromDb(Number(args[surahIdx + 1]), approvedOnly);
  else {
    const file = args.find(a => !a.startsWith("--"));
    if (!file) { console.error("Usage: lint-creole.mjs <file.json> | --surah N [--approved-only]"); process.exit(2); }
    rows = await fromFile(file);
  }

  const findings = rows.flatMap(r => lintText(r.ref, r.text));
  const errors = findings.filter(f => f.sev === "ERROR");
  const warns = findings.filter(f => f.sev === "WARN");

  for (const f of findings) console.log(`  ${f.sev === "ERROR" ? "✗" : "⚠"} ${f.ref.padEnd(8)} [${f.id}] ${f.hit}  — ${f.msg}`);
  console.log(`\n${rows.length} ayat scanned · ${errors.length} errors · ${warns.length} warnings`);
  process.exit(errors.length > 0 ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(2); });
