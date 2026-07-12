# Feedback Report — The Sheikh's Creole Translation Method (Al-Baqarah 1–139)

**Date:** 2026-06-28
**Corpus:** 136 **approved** segments of Surah 2, ayat **1–139** (gaps still in review: 73, 106, 131).
**Method:** Read every approved ayah's full version history (AI draft → his `human_edit`) plus `translator_notes`. Compared his edits against the AI draft to isolate *what he changes and why*.
**Supersedes:** `ANALYSIS_BAQARAH_TRANSLATION_STYLE.md` (1–72 only). The 73–139 material — drafted at higher quality and edited more heavily — changes several earlier conclusions.
**Purpose:** A clean, evidence-based read of his method so future drafts land closer to his voice, and a reusable template (`TEMPLATE_SURAH_DRAFT.md`) can drive the pipeline.

---

## 0. Headline

The **substance** of his method is excellent and has matured: principled theology, real scholarly care, and a clear two-source triangulation (Saheeh structure + Hamidullah voice). The **surface** has gotten *noisier*, not cleaner — his edits now inject mechanical errors (autocorrect/dictation artifacts, stray capitals, even English words). The single biggest time-saver is no longer "improve the draft's meaning" (the drafts are already good) — it's **lock the unsettled conventions** (prophet names above all) and **add an automated cleanup lint** so his edits don't introduce typos that reach `approved`.

---

## 1. Objectively true (the facts, not opinion)

