# Audit — Surah 3, Āl ʿImrān (200 ayat, all `approved`)

**Date:** 2026-08-13
**Scope:** every approved segment of Surah 3, across four layers — structural integrity,
mechanical conventions, terminology consistency, and meaning verified against both stored
references (Saheeh International EN + Hamidullah FR).
**Tooling:** `scripts/audit-surah.mjs` (new, reusable per-surah) + a full in-session
verse-by-verse reading of all 200 ayat alongside both references.

**Fix policy applied (user decision):** unambiguous mechanical defects were auto-applied as new
append-only versions. Everything touching meaning, naming, or an open convention question is
reported here and posted as an in-app annotation for the sheikh — **no meaning was changed by
this audit**.

---

## Result at a glance

| Layer | Outcome |
|---|---|
| **A · Structural integrity** | ✅ Clean before and after. 200/200 segments have exactly one `is_current` version, a matching `translation_current` pointer, and non-empty text. Corpus-wide recheck: **1191/1191 correct, 0 desynced.** |
| **B · Mechanical** | **31 ayat auto-fixed** (see below). 1 defect left for the sheikh (`Allahak`, 3:151). |
| **C · Terminology** | No real drift. The 4 flagged `Mèt` hits were **false positives** — see *Cleared* below. |
| **D · Completeness / meaning** | **17 findings** requiring the sheikh, incl. **1 critical content error (3:17)**. 24 length-ratio candidates checked individually and cleared. |

---

## 1. Auto-applied mechanical fixes (31 ayat)

Each written as a **new** `translation_versions` row (append-only, history preserved) and promoted
through `set_current_translation_version`, so both sources of truth stayed in lockstep. All are
audit-logged with `action = normalized_approved` and the rule list that fired.

| Rule | Ayat |
|---|---|
| `curly-apostrophe` — `’` → ASCII `'` | 3:10, 20, 52, 70, 73, 75, 78, 106, 116, 153, 154, 171, 177, 179, 185 |
| `clitic-hyphen` — `fi-n`→`fin`, `pou-n`→`pou n`, `do-l`→`do l`, `e-n`→`e n` | 3:52, 80, 82, 100, 106 |
| `common-typo` — `oken`→`okenn`, `pròp`→`pwòp`, `jwen`→`jwenn`, `tète`→`tèt`, `n'aq`→`n'ap` | 3:69, 111, 135, 154, 165, 179 |
| `bracket-padding` — `( se` → `(se` | 3:20, 73, 101 |
| `missing-space-bracket` — `yo[lòt`, `(Muhammad)nan`, `bon(move` | 3:54, 121, 155 |
| `deictic-hyphen` — `li-a` → `li a` | 3:38, 119, 180 |
| `p-ap-spaced` — `p'ap` → `p ap` (sheikh's explicit exception) | 3:177 |
| `kap-contraction` — `kap` → `k'ap` | 3:162 |
| `multi-space` | 3:151 |

**On the curly apostrophe:** ASCII `'` is canonical — the already-normalized Surahs 1–2 use it
**207 times with zero curly variants**. Surah 3 had 16 curly, Surah 4 has 7. Left alone these
render as two different glyphs in the printed book.

---

## 2. Findings for the sheikh (17) — posted as annotations on `/read/surah/3`

Each is an open, whole-ayah annotation authored as *"Odit otomatik (Ali-Imran)"*, so he meets it
in context while reading and can **Resolve** it as he rules. Re-runnable without duplicating
(`scripts/post-audit-annotations.mjs`; `--remove` withdraws them).

### Critical — content

- **3:17 — an entire ayah's meaning is missing.** The approved Creole is a near-verbatim restatement
  of 3:16 ("those who say: Our Lord, we believe, forgive us…"). The actual content of 3:17 —
  *as-sābirīn, as-sādiqīn, al-qānitīn, al-munfiqīn, al-mustaghfirīn bi'l-asḥār* (the patient, the
  truthful, the devoutly obedient, those who spend, those who seek forgiveness before dawn) —
  **does not appear anywhere in the verse.** This needs a fresh translation, not an edit.

### Serious — garbled text

