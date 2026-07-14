# Surah Draft Template — Creole Translation House Style

**Use this file every time we draft a new surah.** It encodes the reviewing sheikh's
method, reverse-engineered from his approved Al-Baqarah 1–139 (see
`SHEIKH_STYLE_FEEDBACK_2026-06.md`). Goal: hand him a draft so close to his voice
that he edits *meaning*, not *mechanics* — closing the loop and speeding the process.

The drafting model is **Claude Opus 4.8, in-session** (no API cost — see
`scripts/load-creole-drafts.mjs`). AI only ever produces `ai_generated` drafts;
never `current`, never `approved`. The imam refines and approves.

---

## ✅ Locked conventions (sheikh decisions: 2026-06-28, extended 2026-07-13/14)

> These are now **empirically confirmed against his 379 approved ayat** (Fatiha + Baqarah
> full, Ali-Imran 1–86). See `scripts/analyze-approved-corpus.mjs` +
> `scripts/build-glossary-from-corpus.mjs` — the approved corpus is the source of truth.

- **D1 — Prophet/proper names: FRENCH-ONLY.** Use the familiar French/Biblical form (Creolized),
  drop the Arabic transliteration: **Moyiz, Abraham, Jezi, Mari, Jakòb, Izarak, Salomon, David,
  Farawon, Adam, Jozèf**. Corpus proof: 0 Arabic forms across the approved corpus.
  - **Names new to Al-Imran / Nisa (decided 2026-07-14), French-ized:** **Noe** (Noah/Nuh),
    **Job** (Ayyub), **Jonas** (Jonah/Yunus), **Aaron** (Harun — NOT "Haroun (Aaron)"),
    **Zacharie** (Zakariya).
  - **`Jan Batis`** for Yahya (John) — his call, since bare French "Jean" collides with Creole
    *jan* ("manner/how").
  - **`Imran` kept** (surah 3's namesake) — French "Amram" is obscure.
  - **Names with no French form stay transliterated:** **Muhammad** (standardized spelling — NOT
    Mouhammad/Mohammad), Harout, Marout. **Ismayèl/Ismael** kept.
  - **Talout / Jalout kept as-is** (2:246–251) — Hamidullah keeps Talout (not Saül/Goliath).
- **D2 — Orthography (sheikh-confirmed 2026-06-28, corpus-verified).** Pronoun/particle proclitic
  contractions take an **apostrophe**: **`n'ap`, `l'ap`, `m'ap`, `k'ap`, `t'ap`, `y'ap`, `w'ap`,
  `s'ap`** (straight `'`, never curly). Corpus proof: n'ap 45 / k'ap 63 / y'ap 51 … **0 spaced**.
  **EXCEPTION:** the negative `pa` stays **spaced** — **`p ap`** (79 in corpus, 0 `p'ap`). The
  deictic `-a` stays **spaced** — **`tè a`** (0 hyphens remain). Apostrophes also stay inside
  transliterations (`Kor'an`, `Ka'aba`) and `al-` terms (`al-Kitab`, `al-asbat`).
- **D3 — Angels FRENCH-ized, place-names ARABIC (locked 2026-07-14).** Angels take the French
  form: **Gabriel** (Jibril), **Michel** (Mikal) — corpus proof: 2:97–98. Place-names keep the
  Arabic: **Maqam Ibrahim** (2:125, 3:97) — the *only* place "Ibrahim" survives; the person is
  always "Abraham".

All open naming questions from prior versions are now **closed**. Approved surahs 1–2 were
retro-normalized to all of the above (`scripts/normalize-approved.mjs --surah N --commit`); run the
same on a surah once the imam finishes approving it.

---

## 1. Meaning

- Translate the **meaning**, Saheeh-International manner — accuracy over word-for-word. Reject literal calques (e.g. NOT "soumèt figi l" / submit his face → use "obeyi ak Allah antyèman").
- Audience: a literate Haitian Muslim. Respectful, scholarly, slightly **oral/sermon** register. No slang.
- **Triangulate two references** (both already in the DB per ayah — feed them into the draft):
  - **Saheeh International (EN)** → sentence *structure* + the `[ ]` interpolations.
  - **Hamidullah (FR)** → the *voice*. When in doubt about phrasing, track Hamidullah.

## 2. Fixed terminology (mandatory — never drift)

Frequencies below are from his **approved corpus** (surahs 1–3). Where an earlier hand-written
guess disagreed with the corpus, the corpus wins — those three rows are marked ⟳.

| Concept | Use | Notes |
|---|---|---|
| Divine name | **Allah** | NEVER "Bondye" (413 Allah / 0 Bondye) |
| Rabb | **Senyè** | "Senyè nou an" (63 / 0 other) |
| salat ⟳ | **lapriyè**; gloss `(As-Salat)` on first use | Corpus: lapriyè 10 > "fè priyè"/As-Salat 7. NOT "etabli lapriyè". |
| zakat | **zakat (charite obligatwa)** | |
| taqwa ⟳ | **lakrentif pou Allah** | Corpus: lakrentif 18 > pyete 8. "pyete" is the secondary form. |
| Paradise | **Paradi** / **Jaden (Paradi)** | Paradi 7, Jaden 3 |
| Hell-fire ⟳ | **Dife** / **Dife a** | Corpus: Dife 16 ≫ Lanfè 3. Lead with Dife; "Lanfè (Jahannam)" only if he later prefers it. |
| khalifa | **ranplasan (khalifa)** | |
| Ruh al-Qudus | **Sentespri a** | he replaced "Lespri Sen (Ruh al-Qudus)" |
| those who submit | **moun ki soumèt (Mizilman)** | keep "soumèt" for islām/muslim specifically |
| Ka'aba | **Kay la (Ka'aba)** | |
| Ahl al-Kitab | **Moun Liv la (Ahl al-Kitab)** | |
| Qur'an | **Kor'an an** | |
| Scripture / Torah | **Liv la** / **Lekriti a** | Gospel → **Levanjil (Injil)** |
| Resurrection | **Jou Rezirèksyon an** | |
| Satan(s) | **dyab yo (shaytan yo)** | |
| angels | **Gabriel** (Jibril), **Michel** (Mikal) | D3: French-ized (2:97–98) |
| hanif | **dwat (hanif)** | + note: "vire nèt soti nan fo dye pou monoteyis pi" |

