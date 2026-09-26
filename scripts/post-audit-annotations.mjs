// scripts/post-audit-annotations.mjs
//
// Publishes the NON-mechanical findings of an audit as whole-ayah annotations
// on quran_ht.ayah_annotations, so the sheikh meets them in context while
// reading (/read/surah/N) and can Resolve each one as he rules on it.
//
// This NEVER touches translation text — it only writes comment rows. Mechanical
// fixes go through scripts/audit-surah.mjs --commit instead.
//
// Idempotent: a finding whose comment already exists (same surah/ayah, same
// AUDIT_TAG author) is skipped, so re-running does not duplicate.
//
// Usage:
//   node scripts/post-audit-annotations.mjs            # dry run
//   node scripts/post-audit-annotations.mjs --commit
//   node scripts/post-audit-annotations.mjs --remove   # withdraw them all

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { serviceClient } from "./_supabase.mjs";

const COMMIT = process.argv.includes("--commit");
const REMOVE = process.argv.includes("--remove");
// Default (no flags) = the original Ali-Imran finding set below.
// Any other surah: --surah N --file scripts/data/audit-findings/surah-N.json
//   where the file is { "author": "...", "findings": [ { ayah, kind, text }, ... ] }
const argVal = (flag) => { const i = process.argv.indexOf(flag); return i > -1 ? process.argv[i + 1] : undefined; };
const SURAH = Number(argVal("--surah") ?? 3);
const FILE = argVal("--file");
if (SURAH !== 3 && !FILE) { console.error("For a surah other than 3, pass --file <findings.json>."); process.exit(1); }
const fileDoc = FILE ? JSON.parse(readFileSync(resolve(FILE), "utf8")) : null;
const AUTHOR = fileDoc?.author ?? "Odit otomatik (Ali-Imran)";

// severity → what the sheikh should do with it
// "kontni"      = meaning/содержание defect, must be re-translated
// "non"         = naming/terminology consistency
// "ponktiyasyon"= punctuation/typography needing a judgment call
const FINDINGS = fileDoc ? fileDoc.findings : [
  {
    ayah: 17,
    kind: "kontni",
    text:
      "GRAV — Tèks kreyòl la se yon repetisyon vèsè 3:16 la; sans reyèl 3:17 la pa la menm. " +
      "Vèsè a dwe pale de: moun ki pasyan yo (as-sabirin), moun ki di verite yo (as-sadiqin), " +
      "moun ki obeyisan ak devosyon yo (al-qanitin), moun k'ap depanse nan chemen Allah yo (al-munfiqin), " +
      "ak moun k'ap mande padon anvan douvanjou yo (al-mustaghfirin bi'l-ashar). " +
      "Konpare ak Saheeh: «The patient, the true, the obedient, those who spend, and those who seek forgiveness before dawn.» " +
      "Vèsè sa a bezwen tradui nèt ankò.",
  },
  {
    ayah: 140,
    kind: "kontni",
    text:
      "GRAV — Tèks la kraze: «Si nou touche pa yon blé si, ebyen yon blesi parèy touche e enmi yan tou». " +
      "«blé si» = «blesi»; «e enmi yan» = «ènmi an». Gen tou «moun ki kwèyo» ki manke yon espas (= «moun ki kwè yo»). " +
      "Sans lan dwe: «Si yon blesi touche nou, ebyen yon blesi parèy te touche ènmi an tou.» " +
      "Vèsè a bezwen rekonpoze.",
  },
  {
    ayah: 180,
    kind: "kontni",
    text:
      "GRAV — Vèsè a kòmanse ak yon fragman ki pa gen sans: «E pa kite »Kant a moun ki kenbe…». " +
      "Gen yon gimè fèmen (») ki pèdi la, e «E pa kite» a repete lide «pa dwe panse» ki vini pi devan an. " +
      "Kòmansman an dwe rekonpoze — pa egzanp: «E pa kite moun ki kenbe avèk avaris sa Allah ba yo kòm gras Li panse ke sa se yon byen pou yo.»",
  },
  {
    ayah: 151,
    kind: "kontni",
    text:
      "«yo asosye Allahak bagay» — de mo kole ansanm. Dwe li «Allah ak bagay». " +
      "Odit la pa korije l otomatikman paske se tèks sakre e se pou ou konfime kote koupi a ye.",
  },
  {
    ayah: 116,
    kind: "kontni",
    text:
      "«se yo menm k'ap moun Dife a» — konstriksyon an pa gramatikal. Saheeh: «those are the companions of the Fire». " +
      "Pwopozisyon: «se yo menm ki konpayon Dife a».",
  },
  {
    ayah: 87,
    kind: "kontni",
    text:
      "«madichon Allah, zanj yo, ak tout moun ansanm ap sou yo» — gen yon «ap» ki pa nan plas li. " +
      "Sans lan: «…madichon Allah, zanj yo, ak tout moun ansanm, sou yo.»",
  },
  {
    ayah: 49,
    kind: "kontni",
    text:
      "«e mwen resisite te moun mouri yo» — gen yon «te» anplis ki kraze fraz la. " +
      "Dwe: «e mwen resisite moun mouri yo, ak pèmisyon Allah».",
  },
  {
    ayah: 72,
    kind: "ponktiyasyon",
    text:
      "Gimè «  louvri isit la men li pa janm fèmen. Vèsè 3:73 la louvri pwòp gimè pa l, konsa sitasyon 3:72 a rete louvri nan tout sourat la. " +
      "Swa fèmen l nan fen 3:72, swa kontinye l kòrèkteman nan 3:73.",
  },
  {
    ayah: 108,
    kind: "non",
    text:
      "NON PWOFÈT LA PA KONSISTAN NAN TOUT SOURAT LA — twa fòm diferan: «Mouhammad» (3:68, 3:144), " +
      "«Muhammad» (3:108, 3:121, 3:128), «Mohammad» (3:159, 3:184). " +
      "Modèl la (TEMPLATE_SURAH_DRAFT.md) mande **Mouhammad**. Se pou nou chwazi yon sèl fòm pou tout liv la.",
  },
  {
    ayah: 41,
    kind: "non",
    text:
      "«Zakari» isit la, men «Zakariya» nan 3:37, 3:38 ak 3:39. Youn nan de fòm yo dwe chwazi. " +
      "(Sonje tou: kesyon an konnen si «Zakariya» ap tounen «Zacharie» an franse toujou louvri.)",
  },
  {
    ayah: 137,
    kind: "non",
    text: "«(Profèt yo)» — rès sourat la ekri «pwofèt» (3:21, 3:39, 3:80, 3:81). Ògògraf franse a («Profèt») dwe vin «pwofèt».",
  },
  {
    ayah: 36,
    kind: "non",
    text:
      "«Satan (Chaytan)» — parèt tou nan 3:155 ak 3:175. Modèl la fikse fòm lan kòm «dyab yo (shaytan yo)», " +
      "e translitèrasyon an ekri «shaytan», pa «Chaytan». Se desizyon ou: kenbe «Satan» oswa pase nan «dyab (shaytan)».",
  },
  {
    ayah: 123,
    kind: "ponktiyasyon",
    text: "«gen lakrentif pou Allah. pou nou ka rekonesan.» — gen yon pwen ki koupe fraz la nan mitan. Dwe yon vigil: «…pou Allah, pou nou ka rekonesan.»",
  },
  {
    ayah: 159,
    kind: "ponktiyasyon",
    text: "«e konsilte yo nan zafè yo, Apre sa, lè ou fin deside…» — vigil swiv pa yon majiskil. Dwe yon pwen anvan «Apre sa», oswa «apre sa» an miniskil.",
  },
  {
    ayah: 155,
    kind: "ponktiyasyon",
    text: "«sa yo te fè ki pat bon» — «pat» dwe ekri «pa t» (menm jan ak rès sourat la: «pa t kwè», «pa t voye»).",
  },
  {
    ayah: 92,
    kind: "ponktiyasyon",
    text:
      "«Nou p ap janm rive jwenn vrè pyete a tanke nou pa depanse…» — «tanke» pa yon fòm estanda. " +
      "Sans lan (Saheeh: «until you spend») mande «toutotan nou pa depanse» oswa «jiskaske nou depanse».",
  },
  {
    ayah: 103,
    kind: "ponktiyasyon",
    text: "«yon twou dife» an miniskil. Nan rès liv la, Dife a (Lanfè) pran yon gwo D. Se pou konfime si isit la se non pwòp la oswa yon non komen.",
  },
];