1. **He edits a draft; he does not translate from blank.** 100% of 73–139 had exactly one Opus AI draft, then 1–2 of his `human_edit` versions. The draft is the floor; his pass is meaning + voice + theology.
2. **Draft quality is high and consistent.** From ~2:6 onward all drafts are `anthropic:claude-opus-4-8`, confidence 0.90–0.95. Many ayat he passes with a near-identical light touch (e.g. 2:107, 2:115, 2:121, 2:138 — unchanged or one-word).
3. **He triangulates two reference works.** Saheeh-International gives the *structure* (the `[Sonje]`/`[Mention]` bracketed interpolations, which he keeps verbatim). Hamidullah (French) gives the *voice* — when he rewrites heavily, the result tracks Hamidullah's phrasing and even sentence order (e.g. 2:90 "Ala yon vye bagay…", 2:120 "se direksyon Allah la, ki se vrè direksyon an").
4. **Heavier editing post-72.** In 1–72 his edits were mostly mechanical. From ~2:75 on, ~40% of ayat are *moderate-to-heavy rewrites* (2:75, 2:85, 2:90, 2:93, 2:108, 2:112), not tweaks.
5. **Theological flagging is consistent and deliberate.** He records `translator_notes` + an imam-flag on exactly the loaded verses: 2:87 (Ruh al-Qudus), 2:102 (sihr / Harout-Marout), 2:104 (Ra'ina), 2:138 (sibgha), 2:139 (the "nou" ambiguity). This is genuinely good scholarship.

---

## 2. What's good ✅

1. **Principled, doctrine-aware terminology.** Allah (never Bondye), Senyè = Rabb, transliterate-plus-gloss for Islamic terms — rock-solid across 139 ayat. This is the hardest thing to keep consistent over a mushaf and he has it.
2. **Right instinct on sensitive verses.** Keeps `istawa` literal without ta'wil, flags sihr/Ruh al-Qudus/sibgha for the imam, writes a Creole note explaining the issue. Exactly the humility the task needs.
3. **Natural, expressive register.** He upgrades the AI's flatter prose to a more oral, sermon-like Creole: opening conjunctions ("E…", "Men…", "Ebyen…"), vocatives ("O Senyè nou!"), rhetorical "!" — it reads aloud well, which matters for this audience.
4. **He fixes real draft errors.** 2:139 — the AI repeated "aksyon pa nou pou nou" twice; he correctly split it to "…pa ou pou ou." He catches meaning bugs the draft misses.
5. **Meaning over calque.** He rejects over-literal renderings: "soumèt figi l" (submit his face) → "obeyi ak Allah antyèman" (2:112). Good translator judgment.

---

## 3. What's bad / risky ⚠️

1. **🔴 His edits inject mechanical noise — this is the new #1 problem.** The 73–139 set has errors that did **not** exist in the AI draft and reached `approved` anyway. Strong fingerprints of mobile autocorrect / dictation:
   - **English words injected:** 2:95 "Allah konnen **burn** moun" ; 2:86 "chatiman moun **as** yo".
   - **Garbled tokens:** 2:91 "**opera an** nou te touye" ; 2:86 "soulaje**.** pou yo" (stray period mid-clause).
   - **A correct word broken:** 2:82 AI "bon zèv" → his "**bò- zèv**" (he damaged a right answer).
   - **Random mid-sentence capitals:** "tou **P**iti" (2:88), "**J**an" (2:75), "**MEN**" (2:120), "**M**algre" (2:92).
   This means *cleaner drafts alone won't fix QA* — the noise enters at his step. A lint gate is now essential.
2. **🔴 Prophet-name convention is NOT settled — and is actively drifting.** The earlier analysis said "Arabic (French)": *Mousa (Moïse)*. His recent work contradicts that and contradicts itself:
   - Arabic-primary: 2:124 "Ibrahim (Abraham)", 2:87 "Mousa (Moyiz)"
   - French-primary (order flipped!): 2:108 "Moyiz (Mousa)", 2:136 "Moyiz", "Jezi (Issa)", "Izarak (Ishak)"
   - French only (Arabic dropped): 2:130/2:133/2:135 "Abraham", "Jakòb"
   By 2:136 he flipped an entire verse to French-primary. **The current prompt instruction (Arabic-primary) is the one he overrides most often.** This is the highest-value single decision to lock.
3. **Orthography still unstandardized, and now mixed within single verses.** Elision: `n'ap` / `n ap` / `p ap` / `p'ap` appear side-by-side (2:110, 2:112). Deictic `-a`: `tè-a` / `tè a` / `nou-an` / `-an` all coexist. Curly `'` apostrophes and curly `"…"` English quotes (2:93) leak in alongside his own «guillemets» rule.
4. **He occasionally degrades the draft.** Beyond 2:82, some rewrites trade a clean AI sentence for a wordier, error-prone one. Net meaning is usually equal or better; net *surface* is often worse.
5. **`salat` rendering wobbles.** AI "etabli lapriyè (Salat)" → he variously uses "fè priyè nou regilyèman (As-Salat)" (2:83), "fè priyè nou (As-Salat)" (2:110). He clearly prefers **"fè priyè … (As-Salat)"** over "etabli lapriyè" — the draft should adopt his form.

---

## 4. What needs tweaking (actionable, ranked by leverage)

| # | Action | Who decides | Leverage |
|---|--------|-------------|----------|
| 1 | **Lock the prophet-name rule** (one of: Arabic-primary / French-primary / French-only). His trend points to **French-primary with Arabic in parens on first mention** — recommend that, but it's his call. | **Sheikh** | 🔴 Highest |
| 2 | **Add a pre-approval lint** (English-word detector, stray-capital detector, double-space, stray `=`/`.`, `bò zèv`-type known breaks). Block `approved` until clean. | Build | 🔴 Highest |
| 3 | **Pick one elision + deictic convention** and apply it in every draft (recommend his curly-apostrophe `n'ap`/`p'ap` + hyphen-`a` deictic, since that's his most frequent). | Sheikh confirms | 🟠 High |
| 4 | Bake his settled preferences into the draft prompt: `fè priyè … (As-Salat)`; opening conjunctions where the Arabic has *wa*; "Sentespri a" for Ruh al-Qudus; vocative "O" in du'a. | Build | 🟠 High |
| 5 | **Always feed FR (Hamidullah) + EN (Saheeh) refs into the draft call.** They're in the DB per ayah. This is what he's manually triangulating — give the draft the same anchors and his rewrites shrink. | Build | 🟠 High |
| 6 | Pre-seed `translator_notes` for known sensitive terms so he doesn't re-derive them (kursi, istawa, sihr, sibgha, hanif, asbat…). | Build | 🟡 Medium |

> Items 2, 4, 5, 6 are mechanical and high-leverage — build them. Items 1 and 3 each need **one sentence from the sheikh** before they can be automated. Those two decisions are the gate to "getting the formula down."

---

## 5. The formula (what a good draft = his approved, distilled)

> **Saheeh-International structure + Hamidullah voice + fixed Islamic lexicon + clean orthography + flags on loaded verses.**

Concretely, his approved text ≈ the AI draft when the draft already:
1. uses the `[Sonje]`-style bracket interpolations (Saheeh),
2. phrases the prose the way Hamidullah does (anchor on the FR ref),
3. opens with the connective the Arabic *wa* implies,
4. uses his fixed lexicon (§ glossary in the template),
5. is mechanically spotless,
6. carries a Creole `translator_note` + flag on any theology/fiqh-loaded verse.

This is now encoded in `TEMPLATE_SURAH_DRAFT.md`. Two blanks remain (prophet names, elision standard) — fill them with the sheikh's answers and the formula is closed.
