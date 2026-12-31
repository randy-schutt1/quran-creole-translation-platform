# log.md — running work log

Reverse-chronological. One entry per meaningful session. Keep it short; link commits.

---

## 2026-07-12 — Normalized approved surahs 1–2 to locked conventions (D1/D2)

Approved Baqarah predated the sheikh's 2026-06-28 locks and was inconsistent — both
internally (103 ayat `n'ap` vs 34 `n ap` vs 37 `tè-a` hyphens) and against approved
surah 3 (drafted post-lock, already clean). Reworked `scripts/normalize-approved.mjs`
(its D2 direction was **inverted** — it applied all-spaced elisions from before the
apostrophe lock; now applies apostrophes, parameterized `--surah N`) and committed:

- **Surah 2: 161 ayat, surah 1: 1 ayah** — new append-only `human_edit` versions,
  status stays `approved`, audit-logged (`normalized_approved`). Changes: curly→straight
  apostrophes (pinned `'` — the whole pipeline emits straight); `n ap`→`n'ap` etc.;
  `p'ap`→`p ap`; `tè-a`→`tè a`; D1 French-only names (Mousa/Moïse→Moyiz, Ibrahim→Abraham,
  Issa→Jezi, Yakoub/Yakòb/Ya'qoub→Jakòb, Maryam→Mari, Dawoud→David, Ishak→Izarak,
  Soulaymàn→Salomon); English “”→«guillemets» (2:93, 2:98); typo fixes (obeyisana,
  mange→manje, jetel→jete l, "Pat' dakò"→"pa t dakò", injected "burn" dropped in 2:95,
  vi-n→vin, fi-n→fin, double spaces, paren/punct spacing).
- **Surah 3 NOT touched** (user call — 120 ayat still ai_drafted; its 80 approved ayat
  need only ~10 cosmetic glyph fixes; run `node scripts/normalize-approved.mjs --surah 3
  --commit` after the imam finishes it).
- **Verified:** `reconcile-current.mjs` → 0 desynced (937 rows); re-run of normalize
  → Changed: 0 (idempotent); pattern re-scan of approved 1–2 → clean.
- **Left for the sheikh (report-only):** 2:57 `lama-n` (manna spelling?), 2:86 "moun as
  yo" + 2:91 "opera an" (garbled autocorrect), 2:125 "Maqam Ibrahim" (place-name
  exemption open), Talout/Jalout kept (2:246–251), Gabriel/Michel angel names tentative.
- **Blocking the Fatihah+Baqarah production draft:** 23 Baqarah ayat still `in_review`
  (73, 106, 131, 146, 154, 157, 168, 174, 180, 181, 188, 189, 192, 198, 204, 205, 212,
  223, 225, 234, 238, 248, 266). Imam must approve these; then compile via the book
  builder (`contentSource: "approved"`).
- Doc sync: `AI_PROMPTS.md` now documents v4 (was stale at v2 with the reversed name
  rule); `lib/ai/prompts.ts` header comment fixed (said v3, constant is v4).

---

## 2026-07-10 — DEPLOYED: audit hardening + Accept & Approve fix (merge bc6d185)