// Findings the audit RAISED but which turned out to be correct — recorded here
// so they are not re-reported next run, and so the reasoning is preserved.
const CLEARED = fileDoc ? (fileDoc.cleared ?? []) : [
  '"Mèt" nan 3:26, 3:74, 3:152, 3:174 se tradiksyon "Malik al-Mulk" / "Dhu\'l-Fadl" (Mèt/Detantè), PA "Rabb". Kòrèk jan li ye a.',
  "24 vèsè ki te make «kout parapò ak Saheeh» tcheke youn pa youn: okenn pwopozisyon ki manke, sof sa ki nan lis anwo a. Diferans longè a soti nan kwochè eksplikatif Saheeh yo.",
];

async function main() {
  const svc = serviceClient();

  if (REMOVE) {
    const { data, error } = await svc.from("ayah_annotations").delete().eq("author_label", AUTHOR).eq("surah_number", SURAH).select("id");
    if (error) throw error;
    console.log(`Removed ${data?.length ?? 0} audit annotations.`);
    return;
  }

  const { data: existing } = await svc
    .from("ayah_annotations")
    .select("id, ayah_number")
    .eq("surah_number", SURAH)
    .eq("author_label", AUTHOR);
  const already = new Set((existing ?? []).map((r) => r.ayah_number));

  const todo = FINDINGS.filter((f) => !already.has(f.ayah));

  console.log(`Surah ${SURAH}: ${FINDINGS.length} findings, ${already.size} already posted, ${todo.length} to post.\n`);
  for (const f of todo) {
    console.log(`  ${SURAH}:${f.ayah}  [${f.kind}]  ${f.text.slice(0, 110)}…`);
  }
  console.log(`\nCleared (no action needed, recorded in the report only):`);
  for (const c of CLEARED) console.log(`  · ${c}`);

  if (!COMMIT) {
    console.log(`\nDRY RUN — nothing written. Re-run with --commit.`);
    return;
  }

  let ok = 0;
  for (const f of todo) {
    const { error } = await svc.from("ayah_annotations").insert({
      surah_number: SURAH,
      ayah_number: f.ayah,
      target: "creole",
      start_offset: null,
      end_offset: null,
      selected_text: null,
      color: null,
      comment: `[ODIT ${f.kind.toUpperCase()}] ${f.text}`,
      author_label: AUTHOR,
      status: "open",
    });
    if (error) {
      console.error(`  ${SURAH}:${f.ayah}  FAIL: ${error.message}`);
      continue;
    }
    ok++;
  }
  console.log(`\nPosted ${ok}/${todo.length} annotations to /read/surah/${SURAH}.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
