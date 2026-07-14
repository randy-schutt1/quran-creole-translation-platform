// scripts/build-glossary-from-corpus.mjs
//
// Builds the CANONICAL Creole glossary from the sheikh's APPROVED corpus — his
// approvals are the source of truth, not any hand-written spec. For each concept
// (curated Arabic term + candidate Creole renderings) it measures which form he
// actually approved most, with frequency + ayah citations, and emits:
//   - scripts/data/glossary-canonical.json  (machine: fed into drafting + lint)
//   - a readable summary on stdout
//
// Re-run after the imam approves a batch: if his dominant usage shifted, the JSON
// updates and you can bump the prompt/template to match. The corpus is authority.
//
// Names decided but not yet in any approved ayah (Noe, Job, Jonas, Aaron, Zacharie,
// Jan Batis, Imran) are recorded with frequency 0 + a "decision" provenance so the
// draft/lint still enforce them.
//
// Usage:
//   node scripts/build-glossary-from-corpus.mjs                 # build JSON + print (no DB write)
//   node scripts/build-glossary-from-corpus.mjs --seed          # DRY-RUN upsert into glossary_terms
//   node scripts/build-glossary-from-corpus.mjs --seed --commit # actually upsert glossary_terms
//
// READ-ONLY unless --seed --commit.

import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { serviceClient, ROOT } from "./_supabase.mjs";

const SEED = process.argv.includes("--seed");
const COMMIT = process.argv.includes("--commit");
const svc = serviceClient();

