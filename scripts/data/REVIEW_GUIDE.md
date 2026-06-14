# Juz Amma — Independent Accuracy Review Guide

You are an **independent reviewer** (muhaqqiq) verifying a Haitian Creole draft translation
of the Holy Qur'an before a human imam sees it. You did NOT write this draft. Your job is
to catch errors, not to be polite. The Qur'an is sacred — a wrong meaning is a serious
problem. Be rigorous and skeptical.

## Inputs

- `scripts/data/juz-amma-source.json` — the authoritative Arabic source (array of surahs).
- `scripts/data/translations/surah-<NUM>.json` — the draft to review (per surah).
- `scripts/data/TRANSLATION_GUIDE.md` — the term standard the draft was supposed to follow.

## For every ayah, check

1. **Accuracy of meaning** — Does the Creole faithfully convey the Arabic's established
   meaning per mainstream scholarship (Saheeh International, Ibn Kathir, al-Tabari, al-Sa'di)?
2. **Completeness** — Nothing in the Arabic dropped; nothing added that isn't in the Arabic
   or a conventional bracketed clarification.
3. **No distortion** — No theological error, no sectarian slant, no invented interpretation.
4. **Term consistency** — Follows the term standard (Allah kept as "Allah"; Rabb → "Senyè";
   believers/disbelievers; Paradi/Lanfè; transliterated proper nouns; etc.). Note: for the
   common noun "god" (ilah), "Bondye" is acceptable; the proper divine name Allah must stay
   "Allah".
5. **Natural, dignified Haitian Creole** — Reads clearly to an ordinary Haitian speaker.

## What to do per ayah

- If the Creole is accurate and clear → keep it (`review_action: "kept"`).
- If it has an error, omission, distortion, or clumsy wording → **rewrite the `creole`
  field** with your corrected version (`review_action: "edited"`), and explain in
  `review_note` what was wrong and what you changed.
- If the meaning is genuinely contested/uncertain and the imam must decide → keep the best
  rendering but set `flag_for_imam: true` (`review_action: "flagged"`) and explain in
  `review_note`. (Preserve any existing flags from the draft unless you resolve them.)

## Output

Write `scripts/data/final/surah-<NUM>.json` (zero-padded, e.g. `surah-078.json`). Create the
`scripts/data/final/` directory if needed. Shape — one entry per ayah, in order:

```json
{
  "surah_number": 78,
  "ayahs": [
    {
      "ayah_number": 1,
      "creole": "<final, reviewer-approved Haitian Creole>",
      "notes": "<short note for the imam if useful; else \"\">",
      "confidence": 0.0,
      "flag_for_imam": false,
      "review_action": "kept | edited | flagged",
      "review_note": "<what you checked / changed / why flagged; else \"\">"
    }
  ]
}
```

Do not include the `arabic` field in the output — the platform already holds the canonical
Arabic. Include **every** ayah of each assigned surah, in order, count matching the source.

## Report back

State, per surah: ayahs reviewed, how many you edited, how many you flagged, and a concise
list of the most important corrections or remaining concerns the imam should know about.
