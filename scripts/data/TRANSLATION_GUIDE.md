# Juz Amma — Haitian Creole Meaning Translation Guide

You are producing a careful **Haitian Creole (Kreyòl Ayisyen) meaning-based translation**
of the Holy Qur'an for a Muslim community in Haiti. This is sacred text; accuracy of
meaning is paramount. A human imam will review everything — your job is to give him an
accurate, natural, faithful first draft, with honest flags where he should look closely.

## Method (follow exactly)

1. Read the Arabic of each ayah carefully (from `scripts/data/juz-amma-source.json`).
2. Anchor the meaning in established, sound Qur'anic scholarship and widely accepted
   faithful translations (e.g. Saheeh International, Abdel Haleem, Pickthall) and the
   mainstream tafsir tradition (Ibn Kathir, al-Tabari, al-Sa'di). Use the *agreed plain
   meaning*. Do NOT invent, speculate, editorialize, or add interpretation beyond what
   mainstream scholarship supports.
3. Render that meaning in clear, natural, dignified Haitian Creole that an ordinary
   Haitian speaker understands. Translate **sense-for-sense**, not awkward word-for-word —
   but never paraphrase loosely, never omit content, never add content.
4. Where the Arabic is elliptical and translators conventionally supply an implied word,
   you may add a minimal bracketed clarification, e.g. `[yo]`, `[Allah]`. Keep additions
   minimal and clearly bracketed.

## Term standard (use these consistently across every surah)

- Divine name **Allah** → keep as **"Allah"** (do NOT translate to "Bondye").
- **Rabb** → **"Senyè"** (Lord). "Rabb al-'alamin" → "Senyè tout lemonn".
- **ar-Rahman ar-Rahim** → "Ki Gen Anpil Mizèrikòd, Ki Plen Mizèrikòd".
- Believers (mu'minun) → "kwayan yo"; to believe → "kwè".
- Disbelievers (kafirun) → "moun ki pa kwè yo" (or "enkredil yo" when natural).
- Day of Judgment / Recompense (Yawm ad-Din) → "Jou Jijman an".
- Day of Resurrection (Yawm al-Qiyama) → "Jou Rezirèksyon an".
- Paradise (Janna) → "Paradi"; the Garden(s) → "Jaden yo".
- Hellfire (Jahannam / an-Nar) → "Lanfè"; the Fire → "Dife a".
- Prophet → "Pwofèt la"; Messenger (Rasul) → "Mesaje a".
- Lord's signs / ayat → "siy yo".
- Keep proper nouns transliterated naturally: Fir'awn → "Farawon", Thamud → "Tamoud",
  'Ad → "Aad", Musa → "Mouza/Moyiz" (use "Mouza"), Iblis → "Iblis", Quraysh → "Koreich".
- Worship/technical terms: keep the Arabic with a short Creole gloss the first time it
  appears in a surah, e.g. "lapriyè (Salat)", "zakat (charite obligatwa)". After the
  first use, the short form is fine.

## Important data notes

- The basmala ("Bismillah ar-Rahman ar-Rahim") is **NOT** a numbered ayah in this dataset.
  Ayah 1 is the first real verse. Do NOT add a basmala. Translate only the numbered ayahs
  present in the source file.
- Copy the `arabic` field exactly from the source — do not alter the Arabic.

## Output format

For each surah you are assigned, write a JSON file to
`scripts/data/translations/surah-<NUM>.json` where `<NUM>` is zero-padded to 3 digits
(e.g. `surah-078.json`, `surah-103.json`). Create the `scripts/data/translations/`
directory if needed.

Shape:

```json
{
  "surah_number": 78,
  "ayahs": [
    {
      "ayah_number": 1,
      "arabic": "<copy exactly from source>",
      "creole": "<your Haitian Creole translation>",
      "notes": "<short note for the imam if a term/meaning choice matters; else \"\">",
      "confidence": 0.92,
      "flag_for_imam": false
    }
  ]
}
```

- Set `flag_for_imam: true` (and lower `confidence`) for any ayah whose meaning is
  contested among scholars, that involves a significant term/theology choice, or where
  you are genuinely unsure. Be honest — the imam relies on these flags.
- Include **every** ayah of each assigned surah. Do not skip any. Verify your ayah count
  matches the source's `ayah_count`.
