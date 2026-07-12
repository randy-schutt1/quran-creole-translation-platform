# Analysis — The Sheikh's Haitian-Creole Translation Method (Surah al-Baqarah 1–72)

**Date:** 2026-06-21
**Corpus:** All currently **approved** segments of Surah 2, ayat **1–72** (72 ayat, segment 1 each).
**Sources read:** `translation_versions` full history per ayah (AI draft → human edits), `translator_notes`, `lib/ai/prompts.ts`, `IMAM_GUIDE.md`, `AI_PROMPTS.md`.
**Purpose:** Reverse-engineer *how* the sheikh translates so future AI first-drafts can be authored in his voice — cutting his editing time — plus an honest assessment of the method.

---

## 1. What the data shows about the pipeline

Every approved ayah went through the same shape:

1. An **AI draft** (`source_type = ai_generated`) is generated.
   - Ayat **2:1–2:5** were drafted by `openrouter:openai/gpt-4.1-nano` (low quality, conf 0.85).
   - From roughly **2:6 onward** drafts are `anthropic:claude-opus-4-8 (in-session, no API cost)` — markedly better baselines (conf 0.90–0.95).
2. The sheikh edits, producing one or more `human_edit` versions ("Reviewer draft save").
3. The final `human_edit` is marked **current** and the segment status set to **approved**.

So his real work is **editing a draft**, not translating from blank. The closer the draft already sits to his conventions, the fewer passes he makes. That is the lever for saving him time.

A few ayat (e.g. 2:62) show v1=v2=v3 identical then a divergent v4 — i.e. repeated saves with no change before the substantive pass. Minor churn, not a problem.

---

## 2. The method, extracted (the "how")

### 2.1 Terminology & names — *consistent and deliberate*
- **"Allah", never "Bondye".** The nano drafts used "Bondye" (2:9 v1: *"Yo ap fè twonpri Bondye"*); he systematically replaces it with **Allah**. This is a firm doctrinal choice.
- **"Senyè"** = *Rabb* ("Senyè nou an", "Senyè yo-a").
- **Islamic terms: transliterate + parenthetical Creole gloss.**
  - `salat(priyè yo)` (2:3), `Jaden (Paradi)` (2:25), `khalifa` → *"yon ranplasan (khalifa)"* (2:30), `Sabeyen` (2:62).
- **Prophet names: Arabic transliteration + French gloss in parens.** `Mousa (Moïse)` (2:67), `Mouhammad` (2:23). Note the correction `Adan`→`Adam` across 2:31 v2→v3 — he migrated from phonetic-Creole toward Arabic-standard spelling.

### 2.2 Translation philosophy — *meaning-based but amplified, Saheeh-International style*
- **Bracketed interpolations** to complete the sense, exactly the Saheeh-International convention:
  - 2:3 *"de depanse **[nan obeyisans ak Allah]**"*; 2:22 *"pandan nou konnen **[byen]**"*; 2:30 / 2:67 *"**[Sonje]** lè..."* (= "[Mention] when...").
- **Parenthetical glosses** that fold in tafsir meaning: 2:10 *"yon maladi **(dout ak ipokrizi)**"*; 2:4 *"sa ki te desann (revele) baw la **(Kor'an nan)**"*; 2:5 *"**( nan vi prezan sa, ak nan lavi ki gen pou vin aprè lanmò-a )**"*.
- **He often amplifies beyond the AI draft** for vividness/clarity. 2:17: AI gave *"li kite yo nan fènwa kote yo pa wè anyen"*; he expanded to *"abandone yo nan yon fè nwa konplètman, kote yo pa ka wè anyen menm."*

### 2.3 Register & typography — *formal, reverent*
- **Capitalized divine pronouns/possessives**: `Li`, `Nou`, `Mwen`, `Mwen menm`, `Senyè` when they refer to Allah.
- **French «guillemets»** for direct speech, not English quotes — used consistently.
- **Reverence openers** added in edit: *"Men anverite…"*, *"Anverite…"* (for *inna*).
- No slang; scholarly tone, matching the AI prompt's instruction.

### 2.4 Scholarly notes — *a real strength*
On theologically loaded ayat he records `translator_notes` and flags the imam:
- 2:26 — *fasiqin* = "moun ki soti deyò obeyisans Allah; egareman an se konsekans pwòp chwa yo" + ⚑ flag.
- 2:29 — *istawa ila as-sama'*: deliberately keeps the **literal** "Li monte vè syèl la" **without ta'wil**, leaving the theological formulation to the imam + ⚑ flag.
- 2:30 — *khalifa* = "ranplasan/jeran, lyetnan sou tè-a".

