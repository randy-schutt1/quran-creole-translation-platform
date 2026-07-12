# AI_PROMPTS

**Project:** Haitian Creole Qur'an Meanings Translation Review Platform

This document tracks AI prompt versions used by the platform. AI output is always a draft or suggestion. AI must never approve, lock, publish, or silently replace human-reviewed translation text.

---

## translation-draft-v4 (current)

**Used by:** `lib/ai/prompts.ts` (`TRANSLATION_DRAFT_PROMPT_VERSION = "translation-draft-v4"`)

**Purpose:** Encodes the sheikh's **locked conventions** (decided 2026-06-28 after reviewing approved al-Baqarah 1–139 — see `SHEIKH_STYLE_FEEDBACK_2026-06.md` and `TEMPLATE_SURAH_DRAFT.md`, which is the canonical drafting spec for all remaining surahs).

**What v4 locks (supersedes v2's name rule and settles the orthography question)**

- **D1 — Prophet/proper names → FRENCH-ONLY.** Use the familiar French/Biblical Creolized form and drop the Arabic transliteration: Moyiz, Abraham, Jezi, Mari, Jakòb, Izarak, Salomon, David. Names with no French equivalent stay transliterated (Mouhammad, Harout, Marout). *(This reverses v2's "Arabic (French)" rule — e.g. "Mousa (Moïse)" is now just "Moyiz".)* Still open with the sheikh: angels (Gabriel/Michel applied tentatively), place names (Maqam Ibrahim kept as-is), Talout/Jalout (kept as-is), Imran/Yahya/Zakariya.
- **D2 — Orthography → apostrophe proclitic contractions:** n'ap, l'ap, m'ap, k'ap, t'ap, y'ap, w'ap, s'ap (straight apostrophe `'`, not curly `’`). Exceptions stay **spaced**: the negative "p ap" (sheikh's explicit call) and the deictic "tè a" (never "tè-a"). Apostrophes inside transliterations (Kor'an, Ka'aba, Ra'ina) and al- terms are untouched.
- **Terminology updates:** salat → "fè priyè … (As-Salat)" (not "etabli lapriyè"); Ruh al-Qudus → "Sentespri a".

Everything else carries over from v2 (Allah never Bondye; Senyè for *Rabb*; transliterate-plus-gloss; Saheeh `[ ]` / tafsir `( )`; «guillemets»; capitalized divine pronouns; "Anverite…" for *inna*).

**Corpus normalization (2026-07-12):** approved surahs 1 and 2 were retro-normalized to D1/D2 via `scripts/normalize-approved.mjs` (append-only new versions, audit-logged). The same script (`--surah N`) can normalize future surahs after approval.

**Still not wired:** feeding per-ayah French (Hamidullah) + English (Saheeh) references into the draft call; a shared glossary; a pre-approval lint gate.

---

## translation-draft-v2

**Used by:** `lib/ai/prompts.ts` (`TRANSLATION_DRAFT_PROMPT_VERSION = "translation-draft-v2"`)

**Purpose:** Same as v1, but the prompt now encodes the reviewing sheikh's **house style**, reverse-engineered from his approved al-Baqarah 1–72 (see `ANALYSIS_BAQARAH_TRANSLATION_STYLE.md`). Goal: drafts land in his voice so he edits meaning, not mechanics.

**What v2 adds over v1**

- **Terminology (fixed reviewer choices):** always "Allah" (never "Bondye"); "Senyè" for *Rabb*; transliterate Islamic terms + brief Creole gloss in parens on first use (salat (priyè), taqwa (pyete), khalifa (ranplasan)); prophet names as Arabic (French) — Mousa (Moïse), Adam, Mouhammad.
- **Clarification:** Saheeh-International `[ ]` interpolations to complete sense; `( )` for tafsir glosses; light amplification allowed.
- **Typography:** «guillemets» for speech; capitalize divine pronouns (Li, Nou, Mwen, Ou, Senyè); "Anverite…" register for *inna*.
- **Orthography:** clean, internally consistent, avoid French spellings (chanje not change). *No* specific elision standard is mandated — canonical orthography (standard IPN vs the sheikh's apostrophe style) is still pending his decision.

**Not yet wired (pending sheikh's input on the analysis recommendations):** feeding the per-ayah French (Hamidullah) + English (Saheeh) references into the draft call; a shared glossary; pre-seeded translator notes for sensitive terms; a pre-approval lint.

Governance and model configuration are unchanged from v1 (below).

---

## translation-draft-v1

**Used by:** `lib/ai/prompts.ts`

**Purpose:** Generate a Haitian Creole draft translation of the meanings of one Arabic ayah for human review.

**Governance**

- The prompt explicitly frames the output as reviewer assistance.
- The output is stored as `ai_suggestions.status = drafted`.
- A matching `translation_versions` row is created with `source_type = ai_generated`.
- Promotion to review only makes the AI draft current; human approval still requires reviewer/admin actions.

**Core instructions**

- Preserve accuracy of meaning, not word-for-word literalness.
- Use clear, natural Haitian Creole suitable for a literate Haitian Muslim reader.
- Keep a respectful, scholarly tone.
- Keep proper names and key Islamic terms transliterated when needed.
- Return only the Haitian Creole draft.

**Model configuration**

The active provider/model are runtime settings:

- `ai_provider`: `openrouter` or `vercel_ai_gateway`
- `ai_model`: default model id
- `ai_model_candidates`: comma-separated model ids for UI testing
- `ai_temperature`: default temperature from `0` to `2`

Secrets stay in environment variables, not database settings:

- `OPENROUTER_API_KEY`
- `AI_GATEWAY_API_KEY`