`fix/audit-hardening` merged to main and deployed to production. Deploy checklist done:
- `AUTH_COOKIE_SECRET` rotated to a fresh random value in Vercel prod (sensitive vars
  pull as empty via CLI — that's write-only by design, not "missing"). **All sessions
  invalidated — everyone signs in again once.**
- Migration `0008_harden_public_read` applied — verified: anon-key PostgREST read of
  `translation_current` now returns 401 permission denied.
- Deployed RPC `set_current_translation_version` verified to match 0006/0007 (sets
  `is_current`) — the log.md 2026-07-09 "redeploy the RPC" follow-up is CLOSED.
- Prod smoke: `/login` 200, gate redirects work, and a cookie forged with the old dev
  fallback secret is rejected.

---

## 2026-07-10 — "Accept & Approve reverts my edit" (imam triage) — root cause + fix

**Reported:** imam edits a verse, saves ("Save & Approve" works), then the verse reverts
to the original AI text.

**Root cause (CONFIRMED in prod audit_logs, 3:57 tonight):** after a save, the workbench's
**Accept & Approve** button re-appeared (its condition was `currentText !== latestAIText`,
which is true exactly when the imam's edit is current) — but that button promotes the
**latest AI draft**, not the text on screen. Audit trail: `saved_draft_and_approved v3`
→ `accepted_and_approved v2 (AI)` → re-saved v4 → `accepted_and_approved v2` again → v5.

**Fixes (branch `fix/audit-hardening`):**
1. `promoteAIDraftToReview` now refuses to demote a current human_edit / import / restore
   (audits `promote_ai_draft_blocked`) — protects every caller.
2. Workbench renders Accept & Approve only when the current version is absent or itself
   ai_generated (new `currentSourceType` prop). Verified in browser: hidden on 3:57
   (human edit current), still shown on 3:100 (unpromoted AI draft).
3. New `scripts/restore-imam-edits.mjs` (dry-run default) finds/reverts AI-over-newer-human
   promotions. **Prod scan 2026-07-10: 0 verses currently reverted** — the imam re-saved
   each one, so no data repair needed; his edits are all current.

---

## 2026-07-09 — Full audit + hardening pass (branch `fix/audit-hardening`)

Deep audit of write paths, read paths, auth, and scripts. Fixes are **code-only** —
no scripts were run, no DB writes, no migrations applied; approved ayat untouched.

**Security:**
- `resetSystemAction` / `deleteProjectDataAction` / `clearCacheAction` had **no auth
  check** — any shared-password holder could wipe the corpus via a direct server-action
  POST (middleware only gates /admin *pages*). Now require the signed admin cookie
  (`lib/actions/admin.ts`), same for `updateSetting` (`lib/actions/settings.ts`).
- Shared-gate sessions granted `admin` role to every APP_PASSWORD holder, making
  `requireRole("admin")` (final-lock, unlock) a no-op. `lib/auth/roles.ts` now derives
  roles from the signed cookie role ("a" → admin; "u" → reviewer/translator).
- `AUTH_COOKIE_SECRET` fell back to a hardcoded dev constant — in production anyone
  could forge an admin cookie. `lib/auth/gate.ts` now fails closed in production.
- Login is now rate-limited (10/IP/15min) — the shared password was brute-forceable.
- **`0008_harden_public_read.sql` (NOT YET APPLIED):** `translation_current` was
  world-readable via the public anon key (`using (true)` policy + anon grant) — the
  whole unpublished corpus was dumpable without the password. Apply the migration,
  and re-run 0007 if the deployed RPC still lacks the is_current fix.

**Correctness / integrity:**
- **1000-row cap:** unpaginated `segments` selects in `getReaderSurahIndex`,
  `getSurahs`, `getSurahTotals`, and both export queries silently truncate at 1000
  rows — at 883 segments we were days from wrong progress counts and **approved ayat
  silently missing from exports** (Surah 3 import would cross the cap). All now page
  via `lib/db/fetch-all.ts`; approved-content export throws instead of exporting a
  partial book.
- `requestAIDraft` ignored the version-insert error → reported "Draft generated"
  when nothing persisted (double-click race). Now checked + retried once on the
  version-number collision; same retry added to `writeTranslationVersion`.
- `writeTranslationVersion` demoted the old current **before** inserting — a failed
  insert left the segment with no current version (the log.md Pattern-B shape).
  Reordered: insert (flag off) → explicit demote/promote → RPC.
- `createTranslationVersion(setCurrent)` inserted with `is_current=true`, violating
  the one-current index whenever a current existed — **Restore could never work**.
  Fixed with the same insert-then-promote pattern.
- Review-queue approve/reject/lock/unlock updated `segments.status` only, leaving
  `translation_current.status` stale; `reconcile-current.mjs --write` would then
  push the stale status back and **un-approve the verse**. Review actions now sync
  the denorm status, and reconcile prefers `segments.status`.
- Reader/book/surah views picked `segments[0]` from the embed (unordered) — now
  explicitly pick `segment_number = 1`.

**Scripts:**
- `apostrophe-fix-surah003.mjs` UPDATEd version text in place — blocked row-by-row by
  the append-only trigger while still rewriting the JSON sources (silent divergence).
  Rewritten: appends new draft versions, skips approved/current, JSON rewritten only
  after a clean DB pass.
- `promote-drafts-to-review.mjs` now dry-runs by default and refuses to demote a
  current `human_edit`.
- `normalize-approved.mjs` now uses MAX+1 version numbers and sets `is_current`
  explicitly (RPC-drift immune).

**Deploy checklist:** set `AUTH_COOKIE_SECRET` (required in prod now) · apply
migration 0008 · verify deployed RPC matches 0007.

---

## 2026-07-09 — "Fixing one verse reverts the prior verses" (Ali-Imran) — root cause + fix

**Reported:** In Ali-Imran, around the Maryam verses (3:45–49), when the imam made a translation
fix it appeared to **revert all the prior verses**. "One verse should not affect all the others."

**Root cause — dual source of truth drift.** "The current translation" is stored in two places that
are read by different views and updated by different code paths:

- `translation_versions.is_current` — read by the **workbench / version history** (`lib/db/segment.ts`).
- `translation_current` (denorm) — read by the **reader / book / progress** (`lib/db/reader.ts`).

When a write updates one but not the other, the views disagree. The workbench read **only** the
`is_current` flag, so any segment whose flag got wiped or left on a stale row showed up as
un-approved — i.e. "reverted" — even though it was approved and the reader still showed its text.

**Evidence (queried production, schema `quran_ht`):** 8 segments were desynced, in two patterns:

- **Pattern A (Surah 2: 2:51, 2:60, 2:99, 2:184, 2:250):** `is_current` correctly on the imam's
  `human_edit`, but `translation_current` still pointed at the old `ai_generated` draft → the
  *reader* showed stale AI text. Caused by `scripts/normalize-approved.mjs`, which hand-updated
  `is_current` + inserted a new version but **never updated `translation_current`**.
- **Pattern B (Surah 3: 3:28, 3:29, 3:30 — the "prior verses"):** `translation_current` held the
  approved AI text (status `approved`) but **no version had `is_current` at all** → the *workbench*
  showed these as not-current/"reverted". These had audit `accepted_and_approved` on 2026-07-08.

**Deeper root cause of Pattern B (confirmed by live test):** the **deployed** RPC
`set_current_translation_version` updates `translation_current` + `segments.status` but **silently
does NOT set `translation_versions.is_current`** (a direct `update ... set is_current = true`
works; the same value set through the RPC does not persist — the deployed function body has drifted
from migration `0006`). The "Accept & Approve" path (`promoteAIDraftToReview`) relied **only** on the
RPC for the flag, so accepting an AI draft left `is_current` unset → Pattern B, and it would recur on
every AI-accept. `saveTranslationDraft` (human edits) sets `is_current` on its INSERT, which is why
the imam's own edits were never affected.

⚠️ `scripts/repair-current-flags.mjs --write` would have made Pattern A **worse**: it trusts
`translation_current` and would demote the imam's `human_edit` back to the stale AI draft. Do not use
it for Pattern A. Use `reconcile-current.mjs` (below).

**Fixes landed:**
1. `lib/db/segment.ts` `resolveSegmentForAyah` now **reconciles both sources** instead of reading only
   `is_current`: a flagged `human_edit` wins; else the `translation_current` pointer wins (recovers
   approved ayat whose flag was wiped); else the flagged row. The workbench can no longer show an
   approved verse as reverted because of flag drift.
2. `lib/actions/ai.ts` `promoteAIDraftToReview` now sets `is_current` **explicitly** (demote old +
   promote new) before calling the RPC, instead of trusting the RPC to set the flag. This is the real
   fix for Pattern B — AI-accept now always sets the flag. Mirrors what `saveTranslationDraft` does.
3. `scripts/normalize-approved.mjs` now promotes through the RPC (updates **both** tables) instead of
   hand-writing `is_current` — the cause of Pattern A; can't recur from this script now.
4. New `scripts/reconcile-current.mjs` — safe replacement for `repair-current-flags.mjs`. Picks the
   right version per the rule above and sets `is_current` directly + upserts the denorm via the RPC.

**Data repair APPLIED (`node scripts/reconcile-current.mjs --write`) — all 8 segments:**
Surah 2 (5) → promoted the imam's `human_edit`; Surah 3 (28/29/30) → promoted the approved AI version.
Post-repair: `repair-current-flags.mjs` reports **883/883 correct, 0 desynced**; `reconcile-current.mjs`
reports **0 remaining**. All 8 verses now resolve to the correct current text in both views.

**Also added:** `CLAUDE.md` (architecture + the dual-source footgun + RPC rule) and this `log.md`.

**Docs/typecheck:** `resolveSegmentForAyah` change typechecks clean (the two `tsc` errors are
pre-existing `.ts`-extension imports in `tests/`, unrelated).

**Follow-ups / open:**
- **Redeploy the RPC** from `supabase/migrations/0006_current_version_rpc.sql` — the live function no
  longer sets `is_current`. The app now sets the flag itself so this isn't blocking, but the deployed
  function should be brought back in line with the migration (run its `create or replace function`).
- Consider a scheduled integrity check (`reconcile-current.mjs` dry-run) so drift is caught early.
- Longer term: collapse to a single source of truth (or a DB trigger that keeps `translation_current`
  in lockstep with `is_current`) so no future writer can desync them.

---

## 2026-07-14 — Comment-only volunteer role (`VOLUNTEER_PASSWORD` → `commenter`)

**Goal:** give volunteers a login that can read + add discussion notes/comments but cannot touch the
sacred translation.

**Auth plumbing:** added cookie role `"c"` (`lib/auth/gate.ts` `AuthRole`), `VOLUNTEER_PASSWORD`
(`rolePasswordMatches`, only honored when distinct from APP/ADMIN passwords), `verifyCookieDetailed`
accepts `"c"`, `gateEnabled()` counts it. `getSharedGateSession` maps `"c"`→`["commenter"]`
(new `RoleName`). `getGateRole()` added to `lib/auth/actor.ts` for UI shaping.

**Governance fix (the important part):** the app previously assumed every password-holder was a trusted
reviewer, so many mutation actions had **no role guard**. Added `hasRole(...)` guards (excluding
`commenter`) to: `import.ts` (importTranslation / saveTranslationDraft / bulkImportTranslations),
`ai.ts` (requestAIDraft / promoteAIDraftToReview), `glossary.ts`, `book.ts`, `calendar.ts`, and the
export route handlers (`app/api/export`, `app/api/book/export`). `createDiscussion` explicitly *allows*
`commenter`. Already-guarded: `translation.ts`, `review.ts`, `exports.ts` action, `admin.ts`, `delete.ts`,
`settings.updateSetting`. `hasRole` returns true in mock mode, so offline flows are unaffected.

**UI:** sidebar + header (`components/shell/*`) slim to read+comment surfaces for `"c"`; header chip shows
"Volunteer" (`common.volunteer` in both dictionaries).

**Tested locally (real Supabase, gate on):** volunteer login → dashboard ✅; slimmed nav ✅; created a
discussion note ✅ (POST 200); `/admin` → redirect to `/dashboard` ✅; direct-URL to `/surahs/1` +
"Save & Approve" → **blocked server-side** with the Forbidden message, **0 translation_versions written**
✅. Test discussion row + tamper text cleaned up afterward. `typecheck` clean (pre-existing `.ts`-import
test errors only), `lint` clean, `test` 5/5.

**Deploy:** `VOLUNTEER_PASSWORD` must be set in the Vercel Production env for the live site to accept it.

---

## 2026-07-15 — Reader annotations (comments + colored highlights) — LIVE

Feature: on /read/surah/[n], volunteers (and reviewers) can select a word/phrase
→ pick 1 of 5 highlight colors (yellow/pink/blue/green/red) → attach a comment;
or add a whole-ayah comment. Word-style highlight + margin comment.

- Table: `quran_ht.ayah_annotations` (migration `0009_ayah_annotations.sql`).
  **Applied to prod DB via Supabase SQL editor on 2026-07-15.** Note: the SQL
  editor's search_path is `public`, so `auth_has_role` MUST be schema-qualified
  as `quran_ht.auth_has_role` in the RLS policies (fixed in the migration).
- Read: `lib/db/annotations.ts` (degrades to empty if table absent).
- Write: `lib/actions/annotations.ts` — createAnnotation allows role
  `commenter`; resolve/delete are reviewer/admin only. Nothing mutates the
  translation.
- UI: `components/shared/annotatable-ayah.tsx` (+ `lib/annotations/highlight.ts`
  pure segmenter). `quran-reader.tsx` renders it when `annotationsEnabled`.
  Reading page passes annotations + `canModerate = hasRole(admin,reviewer)`.
  The whole-ayah "Review" jump to the workbench is now an explicit link shown
  to moderators only (was previously the entire ayah being a link, which
  blocked text selection).

**Verified LIVE (prod) end-to-end:** volunteer created a yellow highlight on
"lwanj" (1:2) + comment → persisted (offsets 5–10, correct author) → rendered
inline + survived reload → volunteer sees no mod controls. Moderator (admin,
local against same DB): saw comment + Resolve/Delete/Review → Resolve toggled
status → Delete removed row (DB confirmed 0 rows). typecheck/lint clean.

**Possible follow-up:** a single `/feedback` page listing all annotations across
surahs (data layer `getAllAnnotations` already exists).

---

## 2026-08-13 — Ali-Imran audit (4 layers) + Surah al-Maidah drafted & loaded

Two pieces of work: audit Surah 3 now that the sheikh has finished it, then apply the same
principles forward to Surah 5 so drafts are waiting when he finishes an-Nisa.

### New tooling

**`scripts/audit-surah.mjs`** — reusable four-layer per-surah audit. Dry-run by default;
`--commit` applies ONLY the unambiguous mechanical class, as new append-only versions promoted
through `set_current_translation_version` (both tables stay in lockstep). `--status any` lints
drafts too. `--json <file>` emits structured findings.

- **A structural** — the dual-source-of-truth invariant from 2026-07-08.
- **B mechanical** — D1 names, D2 orthography, typography, confirmed typos. Split into AUTOFIX
  (deterministic, meaning-preserving) and REPORT (needs the sheikh).
- **C terminology** — the locked lexicon + a per-surah usage map for drift.
- **D completeness** — surah-wide quotation spans, bracket balance, aqida/fiqh verses with no
  translator note, and length-vs-Saheeh *candidates* for the human meaning pass.

**`scripts/post-audit-annotations.mjs`** — publishes non-mechanical findings as open annotations
on `/read/surah/N` so the sheikh meets them in context and can Resolve each. Idempotent;
`--remove` withdraws. Writes only `ayah_annotations` — never translation text.

### Surah 3 (Āl ʿImrān) — audited, 200/200 approved

Full report: `AUDIT_ALI_IMRAN.md`.

- **Structural: clean** before and after. Corpus-wide recheck after the writes: **1191/1191
  correct, 0 desynced.** The 2026-07-08 desync class has not recurred.
- **31 ayat auto-fixed** — curly apostrophes (`’`→`'`; surahs 1–2 use ASCII 207:0, so curly was
  drift), hyphenated clitics, confirmed typos (`oken`→`okenn`, `pròp`→`pwòp`, `jwen`→`jwenn`,
  `tète`→`tèt`, `n'aq`→`n'ap`), bracket spacing, deictic hyphens, `p'ap`→`p ap`, `kap`→`k'ap`.
- **17 findings posted as annotations.** Most serious: **3:17's approved Creole is a duplicate of
  3:16** — the actual content of the verse (*as-sābirīn, as-sādiqīn, al-qānitīn, al-munfiqīn,
  al-mustaghfirīn bi'l-asḥār*) is absent entirely. No mechanical lint could ever catch this; only
  reading against the stored references exposes it. Also: 3:140 and 3:180 are garbled, and the
  Prophet's name appears in **three spellings** (`Mouhammad` / `Muhammad` / `Mohammad`).
- **Cleared:** `Mèt` at 3:26/74/152/174 is *Mālik al-Mulk* / *Dhu'l-Faḍl*, not *Rabb* — the lexicon
  rule was wrong, not the translation; the rule was corrected. All 24 length candidates were read
  individually — no dropped clauses beyond those reported.

⚠️ **Surah 4 (an-Nisāʾ) deliberately untouched** — the sheikh is still working in it. A dry run
shows one `Bondye` at 4:5 and two double-spaces. Audit it once he marks it complete.

### Surah 5 (al-Māʾidah) — 120 ayat drafted and loaded

Authored in-session (Opus, no API cost) per `TEMPLATE_SURAH_DRAFT.md` plus what Ali-Imran taught.
Files: `scripts/data/translations/surah-005.part{A,B,C}.json`.

Decisions applied (user, this session):
- **Tawrat / Injil = transliterate + gloss** — `Tora a (Tawrat)`, `Levanjil la (Injil)` on first
  use (5:43, 5:46), short form after. Al-Māʾidah contrasts the two scriptures explicitly, so
  collapsing both into "Liv la" would lose the distinction the surah is making.
- **New prophet names follow D1**, flagged on first use. Note: the Qur'an does **not** name
  Qābīl/Hābīl (5:27 says only "the two sons of Adam") — the draft keeps the Qur'anic form and
  flags it rather than importing Caïn/Abel.
- **One canonical `Mouhammad`** throughout — directly from the Ali-Imran finding.
- 41 of 120 ayat flagged for the imam with a pre-written Creole note: 5:3 (forbidden foods +
  *ikmāl ad-dīn*), 5:6 (wuḍūʾ), 5:33 (ḥirābah), 5:38 (theft), 5:44/45/47 (the three distinct
  endings — kāfirūn / ẓālimūn / fāsiqūn — which must NOT be translated alike), 5:51 (*awliyāʾ*),
  5:64 (divine attributes — kept literal, no taʾwīl), 5:72–75 + 5:116–118 (ʿaqīda), 5:90–91
  (khamr/maysir), 5:95 (hunting in iḥrām), 5:106 (bequest witnesses), 5:110 (Rūḥ al-Qudus, siḥr).

Verified after load: **120 segments `ai_drafted`, 121 versions all `ai_generated`, 0 `is_current`,
0 `translation_current` rows** — drafts are correctly never current. Audit layers B and C clean.

### Two bugs found and fixed in the tooling itself

1. **`\b` is ASCII-only in JavaScript.** `/\b([nlkmtyws]) ap\b/` matches *inside* `lòt ap` (the
   accented `ò` counts as a non-word char, creating a false boundary) and would have rewritten it
   to `lòt'ap`. The `u` flag does not fix this. Caught by the Maidah validator before it could do
   damage; it never fired on Surah 3, so the corpus was not affected. All boundary-sensitive rules
   now use explicit Unicode lookarounds (`LB`/`RB`/`uword` in `audit-surah.mjs`).
2. **`load-creole-drafts.mjs` silently dropped note-only edits.** It skipped when the text matched,
   so a refined `translator_note` never reached the imam. It now updates `translator_notes` in
   place (permitted by the append-only trigger, which only blocks text/version/segment/source
   columns) without creating a spurious version.

### Follow-ups

- 3:17 needs a fresh translation from the sheikh — it is the one finding that is not cosmetic.
- Settle the single spelling of the Prophet's name before more surahs are approved; it recurs.
- The open D1 questions (angels, place-names, Imran/Yahya/Zakariya) now also cover Harun/Nuh.
- Run `audit-surah.mjs --surah 4` once an-Nisa is marked complete.

---

## 2026-08-13 (cont.) — Surah al-An'am drafted & loaded (165 ayat)

Same pipeline as al-Ma'idah, applied to Surah 6. Files:
`scripts/data/translations/surah-006.part{A,B,C,D}.json`.

**Legacy draft superseded.** 6:1 already carried one old `ai_generated` version from the
low-quality (gpt-4.1-nano era) pipeline — `Lwanmoun` for *Lwanj*, `latè` for *tè a*, and a second
half that gave a different sense. The new draft is v2; v1 is preserved (append-only), and the
segment was never approved, so nothing was overwritten.

**Naming decisions applied (D1), each flagged on first use:**
- New French forms: **Job** (Ayyūb), **Jozèf** (Yūsuf), **Aaron** (Hārūn) at 6:84; **Eli** (Ilyās)
  at 6:85; **Elize** (al-Yasaʿ) and **Jonas** (Yūnus) at 6:86.
- ⚠️ **`Lout` (Lūṭ) deliberately kept Arabic.** The French "Lot" gives Creole **`Lòt`**, which is
  the ordinary word for "another/other" — an unacceptable collision in sacred text. This is the
  same class of problem as Yaḥyā → "Jean" vs Creole *jan*, which the template already exempts.
  Flagged for the sheikh rather than decided unilaterally.
- `Zakariya` and `Yahya` stay Arabic, consistent with Al-Imran. `Azar` (6:74) stays Arabic — no
  established French form.

**41 of 165 flagged** with pre-written Creole notes. The heavy ones: 6:52 (*Wajh* — Face),
6:64/6:103/6:158 (divine attributes and "your Lord should come" — all kept literal, no taʾwīl,
same rule as *istawā* in 2:29), 6:59 (keys of the unseen), 6:76–79 (**Abraham and the star, moon,
sun** — flagged hard, because a careless reading makes a prophet appear to commit shirk; the draft
uses lowercase *senyè* inside his rhetorical demonstration and says so in the note), 6:82 (*ẓulm*
here means shirk — without the gloss the verse reads as though no sin is forgivable), 6:100–101
(refutation of divine offspring), 6:118–121 and 6:145 (slaughter and forbidden foods — kept
coherent with 5:3), 6:141 (zakāh due on harvest day), and **6:151–153**, the three commandment
verses, where `sof ak dwa` (*illā bi'l-ḥaqq*) must not drop.

**Verified after load:** 165 segments `ai_drafted`, 166 versions all `ai_generated`, **0
`is_current`, 0 `translation_current` rows.** Audit layers B and C clean; layer D shows only
length-vs-Saheeh candidates (Saheeh bracket artifacts) — checked, no dropped clauses.

The `--status any` draft-linting path and the note-sync fix from the Ma'idah session both paid off
here: two notes (6:7 *siḥr*, 6:79 *ḥanīf*) were added after the fact and reached the imam without
creating spurious versions.

### Corpus status after this session

| Surah | State |
|---|---|
| 1–3 | approved (Surah 3 audited, 17 findings open as annotations) |
| 4 | 134/176 approved — **sheikh working, untouched** |
| 5 | 120/120 drafted, awaiting review |
| 6 | 165/165 drafted, awaiting review |

---

## 2026-08-13 (cont.) — Surah al-A'raf drafted & loaded (206 ayat)

Longest surah drafted so far. Files: `scripts/data/translations/surah-007.part{A..E}.json`.
**206 segments `ai_drafted`, 206 versions all `ai_generated`, 0 `is_current`, 0 `translation_current`.**
Audit layers A/B/C clean.

**52 of 206 flagged** — the highest ratio yet, because al-A'raf concentrates the theologically
loaded material:

- **7:54 — `istawā ʿalā al-ʿarsh`.** Kept literal with the transliteration, exactly as *istawā* was
  handled at 2:29. No taʾwīl in the translation; the formulation is the imam's.
- **7:143 — Mūsā asking to see Allah**, and the manifestation on the mountain. One of the central
  verses in the *ruʾyah* debate. Literal, nothing interpreted, flagged hard.
- **7:172 — the primordial covenant** (*alastu bi-rabbikum*). Question and answer kept word for
  word; the nature of the covenant is not glossed in the text.
- **7:157–158 — the unlettered prophet** (*al-ummī*) and his description in the Torah and Gospel.
- **7:180 — *al-asmāʾ al-ḥusnā*** and *ilḥād* concerning the names.
- **7:206 — the first *sajdah* of the Qurʾān.** Noted explicitly, with a reminder that the
  prostration mark must survive into the book-builder's final layout.
- **7:76–79** (Ibrāhīm and the star/moon/sun) reuses the 6:76–79 treatment — lowercase *senyè*
  inside the rhetorical demonstration, with the reason stated in the note.
- **7:189–190** carries a note that the verse addresses humankind generally, **not** Adam and his
  wife — the contrary reading would attribute shirk to a prophet.

**Names:** Houd, Salih, Chouayb, Iblis, Azar and Farawon stay Arabic (no French/biblical form —
same rule as Mouhammad). `Lout` stays Arabic for the reason recorded under Surah 6.

### Three more tooling fixes (all found by the tool's own output)

1. **`attributes` trigger was case-insensitive**, so `he drew out his hand` (Mūsā's hand, 7:108)
   matched as a divine attribute. In the Saheeh text the capital in "His Hand" is the *only*
   signal. Now case-sensitive.
2. **`trinity` trigger matched bare "three"** — it fired on "three days" at 3:41. Now requires
   actual trinitarian phrasing.
3. **Lowercase `dife` drift rule deleted.** Three firings, all false: 3:103 ("pit of fire"), 7:12
   ("created me from fire"), 7:41 ("coverings of fire"). Creole uses *dife* for ordinary fire and a
   regex cannot see the context that separates it from Hell.

**Performance:** the audit was doing ~4 sequential round trips per ayah (824 for Surah 7) and
**timed out at two minutes**. Replaced with three batched pre-fetch passes into lookup maps —
**Surah 7 now audits in 1.6 s**. Regression-checked against surahs 1, 2, 3, 5, 6: all still clean,
and Surah 3 still reports its one known open finding (`Allahak`, 3:151). Corpus-wide: 0 desynced.

### Corpus status

| Surah | State |
|---|---|
| 1–3 | approved (Surah 3 audited; 17 findings open as annotations) |
| 4 | 134/176 approved — **sheikh working, untouched** |
| 5 | 120/120 drafted |
| 6 | 165/165 drafted |
| 7 | 206/206 drafted |

**Open with the sheikh:** 3:17 needs a fresh translation · one canonical spelling of the Prophet's
name · `Lout` vs `Lòt` · `Satan (Chaytan)` vs the template's `dyab (shaytan)`.

---

## 2026-09-05 — Surahs 4–7 audited (sheikh done); Surah al-Anfal drafted & loaded (75 ayat)

The sheikh has moved into Surah 8, so per the standing cadence surahs 4, 5, 6, 7 (all 100% approved)
were audited and Surah 8 was drafted ahead of him.

### What his edits on 5–7 taught the draft (applied to Surah 8)

Read every `ai_generated → human_edit` pair in 5–7 (200 edits). Consistent moves, now baked in:
- **`siy` → `vèsè`** whenever the Arabic *āyāt* means recited verses (6:33, 6:39, 6:49, 6:54, 6:68,
  6:126, 7:9, 7:32, 7:35, 7:36). `siy` stays for signs/miracles (he writes `mirak` at 6:37).
- **Clarifying parentheticals** `(Allah)`, `(Kor'an)`, `(Mouhammad)` added freely on pronouns.
- Definite forms: `Senyè ou la`, `Senyè mwen an`, `chemen dwat la`; `gidans` for guidance;
  `moun ki pèdi yo` (5:30) alongside the older `pèdan yo`.
- He spells the Prophet's name **`Mohammad`** in his own insertions (5:15, 5:19, 6:20, 6:37) while
  the drafts use `Mouhammad`. Still unresolved — added to the open-decisions list again.

### Surah 4–7 audit results

Mechanical class committed via the RPC as new versions (append-only): **4: 14 · 5: 9 · 6: 18 · 7: 7 =
48 ayat**, almost all curly apostrophes, French spacing before punctuation, double spaces, bracket
padding, and two confirmed typos (5:105 `pròp`, 7:63 `jwen`). `repair-current-flags` reports 0 drift.

Judgment findings posted as annotations for the sheikh (`scripts/data/audit-findings/surah-{4,6}.json`):
- **4:5** `Bondye (Allah)` — must be `Allah` alone.
- **4:156** starts mid-sentence; the Saheeh `[Nou modi yo]` bracket is missing.
- **6:116** `(Bondye a)` gloss — remove.
- **6:154** `(Nan Jou jijman Dènye a)` — canonical is `Jou Rezirèksyon an`.
- **6:158** parenthesis opened after `Ki sa y'ap tann?` and never closed.
Surahs 5 and 7: no judgment findings beyond the "unnoted sensitive verse" advisories, which were not
posted (same policy as Surah 3). Layer-D length candidates all checked against Saheeh — bracket artifacts.

`post-audit-annotations.mjs` was hard-coded to Surah 3; it now takes `--surah N --file <json>` and
`--remove` is scoped to that surah.

### Surah 8 (al-Anfal) — 75 ayat drafted and loaded

Files: `scripts/data/translations/surah-008.part{A,B}.json`. Loaded: **75 segments `ai_drafted`,
75 versions `ai_generated`, 0 `is_current`, 0 `translation_current` rows.** Audit A/B/C clean.

Terminology reused from the approved corpus rather than invented: `byen lagè` (3:161) for *anfāl /
ghanīma*, `emigre (fè Hijra)` (2:218), `trete` (3:112, 4:90), `Moske Sakre a (al-Masjid al-Haram)`,
`Lanfè (Jahannam)` + `E ala move destinasyon!` (4:97/4:115), `Furqan` (2:53/2:185/3:4), `Badr` (3:13),
`pèdi kouraj` (3:122/3:146), the 3:11 formula for 8:52/8:54, and `Pwisan, Saj` / `Tande, e Konnen tou`.

**24 of 75 flagged.** The heavy ones: 8:12 (order to the angels — kept literal), 8:16 (fleeing the
battlefield, the two exceptions), 8:17 (*"you did not kill them, but Allah killed them"* — no attempt
to explain the act/agency relation in the text), 8:24 (Allah "interposes between a man and his heart"
— literal, options left to the imam), 8:30 (*makr* attributed to Allah — "fè plan", never "riz"),
8:39 (*fitna* = shirk + persecution; parallel 2:193), 8:41 (khums — five beneficiaries in order),
8:50 (punishment at death), 8:58 (openly renouncing a treaty before hostilities), 8:64 (the two
readings of *ḥasbuka Allāh* — draft follows Saheeh), 8:66 (lightening of 8:65, classic naskh),
8:67–68 (the Badr captives reproach — addressed to some Muslims, not a sin of the Prophet), 8:72/8:75
(wilāya between Muhājirūn and Anṣār; inheritance by kinship restored).

### Corpus status

| Surah | State |
|---|---|
| 1–7 | approved · audited (open annotations: 3 → 17, 4 → 2, 6 → 3) |
| 8 | 75/75 drafted — **sheikh working here** |
| 9 | not yet drafted (129 ayat) |

**Open with the sheikh:** 3:17 fresh translation · `Mouhammad` vs his `Mohammad` · `Lout` vs `Lòt` ·
`Satan (Chaytan)` vs `dyab la (shaytan)` · the five 4/6 annotations above.

---

## 2026-09-05 (cont.) — Surah at-Tawbah drafted & loaded (129 ayat)

Files: `scripts/data/translations/surah-009.part{A,B,C,D}.json`. **129 segments `ai_drafted`, 0
`is_current`, 0 `translation_current` rows.** Audit A/B/C clean (one repeated-word lint at 9:67 fixed
by rewording; v2). Layer-D length candidates checked — Saheeh bracket artifacts.

⚠️ **No basmala.** At-Tawbah is the only surah without one; 9:1's note says so. The book-builder
must not insert it automatically for Surah 9 — verify before the first export that includes it.

**39 of 129 flagged.** Concentrated on the fiqh of war and the hypocrite passages: 9:5 (the "sword
verse", with its repentance clause kept at full weight), 9:6 (amān for an enemy who asks), 9:28
(*najas* — spiritual impurity), 9:29 (jizya — all three conditions, *wa hum ṣāghirūn* neither softened
nor sharpened), 9:30–31 (Uzayr / Messiah as "son"; scholars and monks "as lords" = obeyed in
ḥalāl/ḥarām), 9:34 (*kanz* = wealth without zakāh), 9:36–37 (twelve months, *nasīʾ*), 9:40 (the cave,
"second of two"), 9:43 (the gentle reproach to the Prophet), 9:60 (the eight zakāh recipients in Arabic
order), 9:65–66 (mockery = kufr), 9:67 ("He has forgotten them" — literal), 9:73 (jihād against
hypocrites = by tongue, note only), 9:84 (no janāzah over a known hypocrite), 9:100 (Allah pleased with
the Companions), 9:111 (the purchase image), 9:113 (no istighfār for mushrikīn), 9:117–118 (Tabūk,
the three left behind), 9:122 (farḍ kifāyah of religious study), 9:124 (faith increases), 9:129 (Throne).

**Terminology introduced (each glossed on first use, flagged for the sheikh):** `mouchrikin yo`
short form after the corpus' long `moun k'ap asosye lòt bagay ak Allah yo`; `Arab dezè yo (Bedwen
yo)`; `taks la (jizya)`; `Ouzayr (Esdras)`; `Hounayn`; `Medin`; `Jaden Eden yo`; `Mouhajiroun yo` /
`Ansar yo` (glosses as in 8:72); `kalm Li (sakinah)` reusing 2:248; `gwo reyisit la` reusing 4:73.

### Corpus status

| Surah | State |
|---|---|
| 1–7 | approved · audited |
| 8 | 75/75 drafted — **sheikh working here** |
| 9 | 129/129 drafted |
| 10 | not yet drafted (109 ayat) |

---

## 2026-09-05 (cont.) — Surahs Yunus (109) and Hud (123) drafted & loaded

Files: `scripts/data/translations/surah-010.part{A,B,C}.json`, `surah-011.part{A,B,C}.json`.
**10: 109 segments `ai_drafted` · 11: 123 segments `ai_drafted` · 0 `is_current`, 0 `translation_current`.**
Audit A/B/C clean on both (10:10 reworded to avoid a spaced `l ap`; 11:108 note added). Layer-D length
candidates checked — Saheeh bracket artifacts.

**Surah 10 — 24 flagged.** 10:3 (*istawā*, literal as 2:29/7:54; intercession only by His leave),
10:15–16 (the Prophet cannot alter the Qur'an; forty years among them as proof), 10:18 (idols as
"intercessors" — the surah's central argument against shirk), 10:21 (*makr* → "fè plan", as 8:30),
10:26 (*ziyāda* = seeing Allah, note only), 10:33/96 ("the word of your Lord has come into effect"),
10:53 (one of three commanded oaths on the Resurrection), 10:62 (*awliyāʾ Allāh* defined by 10:63),
10:88–92 (Moses' supplication, Pharaoh's rejected faith, his body as a sign), 10:94 (hypothetical "if
you are in doubt"), 10:99–100 (no compulsion; belief only by His leave), 10:105 (*ḥanīf*).

**Surah 11 — 20 flagged.** 11:7 ("His Throne was upon water" — literal, no explanation), 11:12
(hypothetical "you might leave out" — the Prophet conveyed everything), 11:17 (the "witness from Him"
— left unspecified), 11:37 ("under Our eyes" — literal like *Men Li*), 11:40 (the oven), 11:44
(Mount Jūdī, first appearance), 11:46 (Noah's son "not of your family" — faith, note only), 11:56
(forelock), 11:67 (*ṣayḥa* vs 7:78 *rajfa* — kept distinct), 11:70 (`Lout` still Arabic), 11:78
("my daughters" = the women of the people, note only), 11:90 (*al-Wadūd*, first appearance),
11:107–108 (the *istithnāʾ* on eternity — literal, unexplained), 11:112 (*istiqāma*), 11:114 (prayer
times, no names inserted), 11:119 ("for that He created them" — left as ambiguous as the Arabic).

**Reused, not invented:** the 7:65/7:73/7:85 messenger formula for Hūd/Ṣāliḥ/Shuʿayb, `Noe`, `Aad`,
`Tamoud`, `Madyan`, `Chouayb`, `Salih`, `Houd`, `notab yo`, `Rejis klè` (6:59), `Twòn` (2:255),
`klèman maji` (the sheikh's 6:7 form), `mirak` for a demanded sign (his 6:37 form), `pi bon jij la`
(his 6:57/7:87 form). New: `Ejip` (10:87), `Joudi` (11:44), `Jaden Plezi yo` (10:9).

### Corpus status

| Surah | State |
|---|---|
| 1–7 | approved · audited |
| 8 | 75/75 drafted — **sheikh working here** |
| 9 | 129/129 drafted |
| 10 | 109/109 drafted |
| 11 | 123/123 drafted |
| 12 | not yet drafted (111 ayat) |

---

## 2026-09-05 (cont.) — Surahs Yusuf (111), ar-Ra'd (43), Ibrahim (52), al-Hijr (99) drafted & loaded

Files: `surah-012.part{A,B,C}.json`, `surah-013.json`, `surah-014.json`, `surah-015.part{A,B}.json`.
**305 segments `ai_drafted` across the four · 0 `is_current` · 0 `translation_current`.** Layers A/B clean
after two spaced-proclitic rewords (12:72, 14:23). One Layer-C hit is deliberate and stays: **15:35
`Jou Jijman an`** renders *Yawm ad-Dīn*, not *Yawm al-Qiyāmah*, per `TRANSLATION_GUIDE.md`; the
`Resurrection` drift rule cannot tell the two apart. Layer-D length candidates checked — bracket artifacts.

**Surah 12 — 15 flagged.** 12:23–24 (Joseph and the wife of al-ʿAzīz — lowercase `mèt` = the master
of the house; *hamma bihā* left unexpanded, note only), 12:30 (`Aziz la` kept as a title, no name — the
Qur'an names no one but Joseph and Jacob), 12:39–40 (separate `senyè` lowercase; "the decision is for
Allah alone" = 6:57 form), 12:52–53 (speaker left as in Saheeh, the wife; imam decides), 12:76 (*kidnā*
→ "fè plan", as 8:30/10:21), 12:100 (prostration to Joseph = honour under their law, note only; `twòn`
lowercase = Joseph's throne), 12:106 (belief mixed with shirk), 12:110 (*ẓannū annahum qad kudhibū* —
the reading that does not attribute doubt to the messengers, per ʿĀʾishah).

**Surah 13 — 11 flagged.** 13:2 (*istawā*; "pillars you can see" kept ambiguous), 13:11 (8:53 parallel
kept word for word; guardian angels glossed), 13:13 (thunder glorifies Him — literal), 13:14 (supplication
of truth is His alone), **13:15 — second sajdah of the Qur'an, mark must survive layout**, 13:22 (*wajh* —
"Figi", as 6:52), 13:27–28 (guidance to whoever returns; hearts at rest in dhikr), 13:29 (*Ṭūbā*
transliterated), 13:39 (erase/confirm, Mother of the Book — literal), 13:42 (*makr* → "plan").

**Surah 14 — 8 flagged.** 14:1 (5:16 darkness-to-light form), 14:4 (messenger in his people's language —
relevant to this project itself), 14:22 (Satan's speech: no authority but invitation), 14:24 (the good
word = the shahādah, note only), 14:27 ("the firm word" = the grave, note only), 14:41 (Abraham's
"parents" vs 9:114), 14:47 (*Dhū intiqām*, form to confirm), 14:48 (earth and heavens replaced).

**Surah 15 — 13 flagged.** 15:9 (preservation of the Qur'an — "se Nou menm" twice), 15:12 (denial
"inserted" — literal as 6:110), 15:18 (stolen hearing and the flame), 15:29 ("of My Spirit" — a created
spirit honoured by attribution, not `Sentespri`), 15:71 ("my daughters" as 11:78), 15:72 (Allah swears
by the Prophet's life), 15:78 (`Rakbwa a (Ayka)` = Madyan), 15:80 (`al-Hijr` = Thamūd, namesake),
15:87 (the seven oft-repeated = al-Fātiḥah), 15:90–91 (the "separators" — lowest confidence in the
batch, 0.85), 15:99 (*al-yaqīn* glossed as death to close the deviant reading).

**Reused:** `Jozèf` (6:84), `Ejip` (10:87), `Jaden Eden yo` (9:72), `Sèl la, Sila ki Domine tout bagay la`
(12:39 → 13:16 → 14:48), `Kri a` (11:67 → 15:73/83), 2:49 for 14:6, 7:14/7:16 for 15:36/15:39, the
6:39 predestination form. New: `Aziz la`, `Rapèl la (Kor'an an)`, `Rakbwa a (Ayka)`, `al-Hijr`,
`Touba`, `Oumm al-Kitab`.

### Corpus status

| Surah | State |
|---|---|
| 1–7 | approved · audited |
| 8 | 75/75 drafted — **sheikh working here** |
| 9–15 | drafted (129 · 109 · 123 · 111 · 43 · 52 · 99) |
| 16 | not yet drafted (128 ayat) |

---

## 2026-09-05 (cont.) — Surahs an-Nahl (128), al-Isra (111), al-Kahf (110) drafted & loaded

Files: `surah-016.part{A..D}.json`, `surah-017.part{A,B,C}.json`, `surah-018.part{A,B,C}.json`.
**349 segments `ai_drafted` · 0 `is_current` · 0 `translation_current`.** Layers A/C clean on all three.
One Layer-B hit stays on purpose: **16:72 `pitit pitit`** (grandchildren) is a real Creole word, not a
repeat. 17:7 was reworded to avoid a `nou nou` that the same rule caught. 17:74 got its missing note.

**Surah 16 — 24 flagged.** 16:2 (*ar-rūḥ* here = revelation, glossed so it is not read as `Sentespri`),
16:9/93 (guidance for all "if He willed"), 16:35 (the mushrikīn's fatalist argument, rejected — their words,
not Allah's), 16:36 (every nation's message: worship Allah, shun *ṭāghūt*), **16:50 — third sajdah of
the Qur'an, mark must survive layout**; also *fawqahum*, "above them", kept literal), 16:57 (daughters
attributed to Allah), 16:60 ("the highest attribute"), 16:67 (the intoxicant verse pre-dates the
prohibition, note only), 16:74 ("strike no similitudes for Allah"), 16:90 (the Friday-khutbah verse, three
commands and three prohibitions in order), 16:98 (*istiʿādhah*), 16:101 (*naskh*), 16:102 (`Sentespri a
(Jibril)`), 16:106 (coercion exception, heart firm in faith), 16:115 (the 5:3 food list reused),
16:120/123 (*ḥanīf*), 16:125 (the three means of daʿwah), 16:126 (equivalence in retaliation).

**Surah 17 — 23 flagged.** 17:1 (the Night Journey — body and soul, awake; Jerusalem not named in the
text), 17:15 (no soul bears another's burden; no punishment before a messenger), 17:23–24 (parents,
`Ouf!` kept), 17:32 (*zinā* — "do not approach"), 17:33 (*qiṣāṣ* and its limit), 17:42 (`Mèt Twòn nan` —
Possessor, not Rabb), 17:44 (all creation glorifies Him — literal), 17:55 (`David`, `Zabour la (Sòm
yo)`), 17:57 (those invoked seek Him themselves), 17:60 (the "vision" of the Isrāʾ, not a dream;
Zaqqūm), 17:71 (*bi-imāmihim* — both readings offered), 17:73–75 (hypothetical only; the Prophet never
inclined), 17:78–79 (prayer times; *al-Maqām al-Maḥmūd*), 17:85 (*ar-rūḥ* = the soul, its knowledge
withheld), 17:93 (a human messenger), 17:97 ("on their faces" — literal), 17:101 (nine signs, note only),
**17:109 — fourth sajdah**, 17:110 (*al-asmāʾ al-ḥusnā*; voice in prayer).

**Surah 18 — 17 flagged.** 18:9 (*ar-Raqīm*), 18:17 (the 7:178 guidance formula), 18:21 (building a
mosque over the sleepers — reported, not endorsed), 18:24 (`In cha Allah`), 18:26 (He shares His rule
with no one), 18:28 (*wajh* → `Figi Li`), 18:29 ("whoever wills, let him disbelieve" = threat, note
only), 18:39 (`Ma cha Allah, la quwwata illa billah`), 18:50 (Iblīs "was of the jinn"), 18:65 (`al-Khidr`
— name from hadith, not the text; imam decides placement), 18:82 ("I did it not of my own accord" —
closes the "hidden knowledge above the Sharia" reading), 18:83 (`Dhoul-Qarnayn`, not identified),
18:86 (the sun "as if" setting in dark water — perception, not astronomy), 18:94 (`Yajouj ak Majouj
(Gog ak Magog)`), 18:107 (`Firdaws`), 18:109 (His words without end), 18:110 (the two conditions for
accepted deeds).

**Reused:** `Taghout la` (2:256/5:60), 4:97 for 16:28, 6:25 for 17:46/18:57, 7:11 for 17:61, 15:42 for
17:65, 6:73 `Twonpèt la (Sur)`, 13:22 `Figi`, 10:24 for 18:45, 7:178 guidance formula, `Saba (jou repo
a)` (4:47), `Rapèl la (Kor'an an)` (15:6). New: `Zabour la (Sòm yo)`, `Moske ki pi Lwen an (al-Masjid
al-Aqsa)`, `al-Maqam al-Mahmoud`, `ar-Raqim`, `al-Khidr`, `Dhoul-Qarnayn`, `Yajouj ak Majouj`, `Firdaws`.

### Corpus status

| Surah | State |
|---|---|
| 1–7 | approved · audited |
| 8 | 75/75 drafted — **sheikh working here** |
| 9–18 | drafted (129 · 109 · 123 · 111 · 43 · 52 · 99 · 128 · 111 · 110) |
| 19 | not yet drafted (98 ayat) |

Sajdah verses drafted so far, all flagged for the book layout: 7:206, 13:15, 16:50, 17:109.

## 2026-09-07 — Surah Maryam (98) drafted & loaded

**Files:** `scripts/data/translations/surah-019.part{A,B,C}.json` (1–40 · 41–75 · 76–98). Loaded via
`load-creole-drafts.mjs`; 98 segments `ai_drafted`, 0 current. `audit-surah --surah 19 --status any`:
layers A/B/C clean; D reports 4 short-vs-Saheeh candidates (19:3, 19:39, 19:81, 19:82 — Saheeh
brackets, Creole complete) and one unnoted-qadar hit at 19:21, fixed with a note (NOTE UPDATED, no v2).

**Style carried over:** `Zakariya`, `Yahya`, `Mari`, `sanktyè a (mihrab la)` from 3:37–39; `Glwa a
Li!` (9:31); `Se!` formula (3:47/3:59/16:40); `Jaden Eden yo (jaden ki p ap janm fini)` (9:72);
`bòn zèv ki dire yo` (18:46); `Izrayèl (Jakòb)` (3:93); `Sila ki Gen Anpil Mizèrikòd la (Ar-Rahman)`
(13:30/17:110) — Arabic gloss on first use (19:18) only; the name recurs 16 times in this surah, so a
shorter form is offered to the sheikh. Sheikh moves used: `(Mouhammad)`/`(Kor'an an)` clarifiers,
`chemen dwat`, `gidans`, `Se pa vre!` for *kallā*, `siy` at 19:10 (a sign, not a verse), `vèsè` at
19:58/19:73.

**New names:** `Yahya (Jan)` glossed under D1 (19:7, imam decides), `Idris` kept Arabic (19:56, no
settled French form), `Jou Regrè a` (*Yawm al-Ḥasra*, 19:39), `siddiq` glossed (19:41, 19:56).

**19:58 — fifth sajdah**, flagged for the book layout.

**22 flagged:** 19:1 (letters; the `'Ayn` apostrophe), 19:7, 19:17 (*rūḥanā* = Jibril, not
`Sentespri` — read with 16:2/16:102/17:85), 19:18 (Ar-Rahman form), 19:21 (qadar), 19:24 (who calls
from below — Jibril vs Jesus), 19:26 (vow of silence, fiqh note), 19:28 ("sister of Aaron" — not
Moses' brother; hadith Muslim), 19:30 (Jesus: "servant of Allah"), 19:33 ("the day I will die" —
future tense, cf. 4:157), 19:35 (no son; `Se!`), 19:39, 19:41, 19:47 (Abraham's istighfār, cf. 9:114),
19:52 (Allah spoke to Moses; mount unnamed), 19:56, 19:58, 19:64 (Jibril's reply; hadith context),
19:65 (*samiyy* — none like Him, 42:11), 19:71 (*wurūd* = passing over the Ṣirāṭ, not entering),
19:83 (devils "sent" on the disbelievers — literal), 19:87 (intercession only by His leave),
19:92 (19:88–95 refutation of "a son").

### Corpus status

| Surah | State |
|---|---|
| 1–7 | approved · audited |
| 8 | 75/75 drafted — **sheikh working here** |
| 9–19 | drafted (129 · 109 · 123 · 111 · 43 · 52 · 99 · 128 · 111 · 110 · 98) |
| 20 | not yet drafted (Ta-Ha, 135 ayat) |

Sajdah verses drafted so far, all flagged for the book layout: 7:206, 13:15, 16:50, 17:109, 19:58.

## 2026-09-07 (cont.) — Surahs Ta-Ha (135), al-Anbiya (112), al-Hajj (78) drafted & loaded

**Files:** `surah-020.part{A,B,C}.json` (1–50 · 51–98 · 99–135), `surah-021.part{A,B,C}.json`
(1–40 · 41–80 · 81–112), `surah-022.part{A,B}.json` (1–40 · 41–78). 325 segments `ai_drafted`,
0 current. `audit-surah --status any` on all three: layer A clean; B clean after 21:8 (`manje manje`
→ `manje anyen`, v2); C clean; D: 20:97 had a stray closing » (Moses' speech runs to 20:98 — v2);
unnoted-sihr hits on the nine magician verses (20:57–73, 21:3) and unnoted-qadar on 20:40, 20:97,
20:129, 22:16 fixed with notes (NOTE UPDATED); remaining short-vs-Saheeh candidates are all Saheeh
bracket explanations, Creole complete. Long guillemet spans 20:25–35 (Moses' dua) and 20:36–44
(Allah's reply) are intended.

**Style carried over:** `etabli Li sou Twòn nan (istawa)` (7:54 pattern) at 20:5; `pi bèl non yo`
(7:180/17:110) at 20:8; `majisyen yo te tonbe atè, pwostène` (7:120, imam) at 20:70; `ti towo bèf`
(2:51/2:92, imam) at 20:88; `lamàn ak lèkay (as-salwa)` normalised from the imam's 2:57; `Vivan an
(al-Hayy)` (2:255) at 20:111; `Pi Wo a, Pi Gran an` (2:255) at 22:62; `Kritè a (Furqan)` (2:53) at
21:48; `Chak nanm ap goute lanmò` (3:185) at 21:35; `Kay la (Ka'aba)`, `fè toune (Tawaf)`, `Pelerinaj
(Hajj)`, `dwat (hanif)`, `emigre (fè Hijra)`, `Jaden Delis yo (Na'im)` (10:9), `Lanfè (Jahim)`,
`Dife ki Flanbe a (Sa'ir)`. Names aligned with the imam's approved 4:163/6:84: `Job (Ayyoub)`,
`Salomon`, `David`, `Jonas`, `Lout`, `Zakariya`, `Yahya`, `Idris`. `Sila ki Gen Anpil Mizèrikòd la
(Ar-Rahman)` glossed once per surah.

**New names:** `Touwa` (20:12), `Samiri a` (20:85 — Arabic kept, NOT Hamidullah's "Samaritain"),
`Dhoul-Kifl` (21:85), `Maj yo (adoratè dife yo)` (22:17), `Kay Ansyen an` (22:29/33).

**Sajdah:** 22:18 is the sixth; 22:77 the seventh (disputed — counted by Shafi'i/Hanbali, not
Hanafi; flagged for the imam's decision on the mark).

**Surah 20 — 17 flagged.** 20:5 (istawa), 20:12 (Touwa), 20:14 (Allah spoke to Moses; tawhid),
20:15 ("I almost conceal it"), 20:20 (`koulèv` vs 7:107 `gwo sèpan` — two Arabic words), 20:39
("under My eye" literal), 20:46 (maʿiyya), 20:80 (manna/quail spelling), 20:81 (`kòlè Mwen`
literal), 20:85 (Samiri), 20:88 ("but he forgot" — who), 20:96 (handful from the messenger's track
— `(Jibril)` gloss), 20:102 ("blue-eyed"), 20:109 (intercession), 20:111 (al-Qayyum form — the
imam's 2:255 gloss vs the shorter draft form), 20:121 ("Adam disobeyed… and erred" kept literal;
20:122 repentance), 20:130 (five prayers, fiqh note).

**Surah 21 — 17 flagged.** 21:17 (no diversion), 21:22 (burhān at-tamānuʿ; `Senyè Twòn nan`),
21:25 (one message: tawhid), 21:26 (angels "daughters" context), 21:30 (heavens/earth joined — no
science gloss), 21:47 (the Balance), 21:63 (Abraham's "the big one did it"), 21:67 (`Fi` for uff),
21:78 (Salomon/David), 21:82 (`dyab yo (jinn yo)`), 21:83 (Job), 21:85 (Dhoul-Kifl), 21:87 (`lan
naqdira ʿalayhi` = "would not constrain him", never "had no power over him"; Dua Yunus), 21:91
(blown "from Our Spirit" — `(Jibril)`, parallel to 19:17), 21:101 (excludes Jesus/Uzayr/angels
from 21:98), 21:105 (Zabour; `Rapèl la` = the Preserved Tablet), 21:107 (`mizèrikòd pou lemonn yo`).

**Surah 22 — 12 flagged.** 22:5 (embryology terms nutfa/ʿalaqa/mudgha), 22:15 (rope to the
ceiling — two readings), 22:16 (qadar), 22:17 (Sabeyen, Maj), **22:18 sajdah**, 22:28 ("known
days"), 22:29 (tafath gloss), 22:32 (`rit Allah yo` vs the imam's 2:158 `lye sakre (siy rit)`),
22:39 (first permission to fight), 22:52 (Satan casting into the recitation — gharāniq story
rejected as inauthentic; imam may want a book note), 22:70 (the Record), **22:77 sajdah (disputed)**,
22:78 ("He named you Muslims" — Allah per Saheeh, Abraham per Hamidullah).

### Corpus status

| Surah | State |
|---|---|
| 1–7 | approved · audited |
| 8 | 75/75 drafted — **sheikh working here** |
| 9–22 | drafted (129 · 109 · 123 · 111 · 43 · 52 · 99 · 128 · 111 · 110 · 98 · 135 · 112 · 78) |
| 23 | not yet drafted (al-Mu'minun, 118 ayat) |

Sajdah verses drafted so far, all flagged for the book layout: 7:206, 13:15, 16:50, 17:109, 19:58,
22:18, 22:77 (disputed).

## 2026-09-07 (cont.) — Surahs al-Mu'minun (118), an-Nur (64), al-Furqan (77) drafted & loaded

**Files:** `surah-023.part{A,B,C}.json` (1–40 · 41–80 · 81–118), `surah-024.part{A,B}.json`
(1–32 · 33–64), `surah-025.part{A,B}.json` (1–40 · 41–77). 259 segments `ai_drafted`, 0 current.
`audit-surah --status any`: A clean; B clean after 25:7 and 25:20 (`manje manje` → `manje`, v2);
C clean; D: unnoted-qadar on 24:21, 24:38, 24:43, 24:46 fixed with notes; every short-vs-Saheeh
candidate is a Saheeh bracket explanation with the Creole complete.

**Style carried over:** `sa men dwat yo posede (esklav yo)` (4:3/4:24 imam), `endesans` (4:15 imam;
glossed `(zina)` at 24:2/25:68 since both unmarried and married cases are meant), `notab yo` (7:60),
`Gwo Kri a` (11:67/15:73), `Kritè a (Furqan)` (2:53/21:48), `Sèvitè Li a (Mouhammad)` (17:1),
`anba maji` (17:47), `sou figi yo` (17:97), 7:8 balance formula at 23:102, `Wa a, Verite a` (20:114)
at 23:116, `Vivan an` (2:255) at 25:58, `Firdaws` (18:107) at 23:11, 7:54 istawa pattern at 25:59,
`Nou tande, e nou obeyi` (2:285) at 24:51, `Twòn ki Gran an` (9:129) at 23:86. Ar-Rahman glossed once
per surah (25:26).

**New names:** `Mòn Sinayi a` (23:20 — first time the mount is named in the text; 19:52/20:80 left
it unnamed), `moun Pi a (Ar-Rass)` (25:38), `baryè (barzakh)` (23:100), `kalomni an (ifk la)` (24:11).

**Sajdah:** 25:60 is the eighth, flagged for layout.

**Surah 23 — 10 flagged.** 23:14 (`pi bon nan kreyatè yo`), 23:20 (Sinai spelling), 23:27 ("under
Our eyes" literal; the oven), 23:67 (`sou li` = the Sacred House), 23:71 (`Verite a (Allah)`),
23:86 (`Twòn ki Gran an`), 23:88 (`nan men kiyès` literal), 23:91 (tawhid proof), 23:100 (barzakh),
23:116 (`Twòn Nòb la`).

**Surah 24 — 12 flagged (mostly fiqh).** 24:2 (hadd zina 100 lashes; rajm for the married is Sunnah,
not in the verse), 24:3 (prohibition vs description), 24:4 (hadd qadhf), 24:6 (liʿān), 24:10 (the
ellipsis kept), 24:11 (the ifk; Abdullah ibn Ubayy), 24:26 (women/men vs words/people reading — draft
follows Hamidullah), 24:31 (hijab verse: `illa ma zahara` left open; `vwal tèt yo (khimar yo)`),
24:33 (mukātaba; the pardon is for the coerced women), 24:35 (Light verse — `Allah se Limyè` literal,
not "source of light"), 24:55 (istikhlāf promise with its condition), 24:63 (the Messenger's call —
both readings).

**Surah 25 — 10 flagged.** 25:2 (qadar: `fikse l ak yon mezi`), 25:22 (`hijran mahjoura`), 25:30
(abandoning the Qur'an), 25:38 (Ar-Rass), 25:52 (jihad with the Qur'an = daʿwa, Makkan), 25:59
(istawa; "one well informed"), **25:60 sajdah**, 25:68 (the three great sins), 25:70 (deeds replaced
— both readings), 25:77 (duʿāʾ — ours to Him vs His call to us).

### Corpus status

| Surah | State |
|---|---|
| 1–7 | approved · audited |
| 8 | 75/75 drafted — **sheikh working here** |
| 9–25 | drafted (129 · 109 · 123 · 111 · 43 · 52 · 99 · 128 · 111 · 110 · 98 · 135 · 112 · 78 · 118 · 64 · 77) |
| 26 | not yet drafted (ash-Shu'ara, 227 ayat) |

Sajdah verses drafted so far, all flagged for the book layout: 7:206, 13:15, 16:50, 17:109, 19:58,
22:18, 22:77 (disputed), 25:60.

## 2026-09-08 — Surahs ash-Shu'ara (227), an-Naml (93), al-Qasas (88) drafted & loaded

**Files:** `surah-026.part{A,B,C,D}.json` (1–60 · 61–120 · 121–180 · 181–227), `surah-027.part{A,B}.json`
(1–44 · 45–93), `surah-028.part{A,B}.json` (1–45 · 46–88). 408 segments `ai_drafted`, 0 current.
Pre-lint caught three spaced proclitics (27:10, 28:15, 28:31) before load. `audit-surah --status any`:
A/B clean; C: 26:82 `Jou Jijman an` is the deliberate *Yawm ad-Dīn* form (false positive, left);
D: unnoted-sihr on the magician verses (26:34–41, 26:153, 26:185, 28:48) and unnoted-qadar 28:82
fixed with notes (NOTE UPDATED); the four long guillemet spans are Abraham's (26:75–82), Hud's
(26:124–135), Salih's (26:142–152) and Shu'ayb's (26:177–184) speeches — intended; short-vs-Saheeh
candidates are bracket explanations, Creole complete.

**Refrains kept word-for-word across Surah 26:** `Anverite, gen nan sa yon siy; men pifò nan yo pa
t'ap kwè` (×8), `E anverite, Senyè ou — se Li ki Pisan an, Sila ki Gen Mizèrikòd la` (×8), `Konsa, gen
krent Allah, e obeyi m` (×8), `E mwen pa mande nou okenn peman pou sa…` (×5). 27:60–64 refrain `Èske
gen yon divinite ansanm ak Allah?` (×5).

**Style carried over:** Houd, Salih, Chouayb, Lout, `Rakbwa a (Ayka)` (15:78), `chamèl` (7:73),
`majisyen yo te tonbe atè, pwostène` (7:120 imam), `gwo sèpan` (7:107) vs `koulèv` (20:20; now also
27:10/28:31 for *jānn*), `Twòn ki Gran an` (9:129), `Lespri … (Jibril)` pattern (19:17/21:91) for
*ar-Rūḥ al-Amīn* at 26:193, `fè plan` for makr (27:50), `Figi Li` (13:22/18:28) at 28:88, `Lamèk`,
`Mizilman (soumèt)`. 28:13 reuses 20:40; 28:14 reuses 12:22; 28:84 reuses 27:89–90.

**New names:** `houdhoud la (ipoup la)` (27:20), `Saba (Cheba)` (27:22 — ⚠️ collision with the imam's
`Saba (jou repo a)` = sabbath at 4:47; gloss keeps them apart), `foumi` (27:18), `Haman` (28:6),
`Qaroun (Kore)` (28:76), `Mòn Tour la` gloss (28:46). 27:30 embeds the basmala inside a verse — the
imam must substitute his official 1:1 wording.

**Sajdah:** 27:25 (some editions mark 27:26) is the ninth, flagged for layout.

**Surah 26 — 6 flagged.** 26:9 (the refrain form for *al-ʿAzīz ar-Raḥīm*), 26:20 (`egare` = ignorant,
not misguided), 26:86 (Abraham's istighfār for his father), 26:193 (Trustworthy Spirit = Jibril),
26:200 (disbelief "inserted" — qadar wording), 26:213 (addressed to the Prophet as a warning to all).

**Surah 27 — 15 flagged.** 27:4, 27:8 ("whoever is at the fire" — Moses/angels, not Allah), 27:10
(*jānn* → `koulèv`), 27:18 (`foumi` spelling), 27:20, 27:22, 27:25 sajdah, 27:30 (basmala), 27:44
("with Solomon", not "to Solomon"), 27:50 (makr), 27:65 (only Allah knows the ghayb), 27:75 (the
Preserved Tablet), 27:80 ("the dead" = disbelievers; not a proof-text on the dead hearing), 27:82
(the Beast of the Earth — real), 27:88 (mountains passing — Day of Resurrection, no science gloss).

**Surah 28 — 13 flagged.** 28:6 (Haman), 28:7 (*waḥy* to Moses' mother = inspiration, not prophethood),
28:15 (the killing was unintended; before prophethood; forgiven 28:16), 28:19 (who speaks), 28:27
(labour as mahr — fiqh note), 28:30 ("from the tree" = where the voice came from, no ta'wīl either way),
28:46 (`Mòn Tour la`), 28:55 (the `nou/nou` ambiguity — "for us our deeds, for you yours"; imam picks
the clearer form), 28:56 (Abu Talib; guidance is Allah's alone), 28:68 (Allah chooses; no choice was
theirs), 28:76 (Qaroun), 28:85 (`ma'ād` = Makkah or the Hereafter), 28:88 (`sof Figi Li` literal).

### Corpus status

| Surah | State |
|---|---|
| 1–7 | approved · audited |
| 8 | 75/75 drafted — **sheikh working here** |
| 9–28 | drafted (129 · 109 · 123 · 111 · 43 · 52 · 99 · 128 · 111 · 110 · 98 · 135 · 112 · 78 · 118 · 64 · 77 · 227 · 93 · 88) |
| 29 | not yet drafted (al-Ankabut, 69 ayat) |

Sajdah verses drafted so far, all flagged for the book layout: 7:206, 13:15, 16:50, 17:109, 19:58,
22:18, 22:77 (disputed), 25:60, 27:25.

## 2026-09-24 — Surah 8 (al-Anfal) audited (sheikh finished 2026-09-06)

**Live status on arrival:** 8, 9, 10 approved (finished 09-06 / 09-10 / 09-18); **sheikh in 11**
(100/123 approved, editing 11:94–95 today); 12–28 drafted. (Homebrew `node` was broken by an
`ada-url` bump — fixed with `brew upgrade node` → 26.9.0.)

**Four-layer audit:** A clean. B: one mechanical (8:35 space before `.`) — **not committed**, because
the same line carries a stray English word (`refize keeps .`, almost certainly autocorrect of `kwè`);
committing would mint a new version that still says `keeps`. C clean. D: nine short-vs-Saheeh
candidates (8:35, 38, 51, 55, 57, 63, 65, 67, 73) — all read against EN/FR, Creole complete; the
gap is Saheeh's bracket glosses.

**Meaning pass (all 75 against EN/FR):** 11 imam edits reviewed. Three annotations posted to
`/read/surah/8` (`scripts/data/audit-findings/surah-8.json`):
- 8:35 `kontni` — `keeps` → restore `refize kwè.`
- 8:36 `kontni` — his edit made *thumma yughlabūn* `paske, y'ap venk yo` ("because") — should be
  `apre sa` (sequence, not cause).
- 8:62 `ponktiyasyon` — `ak sekou Li ak avèk kwayan yo` doubled conjunction.

**Open lexicon question (not annotated):** *dhāt aṣ-ṣudūr* is `sa ki nan kè` at 2:235, 3:119, 3:154,
4:63, 5:7 but `sa ki nan lestomak` at 7:43, 8:43, 10:57, 11:5 — both approved by the imam. Pick one
before the book compile.

**Tooling gap:** the `english-word` lint is a fixed word list and missed `keeps`. A generic check
(ASCII-only word not in a Creole lexicon) would catch the autocorrect class.

**Imam edit patterns seen in 8:** `(l)` object clarifier (8:6), `fakilte` for *furqān* as
discernment (8:29), `kite lakay yo` (8:47), parenthetical glosses on hypocrites (`moun ki gen dout
yo`, 8:49), `konfyans yo fè nou` for *amānāt* (8:27), `Ala yon bon Pwotektè! E ala yon bon Sekourè!`
(8:40).

**Follow-up (same day):** Randy accepted all three Surah 8 notes. Applied as new `human_edit`
versions promoted through the RPC (8:35 v2→v3, 8:36 v2→v3, 8:62 v1→v2), `audit_logs` action
`audit_annotation_applied`, annotations marked `resolved`. Re-audit: A/B/C clean.

## 2026-09-24 — Surah 9 (at-Tawbah) audited (sheikh finished 2026-09-10)

**Four-layer audit:** A clean. B: 9 mechanical (curly apostrophes ×9, bracket padding 9:3) —
committed. C clean. D: 9:7 `hanif` flag is a false positive (no hanif in the verse); 9:15/9:27 qadar
wording is exact (`aksepte repantans nenpòt moun Li vle`); nine short-vs-Saheeh candidates all
complete (9:93 is his tightened rewrite, meaning intact).

**Meaning pass (all 129; 47 imam edits):** 8 annotations posted (`surah-9.json`):
- 9:12 `kontni` — `yo violence sèman yo` → `vyole` (second autocorrect English/French word after 8:35).
- 9:43 `kontni` — orphan `ou` + `bay mantè` → `bay manti`.
- 9:52 `kontni` — `nou`/`nou` we/you ambiguity (same class as 28:55); bracket clarifiers proposed.
- 9:126 `kontni` — `nou pase yo aleprèv` reads as "we (believers) test them"; passive → `y'ap pase yo`.
- 9:3 `L'yo` → `lòt bagay ak Allah yo` (matches 9:1); 9:50 `ya l rejwi` unclear; 9:70 `injistis`
  (1×) vs `enjistis` (94× in 87 approved verses); 9:104 `ki Sila ki` doubled.

**Left alone (his deliberate choices):** `mekreyan` (also 3:100, 4:150), `akontre kè yo` (9:54),
`profan/profane` (9:37), `(asosyatè)` gloss after `mouchrikin` (9:4, 6, 17, 28, 36, 113 — his
recurring move; fold into drafts), `Ou pa bezwen tris` (9:40), `fèmte` for *ghilẓa* (9:123),
`(ou moun k'ap jene yo)` for *as-sā'iḥūn* (9:112).

**Follow-up:** Randy accepted six Surah 9 notes (9:3, 12, 43, 70, 104, 126) — applied via RPC,
annotations resolved; 9:50 (`ya l`) and 9:52 (`nou/nou`) left open for the sheikh. Re-audit A/B/C
clean. (9:70 note corrected: `enjistis` is 94× in 87 approved verses; the earlier "92" was a
substring verse count.)

## 2026-09-25 — Surah 10 (Yunus) audited (sheikh finished 2026-09-18)

**Four-layer audit:** A clean. B: 5 mechanical committed (spaced proclitics 10:11/10:98, curly
apostrophes, `(Kor'an)Li` spacing, `sa !`); **`Bondye` at 10:104** (high). C: same. D: sihr/qadar
flags on the Moses–magicians verses and 10:25/10:107 — wording exact, no change; short-vs-Saheeh
candidates complete.

**Meaning pass (all 109; 23 imam edits):** 9 annotations (`surah-10.json`):
- 10:11 `kontni` — rewrite lost the conditional consequence ("their term would already be ended")
  and *yaʿmahūn*. Note: the **AI draft here was also garbled** (v4), as was 10:12's (`dout ak
  ipokrizi` for *ḍurr*) — the imam was repairing bad drafts, not polishing good ones.
- 10:12 `kontni` — lost "to the transgressors"; `rele nou` → `Nou` (divine).
- 10:98 `kontni` — `chastisman` (1×) vs `chatiman` (131×); `lavi desann la` vs `lavi monden an` (42×);
  added `anpil`; gloss `(Yinous la)` → `(Younous)` (ou-transliteration like Houd/Mouhammad).
- 10:104 `non` — `(sèl grenn Bondye)`.
- 10:38 `kontni` — `rele nenpòt saw vle pou èd nou pap kapab` broken + adds "you won't be able".
- 10:29 (+10:28) `kontni` — nou/nou ambiguity (same class as 9:52, 28:55).
- 10:4 `resisiste` → `resisite`; 10:51 `trota` → `twò ta`; 10:10 `priyè yo ap:` → `se:`.

**Open policy question — `Bondye`:** approved text has it at 4:5 `Bondye (Allah)`, 6:116 `(Bondye a)`
(annotation open since 09-05, not acted on), 10:104, 114:3 `Bondye moun yo` (*ilāh an-nās*). The
sheikh keeps reaching for it as a gloss; the house rule says `Allah` only. Needs a decision from
Randy/the sheikh rather than another annotation.

**Corpus-wide cleanup candidates (not annotated):** `pap` 13× (all Surah 2) vs `p ap` 240×;
`nwayaj` (10:90) vs verb `neye`; `sa ki nan kè` vs `sa ki nan lestomak` (see Surah 8 entry).

**Follow-up:** Randy accepted all nine Surah 10 notes — applied via RPC as 10 new versions (10:28
and 10:29 both edited for the one nou/nou note), annotations resolved. Re-audit A/B/C clean;
`Bondye` gone from Surah 10 (still at 4:5, 6:116, 114:3 — policy question open).

## 2026-09-25 — Corpus consistency pass, Surahs 1–11 (editor handoff prep)

**Live status on arrival:** 1–11 fully approved (Surah 11 finished; not yet audited); **sheikh in 12**
(5/111 approved) — Surah 12 untouched. Randy's ask: make everything the imam has approved consistent
enough to hand to a copy-editor, and report the recurring issues. Report page (private):
https://claude.ai/artifact/AH9DFXHg1vpRjWksH57Mam

**Gap found:** the verse-by-verse meaning pass only began at Surah 8. Surahs 1–7 (and 11) had only the
mechanical lint, which is why 3:17 sat as a duplicate of 3:16 since August and why 2:175 was a verbatim
copy of 2:174. Today: 11 parallel reviewers read every ayah of 1–7 and 11 against Arabic/Saheeh/Hamidullah
(~217 findings), each verified against the stored AI draft; plus a corpus-wide vocabulary scan (approved
words that occur in no AI draft = imam-introduced noise) and Arabic-anchored term checks.

**New tool:** `scripts/apply-text-edits.mjs` — applies a reviewed JSON of exact find→replace edits to
approved verses (new append-only versions via the RPC, `audit_logs` action `text_edit_applied`, optional
annotation resolution, `maxSurah` ceiling, dry-run default). Edit sets live in `scripts/data/consistency/`.

**Applied (360 distinct verses; drift check 0 desynced after each batch):**
- `audit-surah --commit` on 2 and 11 — 12 verses (curly apostrophes, bracket spacing, oken/pròp).
- `a-orthography` — 164 verses, meaning-neutral: D2 regressions (tap/pap/pat/poun/baw), minority
  spellings → house form (chimen, avan, pli, bòn zèv, kolè, zorèy, gro, padone), foreign-keyboard
  spellings (group, têt, règle, akóde, (ou blé), nenpòl kèl), names (**Mèsi→Mesi** = Messiah at 5:72/75,
  Zakari→Zakariya, Thamoud→Tamoud, La Mèk→Lamèk, Taghut→Taghout), quotation close `.»`→`».` (house form,
  391:67), `!».`→`!»`, sentence-boundary fixes.
- `b-meaning` — 177 verses (Randy: apply all). 17 high: duplicated verses **2:175, 3:17** restored; reversed
  referents **2:75, 2:85, 2:145, 2:93**; dropped clauses **1:7** (second group "those astray"), **2:49**
  (vivan), **4:34** (faʿiẓūhunna — was «ekatew de yo»); **4:12** kalala reversed (from the AI draft);
  **2:66** paye→pyete, **2:239** «toutan ma han», **2:275**, **3:83**, **3:180**, **5:91** trayizan→lènmiti,
  **6:129**. Held (not changed): 2:62 `pami` and 2:87 `Sentespri` — posted as questions.
- `c-style` — 68 verses (Randy: C1–C4): **Mouhammad** only (was Muhammad ×9 / Mohammad ×7);
  **dyab la (shaytan)** (was Satan (Chaytan) / dyab la (Satan)); **Bondye** removed at 4:5, 6:116;
  **one word per divine Name** — Padonè (al-Ghafūr), Plen Mizèrikòd (ar-Raḥīm), Saj (al-Ḥakīm),
  byen Enfòme (al-Khabīr), sevè nan chatiman, rapid nan fè kont, Diy pou lwanj.
- `d-residual` — 20 verses from the post-pass rescan (demèm, an adoran, lama-n, pouki, infidèl, janmè,
  epwèv, chaken, depan, dwat chemen yan, bokou, pwèv, mezon, **nwayaj** at 10:90).

**Deferred by decision:** C5 *ṣadr* — `kè` in 3–5 (3:29, 3:118, 3:119, 3:154, 4:90, 5:7) vs `lestomak` in
6–11. 3:154 now reads «teste sa ki nan kè nou… pirifye sa ki nan kè nou» (breasts and hearts merged).
Editor/sheikh to settle.

**Notes for the sheikh:** 19 annotations by `Odit konsistans 1–11 (25 sept.)` — 17 «CHANJE (konfime
tanpri)» on the high-severity repairs + 2 «KESYON» (2:62, 2:87); files
`scripts/data/audit-findings/consistency-surah-{1..6}.json`. 21 older open notes closed by the edits.
Still open from before: 3:103 (lowercase `dife` is correct — "a pit of fire"; can be closed), 9:50, 9:52.

**Post-pass verification:** four-layer audit on 1–11 → structural clean, no mechanical findings (2:229
`nan nan` is correct); no `.»`, curly quotes, Mèsi, Muhammad/Mohammad, Satan, Padonnen-as-attribute left;
approved words absent from every AI draft 212 → 124 (remaining are legitimate Creole or the sheikh's
deliberate forms: mekreyan, asosyatè, fakilte, profan, akontre, aleprèv).

**Recurring patterns (for the drafting side):** (1) the imam's edits occasionally replace a verse with its
neighbour — read every verse, don't trust a green lint; (2) `nou`/`ou`/`yo` slips reverse meaning (~30);
(3) phone autocorrect/dictation injects English/French and wrong-but-real Creole words (Mèsi, gè, sè,
paye, swè, trayizan); (4) divine-Name wording drifts by surah; (5) AI-draft errors can be approved
unchanged (4:12, 4:123).

**Follow-up — drafts drifted too:** drafts 13–28 (not approved, not touched) carry `Padonnen` ×10
(14, 22, 24, 25, 27, 28), `Ki Gen Mizèrikòd` / `Sila ki Gen Mizèrikòd la` ×15 (24, 26–28) and `Pisan` ×13
(22, 26, 27; corpus is `Pwisan`). Align them to the Name list before the sheikh reaches them.
Editor's-call orthography left as-is (both valid): aprè/apre 128/77, vrè/vre, esplike/eksplike,
remèt/renmèt, Hajj/pelerinaj.

## 2026-09-26 — Drafts 13–28 pre-review (aligned to the approved corpus + meaning pass)

**Why:** make the sheikh's pass on 13–28 faster and safer. The 1–11 audit showed three draft-side causes of
his work: divine-Name wording that drifted by surah, AI-draft errors approved unchanged (4:12, 4:123), and
unclear referents that he later "fixed" into reversals. Surah 12 (he is in it) was not touched.

**Starting point:** 1,633 verses, all `ai_drafted`, all Opus drafts, file == DB for every verse, no human
versions. Mining his edits of the 1,589 Opus-drafted approved verses in 1–12: 47% approved unchanged, edit
rate falling from ~100% (Surah 2) to 12–35% (8–11). His context-free preferences (`n'ap retounen`,
`dyab la (shaytan)`, Mouhammad, D2) were already in 13–28; the drift was in divine Names and a few terms.

**Batches** (`scripts/data/consistency/2026-09-26-drafts-*.json`, applied with the new
`scripts/apply-draft-edits.mjs`, loaded with `load-creole-drafts.mjs --reason <batch> --model claude-opus-5-5`):
- `a-names` — 54 verses. One word per Name (Padonè, Plen Mizèrikòd, Pwisan, Konnen, Saj, Tande,
  byen Enfòme, Diy pou lwanj, Konpatisan, Endiljan, Sibtil, Vas); syntax `Allah se Sila ki X, ki Y` →
  `Allah X, Y` and *innahu huwa* → `se Li ki X, ki Y`; Surah 26 refrain ×8; 27:30 basmala = 1:1.
- `b-terms` — 23 verses. `lòt lavi a` → `lavi aprè a` (19; 0× in approved text), `imb` → `enb` (3),
  19:35 *kun fa-yakūn* → «Fèt», epi li fèt.
- `c-review` — 181 edits / 172 verses from a ten-way verse-by-verse read against AR/EN/FR and the
  approved parallels (96 draft verses share Arabic with an approved verse). 3 high — reversals at 16:20 and
  25:3 (false gods "create" → "are created") and 27:60 ("We could not make the trees grow"); 30 medium —
  e.g. 19:22 `ansent de li` (read as "pregnant by him"), 19:11 direction reversed, 18:42, 21:80
  `kòt an fè`, 28:38 `fè yon tou` ("take a walk"), 20:66 `jete nou` ("throw us"); 121 low — gloss
  placement, referent clarifiers, the sheikh's approved wording for identical Arabic (Moses in 26 ↔ 7,
  Noah/Hud refrains ↔ 7/11), refrains made identical. Plus 25 Arabic-anchored consistency edits:
  *lā ilāha illā huwa* → `apa de Li` ×6, taqwā → `gen lakrentif pou Allah` ×15, the 2:255 formula ×2,
  *al-ghābirīn* → `moun ki te estèmine yo` (his own edit at 7:83), `Jou terib`.
- `d-notes` — Creole translator notes where the pre-review made an interpretive choice (16:62, 20:110,
  21:28, 22:63, 22:76).
- `e-residual` (approved, via apply-text-edits) — 4:29 `toujou Gen Mizèrikòd` → `toujou Plen Mizèrikòd`,
  a C4 miss surfaced when the linter learned the locks.

**Result:** 244 of 1,633 draft verses revised (26: 51, 27: 24, 24: 22, 19: 19, 22: 19, 28: 18 …). Each
revision is a new `ai_generated` version — originals kept, drafts still `ai_drafted`, never current. File ==
DB for all 1,633; `repair-current-flags` 0 desynced; no version written in Surah 12.

**Tooling:** `audit-surah.mjs` now reports `style-divine-name`, `style-prophet-name`, `style-satan`,
`quote-close-period`; the `Jou Jijman` false positive (Yawm ad-Din is itself locked) is fixed; `pitit pitit`
(grandchildren) shielded. Re-audit of 13–28: 0 mechanical, 0 terminology; left = length candidates, 6 long
speeches (verified), 6 heuristic "unnoted" triggers. TEMPLATE_SURAH_DRAFT.md §2 gains the settled forms,
§8 the recurring draft defects, so 29+ are drafted right the first time.

**Still open (sheikh/editor):** `siy` vs `vèsè` for recited āyāt (approved text itself mixed, ~96/24);
ṣadr `kè`/`lestomak`; aprè/apre-type pairs; `Oswa èske` for *am* (he kept it 9 of 12 times — left as is).

## 2026-09-26 — Surahs 29–31 drafted (al-ʿAnkabūt, ar-Rūm, Luqmān) + pre-reviewed

The sheikh is in 12 (20/111 approved; 15 of those 20 unchanged from the draft). 163 new ayat drafted, one surah per
drafting agent, each working from TEMPLATE_SURAH_DRAFT.md, a model draft file and a source pack per ayah (AR, Saheeh,
Hamidullah, plus the sheikh's approved wording and the pre-reviewed 13–28 wording wherever the Arabic overlaps —
63 of 163 ayat had a parallel). Pre-lint with the audit's own rules (0 findings), loaded as v1, then an
independent reviewer per surah: 29 → 5 fixes (29:32–33 tense — the angels speak *before* the destruction, so
`l'ap pami moun ki pral estèmine yo`; 29:25, 29:38, 29:7 to approved wording), 30 → 2 (30:30 fitra clause moved
out of the gloss; 30:54 al-Qadīr), 31 → 0. The 30 review surfaced that the sheikh renders al-Qadīr as **Kapab**
(4:133, 4:149); aligned drafts 16:70, 22:39, 25:54 too and added it to TEMPLATE §2.
Batch `scripts/data/consistency/2026-09-26-drafts-29-31-review.json` (10 verses, v2).

Flagged for the sheikh (Creole notes attached): 29:2, 3, 8, 14, 45, 46, 69 · 30:2–4 (ar-Rūm = «Women yo (ar-Rum,
Bizanten yo)», ghulibat reading), 27, 30 (fitra), 39 (riba), 47 · 31:6 (lahw al-hadith), 12 (Loukman), 13, 14,
15, 32, 34. Four-layer audit `--status any` on 29–31: structural 0, mechanical 0, terminology 0; only heuristic
`unnoted:predestination` (6) and two length candidates (30:13, 30:27 — checked, complete).
Next to draft: Surah 32 (as-Sajda, 30 ayat).

## 2026-09-26 — Surahs 32–34 drafted (as-Sajda, al-Aḥzāb, Sabaʾ) + pre-reviewed

The sheikh is still in 12 (20/111 approved); 32–34 had no segments. 157 new ayat drafted with the 29–31 recipe:
one drafting agent per surah from a source pack (AR, Saheeh, Hamidullah + approved 1–12 and pre-reviewed 13–31
wording wherever the Arabic overlaps — 34 of 157 ayat had a parallel), pre-lint with the audit's own rules
(1 finding: 33:41 `anpil anpil`, kept — the Arabic adds *dhikran*; now shielded in `repeated-word` like
`pitit pitit`), loaded as v1, then an independent reviewer per surah: 32 → 2 (32:17 `kache pou yo` read as
"hidden *from* them" → `rezève an kachèt pou yo`; 32:24 both patience and certainty inside *lammā*),
33 → 12 (all approved-parallel wording for identical Arabic: 33:19/30 `E sa, pou Allah, se fasil`, 33:17/65
`ni pwotektè ni sekourè`, 33:39 `Kontab`, 33:53 `fè Pwofèt la mal` per 9:61, 33:7, 9, 58, 70, 71), 34 → 2
(34:26 `[tou de bò yo]` so "between us" is not read as "between you"; 34:50 `Li Tande, Li byen Pwòch`).
Batch `scripts/data/consistency/2026-09-26-drafts-32-34-review.json` (15 verses, v2). The recurring refrains are
now a row in TEMPLATE §2.

Flagged for the sheikh (Creole notes attached): 32:4 (istawā), 5, 9, 11, 13, 15, 21, 23 (liqāʾih readings), 29 ·
33:4–6, 26, 28–37 (the Prophet's wives; 33:37 Zayd/Zaynab, weak reports rejected in the note), 40 (khātam
an-nabiyyīn), 43, 49–53, 55–57, 59 (jalābīb), 61, 72 (al-amāna) · 34:10–14 (David, Solomon, the jinn), 21, 23, 26
(al-Fattāḥ = `Gran Jij la` — not yet a fixed Name), 28. Open term choices for him: al-Fattāḥ; `koalisyon yo
(al-Ahzab)`; `alye nou (mawali nou)` 33:5; `madanm Pwofèt la`; 32:9 `Se piti nou rekonesan` (23:78) vs his 7:10
`Se yon ti pati nan nou ki rekonesan` for the same Arabic.
Four-layer audit `--status any` on 32–34: structural 0, mechanical 0, terminology 0; four length candidates
(33:38, 33:41, 34:35, 34:41 — checked, complete).
Next to draft: Surah 35 (Fāṭir, 45 ayat) — done the same day, below.

## 2026-09-26 — Surahs 35–38 drafted (Fāṭir, Yā-Sīn, aṣ-Ṣāffāt, Ṣād) + pre-reviewed

The sheikh is still in 12 (20/111 approved). 398 new ayat, same recipe as 29–34: one drafting agent per surah
(37 kept whole — 182 ayat — so its refrains stay word-for-word identical: 78/108/129, 79/109/120/130,
80/105/121/131, 81/111/132, 40/74/128/160; the dual at 119/122 and the missing *innā* at 110 differ on purpose),
source packs with approved 1–12 and pre-reviewed 13–34 parallels (106 of 398 ayat had one), pre-lint 0, loaded as
v1, then an independent reviewer per surah: 35 → 8 (+1 of mine: 35:25 `ak Sòm yo (Zabur), ak Liv ki klere a` =
3:184), 36 → 4, 37 → 3, 38 → 2. Nearly all are the sheikh's wording for identical Arabic (6:164 `okenn moun p ap
pote chay yon lòt`, 2:119, 6:109, 6:165, 7:53, 2:28/10:56 `se vè Li n'ap retounen`, 6:37 `gen pouvwa pou`); the
meaning-level ones: 36:41 *dhurriyya* → `desandan yo` (he keeps `desandan` apart from *ābāʾ* = `zansèt`; the
"forefathers in Noah's ark" reading stays in the note), 37:91 `dye yo a` (singular) → `dye yo`, 37:107/144 glosses
`(pitit la)` / `(pwason an)`, 35:10 `leve yo`, 38:41 *nuṣb* `mizè` (not `fatig`), 38:75 `ki konsidere tèt yo
siperyè` (not `moun ki kwè yo` = "the believers"). Batch `2026-09-26-drafts-35-38-review.json` (18 verses, v2).
The new approved-parallel forms are a second refrains row in TEMPLATE §2.

Flagged for the sheikh (57, Creole notes attached): 35:1, 8, 10, 18, 28 (*innamā yakhshā*), 30, 32, 39 · 36:12, 38,
52, 65, 69, 71, 82, 83 · 37:1–10 (oath; shooting stars), 62–65 (Zaqqūm), 88–89 (Abraham's *taʿrīḍ*), 96, 101–112
(the dream and the sacrifice), 123–130 (Eli, *Il Yāsīn*), 140–147 (Jonas), 149–164 · 38:18, 22–25 (David; 38:24
sajda), 31–34 (Solomon — both tafsir readings in the notes), 41, 44 (Job), 69, 72, 75 (*bi-yadayya*, literal).
Open choices for him: oath form `Pa Kor'an an …` (36:2, 38:1) vs `Mwen sèmante sou …` (37:1–3, three-part oath);
`lasitid` (35:35, *lughūb*) — Creole enough?; 38:6 *yurād* reading; 36:35, 36:75 two-reading verses.
Four-layer audit `--status any` on 35–38: structural 0, mechanical 0, terminology 0; 18 length candidates
(terse Arabic or speeches continuing into the next verse — all checked, complete).
Next to draft: Surah 39 (az-Zumar, 75 ayat).

## 2026-09-28 — Surahs 39–42 drafted (az-Zumar, Ghāfir, Fuṣṣilat, ash-Shūrā) + pre-reviewed

The sheikh is in 12 (61/111 approved, up from 20). His new edits since 09-26 are light (12:13–41: word choices
like `chemiz → rad`, `pifò lèzòm pa konnen sa`); the one that recurs in this batch is 12:2 `yon Kor'an an [lang]
arab`, now used at 39:28, 41:3, 42:7 and aligned in drafts 13:37, 20:113. Corpus export refreshed (1,657 approved
verses incl. 61 of 12) before building the packs. 267 new ayat, same recipe as 29–38: one drafting agent per
surah (74 ayat had an approved/draft parallel), cross-surah fixed forms set in the brief (`Ha, Mim.`, the 39:1/40:2
"revelation of the Book" frame), pre-lint 0, v1 loaded, independent reviewer per surah: 39 → 9, 40 → 4, 41 → 3,
42 → 9, plus 9 of mine. The high one: **42:51** read "it is not possible for *Allah* to speak to anyone" — the
Arabic limits the human (*mā kāna li-basharin*); now built like approved 3:79. Others: 42:23 `afeksyon nan lyen
fanmi an` (neutral between the readings), 42:15 = his 2:139 `aksyon pa nou pou nou, aksyon pa ou pou ou`, 41:22
`(mekreyan yo)`, 41:34 `lènmiti` (not `lènmitye`, one vowel from `lanmitye` "friendship"), 41:11 = 2:29 `Li fikse
vè syèl la`, 40:2 = 6:96 `Sila a ki Pwisan, ki Konnen`, `Senyè lemonn yo` (39:75, 40:64–66, 41:9; 11× approved).
Batch `2026-09-28-drafts-39-42-review.json` (34 verses) + `2026-09-28-residual-intiqam.json` (15:79 `pran
reparasyon`, = 7:136).

**Stale-source defect found and closed.** Three 39 draft notes cited as "approved" wording the sheikh had
replaced (3:4 `Mèt vanjans` → his `se Li ki gen pouvwa pou pini`; 10:32; 3:136): the drafting agents had read
`scripts/data/translations/surah-001…012*.json`, which are the ORIGINAL AI drafts, not his text. A check of all 201
"(apwouve)" quotes in the 13–42 notes against the DB found only those three (37:38 cites a weak example but uses
his majority form). Fixed the three texts + notes and the same `vanjans` at 14:47 and 15:79; CLAUDE.md now warns
about the files; briefs point agents to a DB export of the approved text instead. TEMPLATE §2 gains a third
refrains row.

Flagged for the sheikh (56, Creole notes): 39:3, 7, 23, 42, 44, 53, 65, 67–69 (grip and right hand, literal; the
Horn), 71–75 · 40:7, 10, 11, 15, 28–37 (the believer of Pharaoh's family; 40:35 placed as Allah's comment per
Saheeh), 43, 45, 46 (barzakh), 55, 60, 85 · 41:9–12 (days of creation), 17, 20–22, 30, 34, 37–38 (sajda), 44 ·
42:5, 7, 11 (*laysa ka-mithlihi shayʾ*), 13, 15, 23, 38, 40, 51, 52. Open for him: al-mawadda reading (42:23),
41:41 completion `[y'ap resevwa pinisyon yo]`, 41:10 *sawāʾan lis-sāʾilīn*, 40:43 *laysa lahu daʿwa*.
Four-layer audit `--status any` on 39–42: structural 0, mechanical 0, terminology 0; 9 length candidates, checked,
complete. Files == DB for all 486 touched verses; all still `ai_drafted`, none current.
Next to draft: Surah 43 (az-Zukhruf, 89 ayat).

## 2026-09-29 — Surahs 43–46 drafted (az-Zukhruf, ad-Dukhān, al-Jāthiya, al-Aḥqāf) + pre-reviewed

The sheikh is at 99/111 in 12 (audit of 12 due when he marks it done; noted so far: curly `’` in `Y’ap`/`k’ap`,
a double space in 12:92, `mizerikòd` unaccented at 12:87, interpretive glosses he added at 12:68 and 12:75).
Approved-corpus export refreshed (1,695 verses) and handed to the agents as `approved.txt` (not the repo's AI
draft files). 220 new ayat, one drafting agent per surah, fixed cross-surah forms in the brief (`Ha, Mim.`,
`Pa Liv ki klè a!`, 45:2 = 46:2 = 39:1), pre-lint 0, v1 loaded, independent reviewers: 43 → 6, 44 → 4, 45–46 → 6,
plus 2 spelling fixes (`padone` → `padonnen`, 43:89, 46:16). The high one: **43:33** — a double negative reversed
the verse ("were it not that people would *not* become one community"). Others: 43:61 *fa-lā tamtarunna* is a
command (`pa nan dout sou li`, = 11:17) and "follow me" is the Prophet's (`[di, O Mouhammad]`); 46:9 `Mwen pa yon
nouvo kalite [mesaje]` / `sa ki pral rive m`; 46:31 full forgiveness in the text, Hamidullah's "some" in the note;
44:54 `Houri (fanm Paradi ki klere ak bote)` (`blan` read as skin colour); 44:9, 43:83 `amize tèt yo` (6:91).
Batch `2026-09-29-drafts-43-46-review.json` (15 verses, v2).
Flagged for the sheikh (37): 43:4, 15, 19, 20, 36, 55, 57–59, 61, 81 (conditional "if the Most Merciful had a
son" — alternative readings in the note), 84, 86, 88 · 44:3, 4, 10, 16, 18, 43, 45, 49, 54 · 45:14, 18, 23, 24,
34 · 46:9, 10, 15, 21, 29–32, 35.
Audit `--status any` 43–46: structural/mechanical/terminology 0; 13 length candidates checked, complete.
Files == DB for all 220; all `ai_drafted`, none current.
Next to draft: Surah 47 (Muḥammad, 38 ayat).

## 2026-09-29 — Surahs 47–51 drafted (Muḥammad, al-Fatḥ, al-Ḥujurāt, Qāf, adh-Dhāriyāt) + pre-reviewed

190 new ayat, same recipe (one drafting agent per surah; packs from the DB export of approved text + drafts
13–46; fixed forms in the brief: 50:1 `Qaf. Pa Kor'an an ki gen glwa a!`, 51:1–4 `Mwen sèmante sou … ak sou …`,
every *yā ayyuhā alladhīna āmanū* in 49 = `O nou menm ki kwè!`), pre-lint 0, v1 loaded, three independent
reviewers: 47–48 → 2, 49–50 → 2, 51 → 6. Fixes: 48:10 `Se men Allah ki anwo men yo` (literal; "Men Allah…" read
as "But Allah…"), 48:15 and 49:14 we/you referents (`Nou menm (Bedwen yo), nou …`, `Nou menm, nou poko kwè`),
51:58 Names out of the `Sila ki … la` form, 51:48 `e ala byen Nou prepare l!` (not a pseudo-Name `Preparatè`),
51:49 `an koup` (6:143; `pè` also = fear), 51:35/41/59, 50:40 `pwostènasyon`.
Batch `2026-09-29-drafts-47-51-review.json` (10 verses, v2).
Flagged (38, Creole notes): 47:4, 15, 19, 20, 31, 35, 38 · 48:1, 2, 10, 18, 25–27, 29 · 49:1–6, 9–14 · 50:16–18,
30, 35, 38 · 51:19, 47, 50, 56, 58.
Audit `--status any` 47–51: structural/mechanical/terminology 0; 13 length candidates checked, complete.
Files == DB for all 190; all `ai_drafted`, none current.
Next to draft: Surah 52 (aṭ-Ṭūr, 49 ayat).

## 2026-10-03 — Surahs 52–59 drafted (aṭ-Ṭūr → al-Ḥashr) + pre-reviewed

Live DB first: 1–13 now approved (1,750 verses; 12 and 13 complete), 14–51 drafted. Approved-corpus export
refreshed from the DB and handed to the agents (not the repo's AI-draft JSON). 415 new ayat, same recipe: source
pack per surah (AR/EN/FR + APPROVED/EARLIER-DRAFT parallels by Arabic bigram overlap; 93 ayat had one), one drafting
agent per surah, fixed cross-surah forms in the brief (oath `Mwen sèmante sou … / ak sou …` = 37/51; 57:1 = 59:1;
55's 31-fold refrain, 54's three refrains, 56:74 = 96 — all verified identical by script). Pre-lint 0 after one fix
(55:46 `l ap` → `l'ap`) and a brief error of mine (`djinn` → the approved `jinn`, 9× in 55); v1 loaded; four
independent reviewers (52–53 → 5, 54–55 → 2, 56 → 9, 57–59 → 8) plus 3 of mine (58:18/19/22 `Atansyon!` → the
approved `Ebyen wi!` for *alā inna*). The high ones: **56:59/64/69/72** — in the *a-antum … am naḥnu* contrasts only
a capital letter separated "you" from the divine "We" (`se nou menm ki … oswa se Nou menm ki …`); now `Nou (Allah)`.
Medium: 52:32 `lespri yo` (reads "the spirits", lwa) → `entèlijans yo`; 53:44 `bay lanmò … bay lavi` (= 2:258);
54:2 `maji ki p ap dire`; 56:35 (= 13:5), 56:60, 56:65 referents; 57:14 `[Kwayan yo] ap reponn`; 59:16 `dyab la di`
(the bare `li` gave Satan's words to the man); 59:9 `peyi a (Medin)` (`Kay la` = Ka'aba); 59:23 `Sila ki Sen an`.
Batch `2026-10-03-drafts-52-59-review.json` (27 edits, 25 verses, v2). Notes added to 52:23 / 56:18 (wine of Paradise
≠ the forbidden khamr, 5:90) and 56:60 (qadar of death); 59:11 flagged (nou = we/you inside the hypocrites' promise).
New forms are a fourth refrains row in TEMPLATE §2.

Flagged for the sheikh (93, Creole notes): 52:4, 6, 21, 28, 35, 48 · 53:5–6, 8–11, 13–14, 16, 19–20, 26, 32, 39, 62
(sajda) · 54:1 (splitting of the moon), 2, 14, 16, 17, 37, 43, 49 (qadar) · 55:6, 13, 17, 19–20, 22, 27 (wajh,
literal), 29, 31, 33, 35, 39, 46, 56, 62, 72 · 56:8, 22, 35–37, 75–80 (56:79 both readings), 82–87, 91 · 57:3–4
(istawa = 7:54), 13, 19, 22, 25, 27 (rahbaniyya), 29 · 58:2–4 (ẓihār), 7–13, 22 · 59:2, 5–11 (fayʾ = 8:41), 22–24.
Open for him — **new divine-Name forms** (no approved precedent): al-Barr `Byenfetè` (52:28), al-Muqtadir `ki gen tout
pouvwa` (54:42/55), dhū l-jalāli wa l-ikrām `ki gen Majeste ak Onè` (55:27/78), 57:3 `Premye a (Al-Awwal) … Kache a
(Al-Batin)`, 59:23–24 (Wa a, Sila ki Sen an, Lapè a, Sila ki Bay sekirite a, Gadyen an, Dominatè a — may sound
negative; alt. Toupisan an —, Majestye a, Kreyatè a, Sila ki Bay egzistans lan, Sila ki Bay fòm nan). Also: 53:10
reading (Allah vs Jibril reveals), 53:9 word for "bow", 54:43 *az-Zubur* = earlier scriptures here (not Sòm yo),
Saqar spelling (54:48), 56 group names `konpayon bò dwat/goch yo`, 56:61 (Saheeh "change your forms"), 55:6
*an-najm* stars vs plants, ṣadr `kè` in 59:9/13 (still open corpus-wide), 58:15 vs approved 9:9 «ya pa bon menm».
Audit `--status any` 52–59: structural/mechanical/terminology 0; Layer D 25 (length candidates all checked complete —
terse Arabic or sentences running across verses; 52:15/57:21/58:21 keyword hits, no doctrine at stake).
Files == DB for all 415; all `ai_drafted`, none current.
Next to draft: Surah 60 (al-Mumtaḥana, 13 ayat).

## 2026-10-03 — Surahs 60–69 drafted (al-Mumtaḥana → al-Ḥāqqa) + pre-reviewed

Export refreshed (still 1,750 approved; 1–13). 225 new ayat, same recipe; packs had a parallel for 108. Seven
drafting agents (60 · 61–62 · 63–64 · 65–66 · 67 · 68 · 69); the brief carried this morning's lessons (jinn, Noe,
`Ebyen wi!`, `Nou (Allah)` wherever divine "We" meets "you", named speakers) and fixed forms: 61:1 = 59:1, 62:1/64:1
`… ap glorifye Allah`, 62:1 Names = the 59:23 draft forms, **66:9 = approved 9:73** (both verified by script), 68:1
oath, 69:3 = the Juz Amma *wa mā adrāka* pattern. Pre-lint: 67:7 `l ap` → `l'ap`; 66:12 gloss `(Jibril)` →
`(Gabriel)` (approved 2:97–98, and 66:4 in the same surah). v1 loaded; three reviewers: 60–64 → 3, 65–67 → 5,
68–69 → 2, plus 53:53 (`Lot` → `Lout`, the same slip as 69:9 — the 52–59 review missed it). The high one: **60:4**
— in Abraham's speech "we" and "you" were both a bare `nou` («sa n'ap adore apa de Allah» heard as "what *we*
worship"); the idolaters are now `nou [pèp nou an]`. Medium: 64:7 passive `y'ap resisite nou`; 66:6 `zanj ki rèd`
(`ki di` = "who say"); 66:10 `trayi [mari] yo`; 67:16–17 `an sekirite ke … p ap` (= 7:97–98); 68:32 = 9:59 `dezi nou
ye`. Notes fixed by hand: 66:1 source (honey story Bukhari/Muslim; Māriya report an-Nasāʾī, al-Ḥākim), 62:9 (trade
banned from the call made when the imam sits on the minbar, for those obliged), 61:5 typo.
Batch `2026-10-03-drafts-60-69-review.json` (11 verses incl. 53:53, v2). TEMPLATE §2 gains a fifth refrains row.

Flagged for the sheikh (66, Creole notes): 60:1, 4, 7–13 · 61:5, 6 (Ahmad), 14 · 62:1–3, 5, 9–11 (Jumu'a) · 63:1, 7, 8
· 64:9, 14–16 · 65:1, 2, 4, 6, 7, 11, 12 (divorce rulings) · 66:1–6, 8–12 · 67:1, 5, 9, 14, 16–17 (*man fī s-samāʾ*,
literal), 19, 30 · 68:13, 42 (*sāq*, literal + hadith), 48–49, 51 · 69:1, 5, 13, 17 (the Throne carried by eight),
38, 40, 44–46. Open for him: 69:1 name of the Day (`Reyalite Inevitab la` / `Sa ki Dwe Rive a`), 69:45 *bil-yamīn*,
69:40 the noble messenger = Mouhammad here (Jibril at 81:19), 64:14 `konjwen` vs `madanm`, 65:1 gloss of *fāḥisha
mubayyina* (his 4:19 `(adiltè)` left out to keep both readings), 65:11 subject of *li-yukhrija*, 68:1 gloss `[zanj
yo]`, 62:2 *al-ummiyyīn*. **On approved text, for him to rule on (not touched):** 3:52 `koz` (= `kòz`?) and its
"we support *you*" vs the Arabic "Allah's supporters"; 5:92 / 64:12 `Mesaje Nou an` beside a `nou` = you; 9:9
«Sa y'ap fè ya pa bon menm!» (58:15 drafted differently); Jibril vs Gabriel in drafts 19:17 / 21:91.
Audit `--status any` 60–69: structural/mechanical/terminology 0; Layer D 9 (all checked complete).
Files == DB for all 640 verses on the branch (52–69); all `ai_drafted`, none current.
Next to draft: Surah 70 (al-Maʿārij, 44 ayat).

## 2026-10-03 — Surahs 70–77 drafted (al-Maʿārij → al-Mursalāt) + pre-reviewed

Export refreshed (1,753 approved — the sheikh has started 14: 10/52 approved by the end of this batch; not touched).
297 new ayat, same recipe; seven drafting agents (70 · 71+73 · 72 · 74 · 75 · 76 · 77). Fixed forms in the brief:
77's refrain (10×, = 52:11 without *fa-*, verified identical), *lā uqsimu* = the 56:75 / 69:38 form, 73:1 / 74:1
vocatives, 71 = approved 7:59 / 11:25 (71:2 is 11:25 word for word). Structure: 72:1–19 the Prophet's «…» with the jinn
speech nested ‹…› to 72:15 and Allah resuming at 72:16 (`Nou (Allah)`); 71:5–20 Noe to Allah with his words to his
people nested ‹…›. Pre-lint 0 (new rules: Lot, Jibril). v1 loaded; three reviewers, no high defects: 70–72 → 4,
73–75 → 3, 76–77 → 5. Medium: 70:7 `Nou (Allah)` (`Nou menm` reads "you"); 70:11 the criminal would ransom himself
*by handing over* his children (`lè l livre pitit li yo`, Hamidullah); 74:22 `li mare figi l` (`figi l vin di` → "say");
75:1 bare *lā uqsimu* = `Non!` (no *fa-* for `Ebyen`); 76:9 the givers' `nou` vs the needy `nou [menm ki nan bezwen yo]`;
76:30 *mashīʾa* literal `E nou menm, nou pa vle [anyen], sof si Allah vle` (`pa ka vle` can read as denying human will).
Low: 70:38, 72:23 (= 4:169), 75:33 `ògèy`, 76:20 (`lòtbò` = abroad), 76:29 = 73:19, 77:39 `konplo` (7:195).
Batch `2026-10-03-drafts-70-77-review.json` (12 verses, v2). TEMPLATE §2 gains a sixth refrains row.

Flagged for the sheikh (74, Creole notes): 70:3–4 (fifty thousand years vs 32:5), 15, 19–22, 24–25, 29–31, 40, 43 ·
71:4, 10, 23 (the five idols — spellings Wadd, Souwa, Yagout, Ya'ouk, Nasr), 24–28 · 72:1, 3–4, 6–9, 16, 18–23, 26–28
(the unseen and the approved messenger) · 73:1, 2, 6, 20 (night prayer lightened) · 74:4, 5, 11, 17, 30–31 (the
nineteen), 42, 48, 56 · 75:16–19, 22–23 (seeing the Lord, literal), 27 · 76:1, 3, 9 (*wajh*), 29–31 (*mashīʾa*) · 77:1,
4, 11, 23, 32–33, 35–36, 48. Open for him: 72 quote nesting (‹› inside «»), 72:4 `(Iblis)`, 72:28 subject of
*li-yaʿlama* (messenger vs Allah), 71:10 intensive *Ghaffār*, 75:2 `E non!` vs `Ebyen non!`, 76:30 `pa vle` vs `pa ka vle`
(**81:29**, same Arabic, still `pa ka vle anyen` in the Juz Amma draft), 77:33 `chamo`, 70:4 numeral `(50 000)`.
**Juz Amma (78–114) — found while drafting, for its own pass:** those drafts predate the house style (`k ap` unspaced,
83:10), 78:6 writes the divine "We" lowercase (`Èske nou pa t fè tè a…` reads "you"), and 81:29 needs the 76:30 form.
Audit `--status any` 70–77: structural/mechanical/terminology 0; Layer D 22 — two long quotations (71:5–20, 72:1–19,
intended and verified), 20 length/keyword candidates all checked complete.
Files == DB for all 937 verses on the branch (52–77); all `ai_drafted`, none current.
Next: 52–77 is fully drafted. 78–114 have older Juz Amma drafts (`awaiting_review`) — a house-style pass is the next step.

## 2026-10-08 — Juz Amma (78–114) house-style pass: audit, mechanical batch, meaning review (files only)

Branch `feat/juz-amma-house-style`. Live DB first: the sheikh has finished **14** and is in 15 (approved through 15:3,
1,805 verses) — 14's audit + meaning pass is due (not done here).
**Juz Amma is stored differently from 39–77:** all 564 ayat were imported (`import-juz-amma.mjs`) as ONE current
`ai_generated` version with status `awaiting_review` — they already show in the reader/book. Their source of truth is
`scripts/data/final/surah-NNN.json` (== DB for all 564 before this pass); `translations/surah-078…114.json` are the
pre-review originals (57 differ) — don't edit those. `apply-draft-edits.mjs` gains `"dir": "final"` (accepts
`awaiting_review` while every version is AI) and `setNote`; it no longer prints `load-creole-drafts` commands for
`final/` — that loader writes NON-current versions, which would leave the old text current here.
Audit `--status any` 78–114 (dry): structural 0; mechanical 107 (101 spaced proclitics); terminology 5; Layer D 62.
**Audit gap fixed:** the proclitic rule only matched lowercase — sentence-initial `Y ap`/`N ap`/`L ap` (10 in 78–114)
passed; `Kowran` (4) passed the Qur'an drift check. Both rules widened in `audit-surah.mjs` (0 hits in approved/14–77).
Three batches, applied as one chain to `final/` (the DB-sync check refuses a second batch on an unloaded file):
`2026-10-08-juz-amma-mechanical` (171 edits: D2, Kor'an, Gabriel, Moyiz/Abraham, Mouhammad, jinn, Ka'aba, 114:3 no
`Bondye`, «» incl. multi-ayah spans 79:17–19 with nested ‹›, 109, 112–114) → `-review` (304 edits from six independent
reviewers, 8 high / 171 medium / 125 low) → `-followup` (34: residual `chèche`/`sòti`/`Donk`/`lapriyè`/`pinisyon`, 78:11
divine `Nou … pou n … nou`, and notes D2/`mekreyan`/Gabriel). 349 verses changed; result == simulation. Readable diff:
`scripts/data/consistency/2026-10-08-juz-amma-diff.md`.
High: **79:40** (fear *of* standing before the Lord, not *while* standing; = 55:46) · **81:19** (Qur'an read as Gabriel's
own words → `[ki transmèt li]`, = 69:40) · **81:29** (= 76:30 *mashīʾa*) · **83:15** passive *maḥjūbūn* · **85:3**
*mashhūd* reversed · **90:17** stated "he was among the believers", contradicting 90:11 · **92:20** `(kontantman)` =
taʾwil of *Wajh* → `Figi` (13:22) · **95:1** `fig` = sweet banana in Haiti → `fig frans lan (at-tin)`.
Systemic in the old drafts (all fixed): lowercase divine `nou`/`li` (78:6–40, 80:19–27, 83:13, 105, 88:17–20 passives),
`Vrèman` for *inna* (32 → `Anverite`), `Donk` (0× approved), old *wa mā adrāka* forms, `Dife a (Lanfè)` for *al-Jaḥīm*,
`Senyè tout lemonn`, oath continuations `epi sou` → `ak sou` for *wa-*, bare `krentif`, `chèche` (approved `chache`
52:3), *an-nās* = `lèzòm` (114), *aʿūdhu* = `Mwen chache refij nan` (113/114, = 11:47).
27 flags (`flag_for_imam` set; Creole questions in the review batch and as `scripts/data/audit-findings/surah-N.json`
for `post-audit-annotations.mjs`): 78:8 (how much `Nou (Allah)`), 78:23 *aḥqāb* `[san fen]`?, 78:33 *kawāʿib*, 79:25,
80:1 `[Pwofèt la]`, 81:15 *khunnas*, 83:9/20, 83:36, 85:3, **85:14 al-Wadūd `Plen Lanmou` / 85:15 al-Majīd `Plen Glwa`
(new Names)**, 86:1, 88:17, 89:22 *jāʾa rabbuka* literal, 90:2 *ḥill*, 91:8, 92:15 *al-ashqā* (3 forms), 92:20, 93:7,
94:1 / 114:5 ṣadr, 95:1, 96:2, 97:1 Laylat al-Qadr name, 112:2 *aṣ-Ṣamad*, 113:4 `wanga`?, 114:1 `lèzòm`.
Found outside Juz Amma, not touched: drafts 56:8–41 spell `goch` (→ `gòch`).
**NOT loaded.** Step 3 needs a loader for `final/` that appends a new `ai_generated` version per changed ayah and makes
it current through `set_current_translation_version` with status `awaiting_review` (not approved), then posts the flags.
**Loaded 2026-10-09 ~02:58Z** with the new `scripts/load-juz-amma-revisions.mjs --write --reason "2026-10-08-juz-amma"`:
363 writes, 0 failed — 349 ayat v1→v2 (new `ai_generated` version promoted through `set_current_translation_version`,
status stays `awaiting_review`), 14 note-only updates on the current v1. Re-run = 0 to do (files == DB for all 564).
27 flag annotations posted (`post-audit-annotations.mjs`, author «Revizyon Juz Amma (8 okt.)», 20 surahs).
Re-audit `--status any` 78–114 on the DB: structural 0, mechanical 0, terminology 0; Layer D 50 length candidates
(8 long, 42 short — the flagged ones were checked by the reviewers).
Next: Surah 14 audit + meaning pass (the sheikh finished it); `goch` → `gòch` in drafts 56:8–41.

## 2026-10-26 — Sheikh's 14–20 edit patterns → template + drafts 21–43

Live DB: the sheikh has approved 1–19 in full and is in **20** (approved 20:1–56, 58, 61–75; **20:57, 59, 60 skipped**,
still `ai_drafted`). 14–19 audit + meaning passes are still due (not done here).
Diffed his 168 hand edits in 14–20 against the version he was shown (447 of 670 ayat approved unchanged). Most are
one-off; the recurring ones went into `TEMPLATE_SURAH_DRAFT.md` (§2 row "His edits in 14–20", §4 tense / `pa gras Li` /
short sentences / `[Mwen]` / no added identities). Checked against the approved corpus before applying:
`moun → sa` only when heavens **and** earth are named together (13:15, 17:55) — earth alone stays `moun` (10:99, 14:8),
so 42:5, 72:10, 70:14 untouched; `bilding` is NOT a rule (he approved it at 18:21), so 61:4 untouched.
Batch `scripts/data/consistency/2026-10-26-sheikh-patterns-14-20.json` (15 edits, 15 ayat, `minSurah` 21 — Surah 20
untouched while he is in it): `diverje` → `opoze` (39:3, 39:46 = his 16:124) / `diskite` (41:45, 42:10 = 16:64);
`pran (yon) pitit` → `gen` (21:26, 39:4, 43:16 = 18:4/19:88/19:92); `tout moun ki nan syèl … sou tè a` → `sa ki`
(21:19, 22:18, 24:41, 27:87, 30:26, 39:68); `tizon` → `mòso bwa dife` (27:7, 28:29 = 20:10).
Applied to the files and loaded with `load-creole-drafts.mjs --model claude-opus-5-5` as new non-current `ai_generated`
versions (drafts are never made current, so no RPC call).
Open for the sheikh: approved **10:68** and **19:35** still say `pran yon pitit` against his own 18:4/19:88/19:92;
**16:112** `rat grangou` looks like a slip (draft `rad`; `gou` = taste?); 17:82 `péd`.

## 2026-10-30 — Book Builder: print by juz, section-by-section layout

Branch `feat/book-juz-layout`. No DB/schema change — `ayahLayout` is a new field in the `book_config` settings JSON
(defaults to `"lines"`, so nothing changes until someone switches it and saves).
- Preview menu (top right) gains a **Juz 1–30** group next to the surahs; the PDF / DOCX buttons now download **what the
  preview shows** (`/api/book/export?scope=surah-N|juz-N`; "Front matter & TOC" / "Entire book" = whole book). A single
  surah or juz prints alone — no title page, copyright, TOC, Part dividers or back matter; a juz opens with a Juz page.
  Juz cuts are per-ayah (`ayahs.juz_number`), so Juz 2 starts at 2:142 with a "kontinye · vèsè 142–252 nan 286" header,
  no Bismillah, no intro. Files: `koran-juz-02-<date>.pdf`, `koran-sourat-036-<date>.docx`, `koran-book-<date>.pdf`.
- **Line by line / By section** switch (preview toolbar + Settings tab). By section = one paragraph per Clear-Quran
  passage section: the section's Arabic as one block, then the Creole with small superscript verse numbers.
  **Al-Fatiha is always line by line.**
- PDF headings fold non-Latin-1 letters (Sayaqūl → Sayaqul) — Times can't draw ā/ī/ū; this also fixes the existing
  juz dividers in the full book. DOCX keeps them.
- Logic in `lib/book/scope.ts` (+ `tests/book-scope.test.ts`); verified in the browser (Juz 2, by section) and by
  rendering juz/full PDFs + DOCX offline. Book exports stay rate-limited at 10 per 10 min.

## 2026-11-01 — Book Builder: PDF download fixed; DOCX Arabic corrected

Branch `fix/book-pdf-arabic`. No DB/schema/translation change.
**Symptom:** PDF button → 500 `Book render failed: Cannot read properties of undefined (reading 'id')` (prod logs show the
500s; the message itself was never logged). Reproduced locally on Juz 2; DOCX was fine.
**Cause:** `@react-pdf/renderer` 3.4.5 throws in `reorderLine` on any Arabic line that wraps — 6122 of 6236 verses. Only
one-line verses survived, so very short surahs (112) passed and hid it.
**Fixes:**
- `@react-pdf/renderer` → 4.9.0. It needs `direction: "rtl"` on Arabic or the words in each line come out reversed
  (letters still shaped, so it looks plausible at a glance). Its line height also reaches children as a fixed height, so
  large headings set their own (they overlapped their subtitles).
- Arabic font **Amiri → Scheherazade New**, bundled in `lib/book/fonts/` (OFL) instead of fetched from GitHub at runtime.
  With Amiri the renderer threw pause marks (ۚ) far from their word, sometimes onto another line, and ۞ fell back to an
  asterisk. Scheherazade has all 82 codepoints in the text; 7:1, 2:245, 18:1, 36:52, 69:28, 96:15 checked against HarfBuzz.
- **Would have failed on Vercel even after that:** the whole-book PDF is 4.9 MB (only ~52% of ayat have current text) and
  a plain function response caps at 4.5 MB → now streamed. `@react-pdf/renderer` was also missing from the route's file
  trace (`nodeRequire` hides it) → now a plain `import()`; `react` still comes through `nodeRequire`.
- Each surah is its own `<Page>`, starting on a new page as in the DOCX: whole book 76 s → 9 s. `maxDuration` 120 → 300.
- DOCX Arabic: real RTL paragraphs (`bidirectional`, no RIGHT alignment since Word flips it) and names the font. Not
  embedded — the `docx` library writes the embedded font's path with a raw space, which may make Word call the file
  corrupt, and Word isn't available here to test. Without the font installed Word substitutes another Arabic font.
- PDF Times body/passage text folds non-WinAnsi letters (one case in the corpus: 2:228 `qurū'` → `quru'`, PDF only). `latin1()`
  no longer strips — and ’ from headings.
- Buttons now fetch the file and report errors on the page (was `window.open`: raw JSON in a blank tab, popup-blockable);
  route logs render failures.
Verified on `next build` + `next start` with a throwaway local password against live data: buttons, 850-page whole-book
PDF, Juz 2, surahs, error display. `tests/book-pdf-arabic.test.ts` guards the crash. **Not verified:** on Vercel (needs a
signed-in click), opening the DOCX in real Word (checked in LibreOffice + python-docx).
Test runs added audit rows to the live `audit_logs`: about 30 `book_exported`, one `export_generated`, two sign-ins
labelled "Claude local export test".
Open: the generic Exports page PDF still draws Arabic in Helvetica (no Arabic glyphs).

## 2026-11-30 — Approved-corpus evaluation (1–36) + his 21–36 edits carried into drafts 37–85

Branch `feat/approved-corpus-patterns`. Live DB first: **1–35 approved in full and 36:1–57** (3,760 verses). Not approved
inside that range: 26:221 and 28:88 (skipped), 36:58–83 (he is in 36 — not touched). 37–77 `ai_drafted`, 78–114
`awaiting_review`. Pairs = the last AI version before his first «Reviewer draft save» vs his last save (scripted
consistency/normalisation versions excluded).

**How much he still changes** (verses approved unchanged / words he touched):

| Surahs | Approved | Edited by him | Unchanged | Words touched |
|---|---|---|---|---|
| 14–20 | 733 | 157 | 79% | 2.6% |
| 21–28 | 855 | 181 | 79% | 3.6% (9 big rewrites, e.g. 22:5, 21:54, 28:42) |
| 29–36:57 | 422 | 63 | 85% (31–36: 87%) | 1.3% |

In 29–36 his 82 change spots split: 36 content-word choices, 31 small words (ki/ke/yon/nan/pou/yo), 9 glosses or
brackets, 3 tense, 3 punctuation. Most content-word changes are one-offs — rules can't pre-empt them; the recurring ones
are below.

**Recurring edits in 21–36 → TEMPLATE §2 row "His edits in 21–36" + §4 (tense the other way; `pa ka` for inability).**
Each was checked against the approved majority and only his settled form was carried forward:
`pi bon nan Sila …` for divine *khayr al-…* (5×), `refè` for *yuʿīd* (4×), `redwi` for *yaqdiru* (3×; approved still
3–3 with `limite`), `Beni Sila ki` for *tabāraka lladhī* (2×; 25:61 kept `Beni se`), `merite konfyans nou` (5×),
`pa t kwè` for the 26 refrain (8×), `resisite` not `leve` (2×), `maltrete` not `peze` (2×), conditional result
`t'ap`/`pa t'ap` (35:45, 36:43), promised outcome `ap` (25:71, 28:60, 33:71, 35:6), inability `pa ka` (4×).
Checked and NOT made rules (approved majority goes the other way or he left it unchanged nearby): `fè priyè yo` (31× `a`
vs 5× `yo`), `Anverite, gen nan sa` (15 vs 30 `nan sa gen`), `sa ki ladan yo de` (1 vs 3 `ant`), `e` between two Names
(21:4, 22:59, 31:16 — majority `se Li ki X, ki Y`), `l'ap dire pi lontan` (1 vs 3 `li dire`), `Dife k'ap Flanbe` (1 vs 5),
`moun ki nan bezwen` in 58:4/59:7 (both = their approved parallels 5:89 / 8:41 word for word).

**Forward fixes** — drafts whose Arabic matches a verse he has since edited, or that still carry his pre-edit wording:
batch `2026-11-30-sheikh-patterns-21-36.json` (17 verses: 37:125, 39:20, 39:52, 40:37, 41:35, 42:12, 43:17, 43:85, 44:18,
44:45, 45:35, 46:8, 51:31, 52:33, 67:1, 70:8, 70:32; 11 notes that cited «bouyon anvan» wording now cite the approved
verse) and `…-juz-amma.json` (79:17 = his 20:24, 80:19 `gout espèm`, 85:13 `k'ap refè l`). `apply-draft-edits` 0 problems;
37–70 loaded with `load-creole-drafts.mjs --model claude-opus-5-5` (new non-current `ai_generated`), Juz Amma with
`load-juz-amma-revisions.mjs` (3 × v2→v3 current, `awaiting_review`; re-run 0 to do).
Earlier rules re-checked across 37–114 drafts: `diverje`, `pran pitit`, `tizon`, `pite`, `pa kapab anyen`, `lòt lavi a`,
`gen krent Allah`, `djinn`, `Lot`, `padone` — 0 left. Idols are already `sa` in every draft.

**Open for Randy (not changed):**
- **Jibril vs Gabriel.** The 60–69 refrains row says `Gabriel`; the sheikh has since approved `Jibril` 7× in glosses
  (16:102, 19:17, 19:24, 19:64, 20:96, 21:91, 26:193) and never edited either way. Drafts 66–97 were moved to `Gabriel` on
  2026-10-03/08. Pick one; it doesn't cost him time either way.
- **32:22 `( n'ap vanje )`** — his own gloss for *muntaqimūn*; the house rule from his 3:4 edit is "never `vanjans` for Allah".
- **37:151** `Fè atansyon!` for *alā innahum*: approved *alā inna* is mixed (`Ebyen wi!` 10:55/62/66, 11:5; `An reyalite`
  2:12; `San dout` 24:64; `Atansyon! Anverite` 2:214) — left as drafted.
- **In-app Glossary** (`glossary_terms`, 41 terms) was last updated 2026-07-14 and still lists `Muhammad`; TEMPLATE §2 is
  the live list.

**Approved-text cleanup queue for the 14–36 audit pass (not touched here — approved text goes through `apply-text-edits`):**
- `audit-surah.mjs` dry run 14–36: 49 mechanical (30 curly apostrophes, 4 space-before-punct, 3 double spaces, 3 bracket
  padding, 2 hyphenated deictics 21:39 `lè-a` / 27:93 `nou-an`, 3 typos 21:87/25:48/28:7, 17:15 `p'ap`, 15:53 `.»`,
  32:3 `Mohammad`), terminology 0, 183 Layer-D candidates.
- The lint misses his `pap` (12×) and `pat` (10×) — D2 is `p ap` / `pa t`.
- Words found only in his edits, to check with him or a copy-editor: 21:87 `éprouver` (French; also the reading of
  *lan naqdira ʿalayh*), 26:181 `(byen mesure)` / `(nan sa t'achète)`, 17:82 `péd`, 20:135 `bien`, 16:6 `matin`, 26:54
  `group`, 25:77 `(Profèt la)`, 23:117 `li gent kont arann`, 24:5 `enverite`, 24:14 `(akizasyo mansongèa)`, 27:33 `menw`,
  28:31 `tap`, 30:11/30:27 `ki ap` (= `k'ap`), 33:6 `(frè nou nanrelij yon)`, 33:35 `Fanm` / `fanmki`, 33:51 `se piwòch`,
  16:92 `asepte`, 22:5 `ansuit`, 20:13 `donk`.
- Still open from 2026-10-26: 10:68 / 19:35 `pran yon pitit`; 16:112 `rat grangou`.

## 2026-11-30 — Gabriel throughout; Mouhammad confirmed (Randy's decision)

Branch `fix/gabriel-mouhammad`. Randy: "Keep Gabriel throughout and make it Mouhammad."
- **Approved text:** `Jibril` → `Gabriel` in 16:102, 19:17, 19:24, 19:64, 20:96, 21:91, 26:193 — batch
  `2026-11-30-gabriel-approved.json`, `apply-text-edits.mjs --commit` (7/7, new versions through the RPC; maxSurah 35,
  the sheikh is in 36). Translator notes on approved versions on 3 approved verses still mention Jibril (internal; not printed).
- **Drafts:** 53:5, 53:13 text, and 11 draft notes (39:68 `Gabriel, Michel, Israfil`, 42:51, 53:5–13, 66:12, 69:40) —
  `2026-11-30-gabriel-drafts.json`, loaded with `load-creole-drafts.mjs`.
- **Book data:** Creole section headings (`Muhammad` ×3 → `Mouhammad`, `Jibril` ×3 → `Gabriel`) and surah intros (74, 96
  `zanj Gabriel`; `Muhammad` → `Mouhammad`) in `scripts/data/{section-titles,intro}-ht.json`; `lib/book/clear-quran-*.ts`
  regenerated (11 lines changed).
- **Mouhammad:** no other spelling left in any verse text or note (the 14–35 audit fixed 32:3). In-app Glossary row
  `Muhammad` → `Mouhammad` (+ audit_logs row).
- `audit-surah.mjs` gains `style-angel-name` (flags `Jibril`/`Mikal`). TEMPLATE §2 angels row = decided.
- Still stale in the in-app Glossary: `Jan Batis` and `Zacharie`, while the approved text uses `Yahya` (5×) and
  `Zakariya` (9×).

## 2026-11-30 — Zabur, app Glossary, our own intros file (Randy's decisions)

Branch `fix/zabur-glossary-intros`.
- **Zabur:** Randy chose `Sòm yo (Zabur)`. Approved 4:163 (`Psòm yo (Az-Zabur)`), 17:55 and 21:105 (`Zabour la (Sòm yo)`)
  aligned — `2026-11-30-zabur.json`, `apply-text-edits.mjs --commit` 3/3. 16:44 and draft 54:43 (*az-Zubur* = earlier
  scriptures) unchanged.
- **App Glossary aligned with the approved text** (41 → 63 terms, each write with an audit_logs row): `Jan Batis` →
  `Yahya`, `Zacharie` → `Zakariya`, Salat `fè priyè a (As-Salat)` (dropped `etabli lapriyè`), Zakat `zakat (charite
  obligatwa)`, `Kor'an an`, `Lanfè (Jahannam)`; added Ismayèl, Lout, Chouayb, Houd, Salih, Idris, Elize, Iblis, dyab la
  (shaytan), jinn, Kay la (Ka'aba), Tora a, Sòm yo (Zabur), lavi aprè a and eight divine Names. Hajj left as is (for the
  sheikh).
- **`docs/SURAH_INTROS_AND_HEADINGS.md`:** a blank working file (114 surahs, place and verse count) for writing our own
  introductions and headings to replace *The Clear Quran*'s, with the rules (our words, our passage breaks, house style,
  sheikh review). The book builder still prints the Clear Quran material until we switch it.
- **Kept for the sheikh** (Randy): `lestomak`/`kè` for ṣadr; `aprè/apre`, `vrè/vre`, `esplike/eksplike`, `Hajj/pelerinaj`;
  `pran/gen yon pitit` (10:68, 19:35); the new divine Names in drafts 52–112; 32:22 `vanje`; `siy`/`vèsè`.

## 2026-12-22 — Arabic in exported PDF and Word files

Branch `fix/exports-pdf-arabic`. Written 2026-11-01, committed today.
- **PDF (book and Exports page):** a line starting with a hamza-carrying alef kept losing that letter; a pause mark
  could start a line on its own; a second export from the same warm server came out garbled. `lib/book/arabic-font.ts`
  now registers the font per render and prepares Arabic strings for `react-pdf` only (stored text is untouched).
- **Exports page:** PDF uses the bundled Arabic font, one Page per surah; Word Arabic paragraphs are right-to-left and
  right-aligned; large files are streamed (`lib/server/streamed.ts`), and `next.config.mjs` traces the font.
- Also: the surah workspace browser test looked for text the page does not show; it now checks the page heading.

## 2026-12-22 — PDF exports failed on the live site

Branch `fix/pdf-standard-fonts`.
- Every PDF export (Exports page and book) answered 500: `Cannot find module …/pdfkit/js/standard-fonts/Helvetica.cjs`.
  Word, CSV and JSON were not affected by this.
- Cause: `pdfkit` requires its built-in fonts through `#standard-fonts/…`, which Next's file tracer does not follow, so
  the deployed functions did not get them. It works locally, where all of `node_modules` is present. The build before
  the 2026-12-22 Arabic release traces the same files, so that release did not cause it.
- Fix: list the folder in `outputFileTracingIncludes` for both routes (`tests/pdf-packaging.test.ts` checks it).

## 2026-12-22 — Book layout fixed; book set to approved-only

Branch `fix/book-print-layout`. From the pre-print review (same day): the book printed drafts, and the layout had faults.
- **Approved-only:** `book_config.contentSource` switched from `current` to `approved` in production through the Book
  Builder's Save (audit row `book_config_saved`, actor "Claude layout check"). No other field changed. Now prints 50
  surahs, 4,673 verses.
- **An unapproved verse inside a printed surah** keeps its Arabic and prints `[Vèsè N — poko apwouve]`: 26:221, 28:88.
- **PDF:** page number on every page but the title page; page numbers in the contents list; no heading left alone at the
  foot of a page; long verses no longer cut off (2:282 line by line); no empty foreword/introduction pages; ﷺ prints;
  Creole words no longer split by English hyphenation.
- **Wording (PDF, Word, preview; `lib/book/wording.ts`):** basmala over each surah = the approved 1:1; `Revele
  Lamèk/Medin` instead of English; English surah names removed; the Clear Quran credit in Creole; `Edisyon pasyèl: N nan
  114 sourat yo` on the title page.
- **`patches/@react-pdf+textkit+7.0.1.patch`** (applied by `postinstall`): react-pdf added a hyphen inside verse marks
  such as ﴿48﴾. `tests/book-pdf-arabic.test.ts` fails without it.
- **Checked:** full book in both layouts from saved data — every approved verse's Creole present, all 4,675 verse marks,
  the same Arabic letters in both layouts, all 50 contents numbers right.
- **Open (Randy):** translator, reviewer and publisher names; foreword and
  introduction; permission for the Clear Quran material (or our own); Creole surah names.

## 2026-12-22 — Book title: Kor'an an (Randy's decision)

Branch `fix/book-title-koran`. Title and copyright line now say `Kor'an an`, like the verses: changed in the saved
`book_config` (production, audit row `book_config_saved`) and in the defaults in `lib/book/types.ts`. Not changed: the
Clear Quran introductions and headings still say `Koran an` (69 places in Surahs 1–50, 88 in all), and so does the app's
own menu text.

## 2026-12-22 — Kor'an everywhere (Randy's decision)

Branch `fix/koran-spelling`. Every remaining `Koran` in the introductions (35), section headings (57), menus (6) and
welcome tour (1) is now `Kor'an`, with the source files `scripts/data/intro-ht.json` and `section-titles-ht.json`
changed to match. Spelling only. `tests/koran-spelling.test.ts` keeps it that way. Download file names keep `koran-`.

## 2026-12-29 — One sign-in with the book translation platform (Randy's decision)

Branch `feat/books-platform-link`. A "Book translations" link in the menu opens the new book platform, and the other way
round, without a second sign-in. How it works and who gets which rights: `docs/books-platform-sign-in.md`. No database
change and no new environment variable. Password sign-in is unchanged.

## 2026-12-31 — Approved wording (up to 56:60) carried into drafts 57–114

Branch `claude/sheikh-patterns-57-114`. The sheikh had approved up to 56:60. Drafts he has not reached now use the wording
of approved ayat with the same Arabic. 44 verses; statuses unchanged, nothing approved, surahs 1–56 not touched.
- **57–77:** batch `2026-12-31-sheikh-patterns-37-56.json`, 13 verses (57:6, 59:8, 60:1, 62:10, 65:2, 68:30, 69:19, 69:25,
  72:6, 72:14, 73:20, 75:8, 75:9). `apply-draft-edits` 0 problems; loaded with `load-creole-drafts.mjs --model
  claude-opus-5-6` (13 created, 0 failed; new non-current `ai_generated`, still `ai_drafted`).
- **Juz Amma:** batch `2026-12-31-sheikh-patterns-37-56-juz-amma.json`, 31 verses in 16 surahs. Loaded with
  `load-juz-amma-revisions.mjs` (31 written, 0 failed; new version current, still `awaiting_review`).
- **Checked:** before loading, all 281 verses of the 10 draft files in 57–75 matched the DB. After: 44/44 DB text = file,
  statuses as before, `is_current` = `translation_current` for the 31; re-runs of both loaders had 0 to do.
- **Rules → TEMPLATE §2 row "Approved wording up to 56:60".**