**General rule for Islamic terms:** transliterate + brief Creole gloss in parentheses **on first use** (e.g. `Tawaf (toune)`, `sibgha (mak)`, `asbat (desandan yo)`).

## 3. Clarification typography

- **Square brackets `[ ]`** = words inserted to complete the sense (Saheeh style): `[Sonje] lè…` for "[Mention] when…". Keep these verbatim where the AI/Saheeh has them.
- **Parentheses `( )`** = brief tafsir/explanatory gloss: `maladi (dout ak ipokrizi)`.
- Light amplification welcome; do **not** over-explain.

## 4. Register & punctuation

- **«guillemets»** for direct speech. NEVER English `"…"` curly quotes.
- **Capitalize** divine pronouns/possessives: **Li, Nou, Mwen, Ou, Senyè** (when they refer to Allah).
- **"Anverite…"** opener for *inna* emphasis.
- **Opening conjunction** where the Arabic begins with *wa* / connective: start the ayah with **E…**, **Men…**, or **Ebyen…** (he adds these constantly).
- **Vocative "O"** in supplication: **"O Senyè nou!"**, **"O Senyè mwen!"**.
- Expressive **"!"** is in-register on exclamatory verses — use sparingly, like he does.

## 5. Orthography (clean = fewer of his passes)

- Apply **D2** uniformly: apostrophe contractions `n'ap`/`l'ap`/`k'ap`/`t'ap`/`y'ap`/`m'ap`/`w'ap`/`s'ap`; but `p ap` spaced and `tè a` spaced.
- **No French spellings:** `chanje` not "change", `lyen` not "lien", `pasyon` not "passion".
- **Zero** typos, double spaces, stray `=`/`.`, or random mid-word capitals. The draft must be mechanically spotless — *his* step is where noise enters, so ours must not add any.

## 6. Flag the loaded verses

Set `flag_for_imam: true` **and** write a one-line Creole `note` whenever an ayah carries
ʿaqīda / fiqh weight. Pre-seed the note so he doesn't re-derive it. Known triggers seen so far:
`istawa` (keep literal, no ta'wil), `kursi`, `sihr`/magic, `Ruh al-Qudus`, `sibgha`, `hanif`,
divine attributes, anything where Creole word-choice changes doctrine, and genuine Creole
ambiguity (e.g. `nou` = "we" vs "you-pl", as in 2:139).

---

## 7. Output shape (per `scripts/data/TRANSLATION_GUIDE.md`)

Author drafts as JSON, then load with `node scripts/load-creole-drafts.mjs <file.json>`:

```json
{
  "surah_number": 3,
  "ayahs": [
    {
      "ayah_number": 1,
      "arabic": "…",
      "creole": "…draft following §1–§6…",
      "notes": "Creole note IF sensitive; else omit",
      "confidence": 0.92,
      "flag_for_imam": false
    }
  ]
}
```

- Never write over an `approved`/`final_locked` segment (the loader refuses; don't fight it).
- One Opus draft per ayah is enough — he expects to do the human pass.

---

## 8. Pre-load self-check (run mentally before saving)

- [ ] Allah everywhere? Senyè for Rabb?
- [ ] Prophet names follow **D1**? Islamic terms transliterated + glossed on first use?
- [ ] `[ ]` for sense-completion, `( )` for tafsir? «guillemets» for speech?
- [ ] Divine pronouns capitalized? Opening conjunction where Arabic has *wa*?
- [ ] Phrasing checked against Hamidullah (FR) + Saheeh (EN)?
- [ ] **Mechanically spotless** — no French spellings, no stray capitals/spaces/English words?
- [ ] Sensitive verse → `flag_for_imam: true` + Creole note?

> **Status 2026-07-14:** D1/D2/D3 + the corpus lexicon are all locked; the prompt is at
> `translation-draft-v5`. This template is the **single source of truth** for every remaining
> surah. Keep it synced with reality: after the imam approves a batch, re-run
> `scripts/build-glossary-from-corpus.mjs` — if his usage has shifted, update the §2 table and
> bump the prompt version. The corpus, not this doc, is the ultimate authority.
