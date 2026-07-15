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
