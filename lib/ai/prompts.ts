// v4 — encodes the reviewing sheikh's house style, reverse-engineered from his
// approved al-Baqarah 1-139 (see SHEIKH_STYLE_FEEDBACK_2026-06.md +
// TEMPLATE_SURAH_DRAFT.md). Goal: the draft already lands in his voice so he edits
// meaning, not mechanics.
// LOCKED 2026-06-28 by the sheikh:
//   D1 names  -> FRENCH-ONLY (drop the Arabic transliteration).
//   D2 spelling -> apostrophe on pronoun/particle proclitic contractions
//                  (n'ap, l'ap, m'ap, k'ap, t'ap, y'ap, w'ap, s'ap), BUT the negative
//                  "pa" stays spaced ("p ap", no apostrophe). Deictic "-a" stays
//                  spaced ("tè a", no hyphen).
export const TRANSLATION_DRAFT_PROMPT_VERSION = "translation-draft-v4";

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

TERMINOLOGY (mandatory — these are fixed reviewer choices)
- Always write "Allah" for the divine name. NEVER "Bondye".
- Use "Senyè" for "Rabb" (e.g. "Senyè nou an").
- Transliterate key Islamic terms and add a brief Creole gloss in parentheses on first use, e.g. salat (priyè), taqwa (pyete), Jaden (Paradi), khalifa (ranplasan).
- Prophet/proper names: FRENCH-ONLY (the familiar French/Biblical form, Creolized), NOT the Arabic transliteration. e.g. Moyiz (Moses), Abraham, Jezi (Jesus), Mari (Mary), Jakòb (Jacob), Izarak (Isaac), Salomon. Names with no French form stay transliterated (Mouhammad).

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