- **3:140** — `Si nou touche pa yon blé si, ebyen yon blesi parèy touche e enmi yan tou`.
  `blé si`→`blesi`, `e enmi yan`→`ènmi an`, plus `kwèyo`→`kwè yo`. Needs recomposition.
- **3:180** — opens `E pa kite »Kant a moun ki kenbe…` — a stray closing `»` and a fragment that
  duplicates the later `pa dwe panse`.
- **3:151** — `asosye Allahak bagay` → `Allah ak bagay`. Not auto-fixed: the split point is inferred,
  and this is sacred text.
- **3:116** — `se yo menm k'ap moun Dife a` is ungrammatical (Saheeh: *companions of the Fire*).
- **3:87** — `ak tout moun ansanm ap sou yo` — stray `ap`.
- **3:49** — `mwen resisite te moun mouri yo` — stray `te`.
- **3:72** — `«` opened and never closed; 3:73 opens its own quote, so the span runs to the end of
  the surah.

### Naming consistency

- **The Prophet's name appears in three spellings**: `Mouhammad` (3:68, 3:144), `Muhammad`
  (3:108, 3:121, 3:128), `Mohammad` (3:159, 3:184). The template mandates **Mouhammad**. This is
  the highest-value consistency fix in the surah — it will recur in every subsequent surah unless
  settled now.
- **3:41** `Zakari` vs `Zakariya` (3:37–39).
- **3:137** `(Profèt yo)` — French spelling; the rest of the surah uses `pwofèt`.
- **3:36** `Satan (Chaytan)` (also 3:155, 3:175) — the template fixes this as `dyab yo (shaytan yo)`,
  and the transliteration is `shaytan`, not `Chaytan`.

### Punctuation / register

- **3:123** stray full stop mid-sentence · **3:159** comma followed by a capital · **3:155** `pat`→`pa t`
  · **3:92** `tanke` is non-standard (Saheeh: *until you spend*) · **3:103** lowercase `dife` where the
  rest of the corpus capitalizes `Dife` for Hell.

---

## 3. Cleared — raised by the audit, verified correct

Recorded so they are not re-litigated:

- **`Mèt` at 3:26, 3:74, 3:152, 3:174 is correct.** The lexicon check flagged it as drift from
  `Senyè` (Rabb), but in all four places it renders *Mālik al-Mulk* / *Dhu'l-Faḍl* — "Owner /
  Possessor", not *Rabb*. The rule, not the translation, was wrong.
- **All 24 "short vs Saheeh" length candidates were read individually.** No dropped clauses beyond
  those listed above. The length gap is an artifact of Saheeh's bracketed glosses
  (`[O Muḥammad]`, `[i.e., the Qur'ān]`), which the Creole legitimately does not carry.

Length ratio is therefore a **weak** signal and is emitted at `candidate` severity only — it points
the human pass at verses to read, it is never a defect on its own.

---

## 4. What this says about the pipeline

1. **The dual-source-of-truth invariant is holding.** The `log.md` 2026-07-08 desync class has not
   recurred — 1191/1191 correct. The explicit-flag-then-RPC write pattern works; every new writer
   must keep using it.
2. **The sheikh's substance is sound; the surface is where defects live.** Every finding above is
   mechanical, orthographic, or a transcription slip — except 3:17, which is an editing accident
   (a verse pasted over its neighbour), not a translation error.
3. **3:17 is the argument for the completeness layer.** No mechanical lint would ever have caught it:
   the text is well-formed, correctly spelled, and conventionally perfect. Only reading it against
   the reference exposes it. Worth running this layer on every surah before it is considered done.
4. **Naming needs a decision, not a lint.** Three spellings of the Prophet's name survived 200
   approved ayat. The open D1 questions (angels, place-names, Imran/Yahya/Zakariya) compound this.

---

## 5. Reusing this

```bash
node scripts/audit-surah.mjs --surah 4              # dry-run report
node scripts/audit-surah.mjs --surah 4 --commit     # apply mechanical fixes only
node scripts/audit-surah.mjs --surah 5 --status any # audit drafts, not just approved
```

⚠️ Surah 4 (an-Nisāʾ) is **deliberately untouched** — the sheikh is still working in it. A dry run
shows one `Bondye` at 4:5 and two double-spaces. Audit it once he marks it complete.