// ── Curated concept map. Renderings are candidate regexes; the CORPUS picks the
//    winner. `decided` = a locked form even if 0 approved occurrences yet. ──────
// cat = glossary_terms.category enum.
const CONCEPTS = [
  // Divine / names of Allah
  { key: "Allah", arabic: "الله", translit: "Allah", cat: "names_of_allah",
    forms: [["Allah", /Allah/g], ["Bondye", /Bondye/gi]], note: "Proper name — never translate." },
  { key: "Rabb", arabic: "رب", translit: "Rabb", cat: "names_of_allah",
    forms: [["Senyè", /Senyè/g], ["Seyè", /\bSeyè\b/g]] },
  // Worship
  { key: "salat", arabic: "صلاة", translit: "Salat", cat: "worship",
    forms: [["lapriyè", /lapriy[eè]/gi], ["fè priyè", /f[eè] priy[eè]/gi], ["etabli lapriyè", /etabli lapriy[eè]/gi]],
    gloss: "(As-Salat)", note: "Gloss (As-Salat) on first use. NOT 'etabli lapriyè'." },
  { key: "zakat", arabic: "زكاة", translit: "Zakat", cat: "worship",
    forms: [["zakat (charite obligatwa)", /zakat \(charite obligatwa\)/gi], ["zakat", /\bzakat\b/gi]] },
  { key: "sawm", arabic: "صيام", translit: "Siyam", cat: "worship",
    forms: [["jèn (As-Siyâm)", /j[eè]n[^.]{0,8}\(As-Siy/gi], ["jèn", /\bj[eè]n\b/gi]] },
  { key: "hajj", arabic: "حج", translit: "Hajj", cat: "worship",
    forms: [["Pelerinaj (Hajj)", /Pelerinaj \(Hajj\)/gi], ["Pelerinaj", /Pelerinaj/gi]] },
  // Core beliefs / key concepts
  { key: "taqwa", arabic: "تقوى", translit: "Taqwa", cat: "key_concepts",
    forms: [["lakrentif pou Allah", /lakrentif/gi], ["pyete", /\bpyete\b/gi]],
    note: "His dominant form is 'lakrentif (pou Allah)'; 'pyete' is secondary." },
  { key: "iman", arabic: "إيمان", translit: "Iman", cat: "core_beliefs",
    forms: [["lafwa", /lafwa/gi], ["lafwa (Iman)", /lafwa \(Iman\)/gi]] },
  { key: "islam", arabic: "إسلام", translit: "Islam", cat: "core_beliefs",
    forms: [["Islam (soumisyon)", /Islam \(soumisyon/gi], ["Islam", /\bIslam\b/g]] },
  { key: "shirk", arabic: "شرك", translit: "Shirk", cat: "core_beliefs",
    forms: [["asosye lòt bagay ak Allah", /asosye[^.]{0,20}Allah/gi]] },
  { key: "hanif", arabic: "حنيف", translit: "Hanif", cat: "core_beliefs",
    forms: [["dwat (hanif)", /dwat \(hanif\)/gi], ["hanif", /hanif/gi]] },
  { key: "khalifa", arabic: "خليفة", translit: "Khalifa", cat: "key_concepts",
    forms: [["ranplasan (khalifa)", /ranplasan \(khalifa\)/gi], ["khalifa", /khalifa/gi]] },
  { key: "ahl al-kitab", arabic: "أهل الكتاب", translit: "Ahl al-Kitab", cat: "key_concepts",
    forms: [["Moun Liv la (Ahl al-Kitab)", /Moun Liv la/gi], ["Moun Liv la", /Moun[- ]Liv/gi]] },
  { key: "quran", arabic: "قرآن", translit: "Qur'an", cat: "key_concepts",
    forms: [["Kor'an an", /Kor'an an/g], ["Kor'an", /Kor'?an/g]] },
  { key: "ruh al-qudus", arabic: "روح القدس", translit: "Ruh al-Qudus", cat: "key_concepts",
    forms: [["Sentespri a", /Sentespri/gi]] },
  { key: "injil", arabic: "إنجيل", translit: "Injil", cat: "key_concepts",
    forms: [["Levanjil (Injil)", /Levanjil \(Injil\)/gi], ["Levanjil", /Levanjil/gi]] },
  // Afterlife
  { key: "janna", arabic: "جنة", translit: "Janna", cat: "afterlife",
    forms: [["Paradi", /\bParadi\b/g], ["Jaden (Paradi)", /Jaden \(Paradi\)/g]] },
  { key: "jahannam", arabic: "جهنم", translit: "Jahannam/Nar", cat: "afterlife",
    forms: [["Dife", /\bDife\b/g], ["Lanfè", /Lanf[eè]/g]],
    note: "His dominant term for Hell is 'Dife'; 'Lanfè' is rare." },
  { key: "qiyama", arabic: "قيامة", translit: "Qiyama", cat: "afterlife",
    forms: [["Jou Rezirèksyon an", /Jou Rezir[eè]ksyon/gi]] },
  // People & prophets (D1 French-only; angels French-ized)
  ...[
    ["Musa", "موسى", "Moyiz", /\bMoyiz\b/g, /\bMou?sa\b|\bMouza\b/g],
    ["Ibrahim", "إبراهيم", "Abraham", /\bAbraham\b/g, /\bIbrahim\b(?! *\))/g],
    ["Isa", "عيسى", "Jezi", /\bJezi\b/g, /\bIssa\b|\bIsa\b/g],
    ["Maryam", "مريم", "Mari", /\bMari\b/g, /\bMaryam\b/g],
    ["Yaqub", "يعقوب", "Jakòb", /\bJak[oò]b\b/g, /\bYa'?qoub\b|\bYakoub\b/g],
    ["Ishaq", "إسحاق", "Izarak", /\bIzarak\b/g, /\bIshak\b|\bIshaq\b/g],
    ["Sulayman", "سليمان", "Salomon", /\bSalomon\b/g, /\bSoulaym[aà]n\b/g],
    ["Dawud", "داوود", "David", /\bDavid\b/g, /\bDawoud\b/g],
    ["Firawn", "فرعون", "Farawon", /\bFarawon\b/g, /\bFir'?awn\b/g],
    ["Adam", "آدم", "Adam", /\bAdam\b/g, /\bAdan\b/g],
    ["Yusuf", "يوسف", "Jozèf", /\bJoz[eè]f\b/g, /\bYousou?f\b/g],
    ["Jibril", "جبريل", "Gabriel", /\bGabriel\b/g, /\bJibril\b/g],
    ["Mikal", "ميكائيل", "Michel", /\bMichel\b/g, /\bMikal\b/g],
    // Decided 2026-07-14, likely 0 approved occurrences yet:
    ["Nuh", "نوح", "Noe", /\bNoe\b/g, /\bNouh\b|\bNuh\b/g],
    ["Ayyub", "أيوب", "Job", /\bJob\b/g, /\bAyoub\b|\bAyyub\b/g],
    ["Yunus", "يونس", "Jonas", /\bJonas\b/g, /\bYounous\b|\bYunus\b/g],
    ["Harun", "هارون", "Aaron", /\bAaron\b/g, /\bHaroun\b/g],
    ["Zakariya", "زكريا", "Zacharie", /\bZacharie\b/g, /\bZakariya\b/g],
    ["Yahya", "يحيى", "Jan Batis", /\bJan Batis\b/g, /\bYahya\b|\bJean\b/g],
    ["Imran", "عمران", "Imran", /\bImran\b/g, /\bAmram\b/g],
    ["Muhammad", "محمد", "Muhammad", /\bMuhammad\b/g, /\bMou?hammad\b|\bMohammad\b/g],
  ].map(([key, arabic, translit, primaryRe, altRe]) => ({
    key, arabic, translit, cat: "people_and_prophets",
    forms: [[translit, primaryRe], ["(Arabic form)", altRe]],
    decided: true,
  })),
];

async function fetchApprovedCorpus() {
  // all approved segments -> current text, with surah:ayah label. Live query.
  const { data: ayahs } = await svc.from("ayahs").select("id, surah_number, ayah_number");
  const byId = new Map(ayahs.map(a => [a.id, a]));
  const rows = [];
  const ids = ayahs.map(a => a.id);
  for (let i = 0; i < ids.length; i += 200) {
    const { data: segs } = await svc.from("segments")
      .select("id, ayah_id, status").in("ayah_id", ids.slice(i, i + 200)).eq("segment_number", 1);
    for (const s of (segs || [])) {
      if (s.status !== "approved" && s.status !== "final_locked") continue;
      rows.push({ segId: s.id, ...byId.get(s.ayah_id) });
    }
  }
  // fetch current text per segment via translation_current (denorm = fast)
  const out = [];
  const segIds = rows.map(r => r.segId);
  const textById = new Map();
  for (let i = 0; i < segIds.length; i += 200) {
    const { data: tc } = await svc.from("translation_current")
      .select("segment_id, current_text").in("segment_id", segIds.slice(i, i + 200));
    for (const t of (tc || [])) textById.set(t.segment_id, t.current_text);
  }
  for (const r of rows) {
    const text = textById.get(r.segId);
    if (text) out.push({ ref: `${r.surah_number}:${r.ayah_number}`, surah: r.surah_number, ayah: r.ayah_number, text });
  }
  return out.sort((a, b) => a.surah - b.surah || a.ayah - b.ayah);
}

function analyze(corpus) {
  const blob = corpus.map(c => c.text).join("\n");
  const entries = [];
  for (const c of CONCEPTS) {
    const measured = c.forms.map(([label, re]) => {
      const n = (blob.match(re) || []).length;
      const refs = [];
      for (const row of corpus) { re.lastIndex = 0; if (re.test(row.text)) refs.push(row.ref); if (refs.length >= 8) break; }
      return { label, count: n, refs };
    });
    const ranked = [...measured].sort((a, b) => b.count - a.count);
    const top = ranked[0];
    const totalSeen = measured.reduce((s, m) => s + m.count, 0);
    const standard = totalSeen > 0 ? top.label : c.forms[0][0];
    // gloss-variants (same words, one just adds a parenthetical) aren't real
    // alternatives — normalize away parentheticals + punctuation before comparing.
    const norm = (s) => s.replace(/\([^)]*\)/g, "").replace(/[^a-zàèéòù ]/gi, "").replace(/\s+/g, " ").trim().toLowerCase();
    const stdNorm = norm(standard);
    entries.push({
      key: c.key, arabic: c.arabic, transliteration: c.translit, category: c.cat,
      creole_standard: standard,
      dominant_count: totalSeen > 0 ? top.count : 0,
      alternatives: measured.filter(m => m.label !== standard && m.count > 0 && norm(m.label) !== stdNorm)
        .map(m => `${m.label} (${m.count})`),
      provenance: totalSeen > 0 ? "corpus" : (c.decided ? "decision-2026-07-14" : "curated-default"),
      example_refs: (totalSeen > 0 ? top.refs : []).slice(0, 6),
      note: c.note || null, gloss: c.gloss || null,
    });
  }
  return entries;
}

const corpus = await fetchApprovedCorpus();
const entries = analyze(corpus);

const outDoc = {
  generated_from: "approved corpus (live query)",
  approved_ayat: corpus.length,
  surahs_covered: [...new Set(corpus.map(c => c.surah))].sort((a, b) => a - b),
  prompt_version: "translation-draft-v5",
  entries,
};
const outPath = join(ROOT, "scripts/data/glossary-canonical.json");
writeFileSync(outPath, JSON.stringify(outDoc, null, 2));

console.log(`Approved ayat scanned: ${corpus.length} (surahs ${outDoc.surahs_covered.join(", ")})`);
console.log(`Canonical glossary: ${entries.length} concepts -> ${outPath}\n`);
for (const e of entries) {
  const alt = e.alternatives.length ? `   alt: ${e.alternatives.join(", ")}` : "";
  console.log(`  ${e.transliteration.padEnd(14)} → ${String(e.creole_standard).padEnd(26)} [${e.provenance}, n=${e.dominant_count}]${alt}`);
}

// ── Optional: seed glossary_terms ────────────────────────────────────────────
if (SEED) {
  console.log(`\n${COMMIT ? "SEEDING" : "DRY-RUN seed of"} glossary_terms (${entries.length} rows)...`);
  for (const e of entries) {
    const row = {
      arabic_term: e.arabic, transliteration: e.transliteration,
      haitian_creole_standard: e.creole_standard,
      alternative_terms: e.alternatives.length ? e.alternatives : null,
      category: e.category, status: "approved",
      notes: e.note, usage_guidance: e.gloss ? `First use: add gloss ${e.gloss}.` : null,
    };
    if (!COMMIT) { console.log(`  would upsert: ${e.transliteration} → ${e.creole_standard}`); continue; }
    // upsert by (arabic_term, transliteration) — delete existing then insert (no unique constraint assumed)
    await svc.from("glossary_terms").delete().eq("transliteration", e.transliteration);
    const { error } = await svc.from("glossary_terms").insert(row);
    if (error) console.error(`  FAIL ${e.transliteration}: ${error.message}`);
    else console.log(`  seeded: ${e.transliteration} → ${e.creole_standard}`);
  }
  if (!COMMIT) console.log("\nDRY RUN — no rows written. Add --commit to seed.");
}
