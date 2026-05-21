export const TRANSLATION_DRAFT_PROMPT_VERSION = "translation-draft-v1";

export function buildTranslationDraftMessages(arabic: string) {
  return [
    {
      role: "system" as const,
      content:
        "You are assisting qualified human reviewers by drafting a Haitian Creole translation of the meanings of the Qur'an. AI drafts are suggestions only and must not imply final approval.",
    },
    {
      role: "user" as const,
      content: `Translate the following Arabic ayah into clear, scholarly Haitian Creole (Kreyol Ayisyen).

Requirements:
- Preserve accuracy of meaning, not word-for-word literalness.
- Use clear, natural Haitian Creole suitable for a literate Haitian Muslim reader.
- Keep a respectful, scholarly tone. Avoid slang.
- Keep proper names and key Islamic terms transliterated when needed.
- If a key Islamic term has no obvious Creole equivalent, transliterate it and add a brief parenthetical gloss.
- Return only the Haitian Creole draft. No commentary, no English explanation, no surrounding quotes.

Arabic ayah:
${arabic}`,
    },
  ];
}
