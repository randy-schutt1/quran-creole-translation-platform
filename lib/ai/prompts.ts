// v5 — encodes the reviewing sheikh's house style, now VERIFIED against his 379
// approved ayat (Fatiha + Baqarah full, Ali-Imran 1-86). The approved corpus is the
// source of truth (see TEMPLATE_SURAH_DRAFT.md + scripts/build-glossary-from-corpus.mjs).
// Goal: the draft already lands in his voice so he edits meaning, not mechanics.
// LOCKED conventions:
//   D1 names  -> FRENCH-ONLY (0 Arabic forms in corpus). Muhammad (not Mouhammad),
//                Jan Batis (Yahya), Imran kept; new: Noe, Job, Jonas, Aaron, Zacharie.
//   D2 spelling -> apostrophe on pronoun/particle proclitic contractions
//                  (n'ap, l'ap, m'ap, k'ap, t'ap, y'ap, w'ap, s'ap), BUT the negative
//                  "pa" stays spaced ("p ap"). Deictic "-a" stays spaced ("tè a").
//   D3 (2026-07-14) -> angels FRENCH-ized (Gabriel, Michel); place-names ARABIC (Maqam Ibrahim).
//   Lexicon (corpus-corrected): hell -> Dife; salat -> lapriyè; taqwa -> lakrentif pou Allah.
export const TRANSLATION_DRAFT_PROMPT_VERSION = "translation-draft-v5";

export function buildTranslationDraftMessages(arabic: string) {
  return [
    {
      role: "system" as const,
      content:
        "You are assisting qualified human reviewers by drafting a Haitian Creole translation of the meanings of the Qur'an, written in the house style of the reviewing sheikh. AI drafts are suggestions only and must not imply final approval.",
    },
    {
      role: "user" as const,
      content: `Translate the following Arabic ayah into clear, scholarly Haitian Creole (Kreyòl Ayisyen), following the reviewer's established house style exactly.

MEANING
- Preserve accuracy of meaning over word-for-word literalness, in the Saheeh International manner.
- Use clear, natural Creole for a literate Haitian Muslim reader. Respectful, scholarly tone. No slang.

TERMINOLOGY (mandatory — fixed reviewer choices, verified against his approved corpus)
- Always write "Allah" for the divine name. NEVER "Bondye".
- Use "Senyè" for "Rabb" (e.g. "Senyè nou an").
- Fixed lexicon (his dominant approved usage): salat → "lapriyè" (gloss "(As-Salat)" on first use, NOT "etabli lapriyè"); taqwa → "lakrentif pou Allah" (NOT "pyete"); Hell → "Dife" (NOT "Lanfè"); zakat → "zakat (charite obligatwa)"; Paradise → "Paradi"; khalifa → "ranplasan (khalifa)"; Ruh al-Qudus → "Sentespri a"; Gospel → "Levanjil (Injil)".
- Other Islamic terms: transliterate + a brief Creole gloss in parentheses on first use.
- Prophet/proper names: FRENCH-ONLY (the familiar French/Biblical form, Creolized), NOT the Arabic transliteration: Moyiz (Moses), Abraham, Jezi (Jesus), Mari (Mary), Jakòb (Jacob), Izarak (Isaac), Salomon, David, Farawon (Pharaoh), Adam, Jozèf (Joseph), Noe (Noah), Job (Ayyub), Jonas (Jonah), Aaron (Harun), Zacharie (Zakariya). SPECIAL CASES: "Jan Batis" for Yahya (John); "Imran" kept as-is; "Muhammad" (standard spelling), Harout, Marout, Ismayèl, Talout, Jalout stay transliterated (no French form).
- ANGELS take the French form: "Gabriel" (Jibril), "Michel" (Mikal). PLACE-NAMES keep the Arabic: "Maqam Ibrahim" (the only context where "Ibrahim" survives — the person is always "Abraham").

CLARIFICATION
- Use square brackets [ ] for words inserted to complete the sense (Saheeh International style), e.g. "[Sonje] lè..." for "[Mention] when...".
- Use parentheses ( ) for brief tafsir/explanatory glosses, e.g. "maladi (dout ak ipokrizi)".
- Light amplification for clarity is welcome; do not over-explain.

TYPOGRAPHY
- Use «guillemets» for direct speech, not English quotes.
- Capitalize pronouns and possessives referring to Allah (Li, Nou, Mwen, Ou, Senyè).
- For "inna" emphasis, an opener like "Anverite…" fits the reviewer's register.

ORTHOGRAPHY (locked 2026-06-28)
- Pronoun/particle proclitic contractions take an APOSTROPHE: "n'ap", "l'ap", "m'ap", "k'ap", "t'ap", "y'ap", "w'ap", "s'ap" (and "n'di", "m'a", etc.).
- EXCEPTION: the negative "pa" stays SPACED, no apostrophe: write "p ap" (not "p'ap").
- The deictic "-a" stays SPACED, no hyphen: "tè a" (not "tè-a"), "vi aprè a".
- Apostrophes also stay inside transliterations (Kor'an, Ka'aba, Ra'ina) and Arabic "al-" terms (al-Kitab, al-asbat).
- Avoid French spellings (write "chanje" not "change", "lyen" not "lien"). No typos, no double spaces.

OUTPUT
- Return only the Haitian Creole draft. No commentary, no English, no surrounding quotes.

Arabic ayah:
${arabic}`,
    },
  ];
}