This shows awareness of where a Creole word choice carries *ʿaqīda* weight — and a humble "defer to the imam" instinct.

### 2.5 Reference triangulation
The platform stores **French (Hamidullah)** and **English (Saheeh International)** per-ayah references. The output bears clear fingerprints of both (bracketed clarifications = Saheeh; *"Moïse"*, *"O les fils d'Israël"* phrasing = Hamidullah). He is cross-checking against established translations, not improvising.

---

## 3. Assessment — what's good, what's weak

### Positive ✅
1. **Principled, stable terminology** (Allah / Senyè / transliterate-plus-gloss). This is the hardest thing to get consistent across a mushaf, and he has it.
2. **A recognized, defensible methodology** (Saheeh-International bracketed amplification) rather than ad-hoc paraphrase.
3. **Genuine scholarly care** on sensitive verses (istawa, fasiqin, khalifa), with notes and imam-flags. This is exactly right.
4. **Readable and natural** for a literate Haitian Muslim — the stated audience.
5. **Reference-anchored** (FR + EN), reducing the risk of solo drift.

### Weak / risk ⚠️
1. **Orthography is not standardized.** He mixes elision styles freely: `pap` / `p ap` / `p'ap`, `n'di` / `n ap` / `n'ap`, `k'ap`, `t'ap`; and hyphenates deictics inconsistently: `dife-a`, `tè-a`, `limyè yo-a`, even a stray `latè=a` (2:40 note). None of this follows the standard IPN / Akademi Kreyòl Ayisyen orthography. Over 6,236 ayat this will read as inconsistent.
2. **Typos survive into `approved` status** — a QA gap, because "approved" should be clean: `obeyisana` (2:3, → obeyisans), `de depanse` (2:3), `m oun` with an internal space (2:26), `pam i` (2:62 v4, → pami), double spaces in several ayat.
3. **French interference** leaks into the register: `change` (Creole = *chanje*), `piety`/`pyete` drift, `lien` (→ *lyen*).
4. **Same construction rendered differently** in nearby ayat (`oken` vs `okenn`; `pap` vs `p ap`) — no fixed rule.
5. **Variable verbosity**: some ayat are tightly literal, others heavily amplified, with no stated convention for when to use brackets `[ ]` vs parens `( )` vs inline expansion.

**Net:** The *substance* of his method is sound and scholarly. The *surface* (orthography, typos, register consistency) is where the work loses polish — and it's exactly the part a better drafting pipeline can fix for him.

---

## 4. Recommendations — so future AI drafts land in his voice

The goal: hand him a draft so close to his conventions that he edits *meaning*, not *mechanics*.

1. **Encode his conventions into the AI draft prompt** (`lib/ai/prompts.ts`), not just "scholarly Creole":
   - Always **Allah** (never Bondye); **Senyè** for *Rabb*.
   - Transliterate Islamic terms **+ parenthetical Creole gloss** on first use.
   - Prophet names as **Arabic (French)**: *Mousa (Moïse)*, *Adam*, *Ibrahim (Abraham)*.
   - **Saheeh-style `[ ]` interpolations** to complete sense; tafsir glosses in `( )`.
   - **«guillemets»** for speech; **capitalize divine pronouns** (Li, Nou, Mwen, Senyè).
   - Reverence opener for *inna* ("Anverite…").
2. **Feed the FR (Hamidullah) + EN (Saheeh) references into the draft call** as anchors — they already live in the DB per ayah. This is the single biggest quality lever.
3. **Build a glossary/style-guide from these 72 ayat** (a fixed lexicon: taqwa→pyete, salat→salat(priyè), kufr→pa kwè/rechte, etc.) and pass it to every draft so terminology never drifts.
4. **Pre-seed `translator_notes`** for known sensitive terms (istawa, khalifa, fasiqin, kursi, etc.) so he doesn't re-derive them.
5. **Keep drafts orthographically clean** — pick ONE elision convention and apply it uniformly. Do **not** replicate his typos. Cleaner input = fewer of his passes. (Recommend confirming the target orthography with him: standardized IPN vs. his French-influenced apostrophe style — this is his call.)
6. **Add a lightweight pre-approval lint** (double spaces, stray `=`, common misspellings) so typos can't reach `approved`.

> Items 1–4 are mechanical and high-leverage; #5 needs one decision from the sheikh (which orthography is canonical) before automating.
