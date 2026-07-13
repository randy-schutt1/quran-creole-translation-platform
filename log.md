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

## 2026-07-12 — Read-only VIEWER role for volunteer commenters (feat/viewer-role)

**Goal:** onboard ~5 volunteers who can READ the translation and ADD comments, but change nothing.

**What already existed (reused, not rebuilt):** the `viewer` role was seeded (`0003_seed.sql`) and
fully covered by RLS (`0002_rls.sql`); per-user Supabase magic-link auth existed behind
`SUPABASE_AUTH_ENABLED=1` (`lib/actions/supabase-auth.ts`, `/auth/callback`, `MagicLinkForm`);
`getSession()` already resolved a signed-in user's roles from `user_roles`.

**The real gap:** the app data layer uses the **service-role client**, which bypasses RLS — so those
viewer RLS policies were never live enforcement. Live enforcement is app-level `requireRole`, and most
mutating server actions had **no role check** (safe only because every gate user was trusted). Adding
lower-trust volunteers required closing that gap.

**Changes:**
1. **Write guards (security core).** Added `WRITE_ROLES`, `hasWriteAccess()`, `requireWriteAccess()`,
   and `denyIfNoWriteAccess()` to `lib/auth/roles.ts`. Guarded every previously-ungated mutating action
   to exclude viewers: `glossary.ts`, `book.ts`, `calendar.ts`, `ai.ts`, `import.ts`
   (`writeTranslationVersion` + `bulkImportTranslations`), `settings.setReferenceEnabled`. (`admin.ts`,
   `delete.ts`, `settings.updateSetting` already self-checked `isCurrentUserAdmin()`; `review.ts`,
   `translation.ts`, `exports.ts` already `requireRole`-gated.) Denied attempts are audit-logged.
2. **Comments.** `createDiscussion` now allows any authenticated role incl. `viewer` (the deliberate
   exception — discussion notes ARE the comment surface) and stamps `created_by` = Supabase user id +
   author label in audit for attribution.
3. **Cookie tier + escalation fix.** Extended `AuthRole` to `"u" | "a" | "v"`. New `lib/auth/tier.ts`
   maps a user's real roles → least-privilege cookie tier; `/auth/callback` now signs `"v"` for viewers
   so an **expired** viewer session can't fall back to reviewer via the surviving 30-day gate cookie.
   `getSession()` shared-gate fallback maps `"v"` → `["viewer"]`.
4. **Provisioning.** `scripts/manage-viewers.mjs` (service-role, **dry-run by default**, `--commit`):
   `--add --email --name [--invite]` creates the auth user + `profiles` + `user_roles(viewer)`;
   `--list`; `--remove` (deactivate + drop role, no hard auth delete). Documented `SUPABASE_AUTH_ENABLED`
   + Supabase email setup in `.env.example`.
5. **Read-only UX.** `AyahWorkbench` gains `canWrite` (hides AI/Accept/Edit/Retry, shows a read-only
   banner); surah page + mobile `/m/review` compute `canWrite = hasWriteAccess()` and hide save/approve
   surfaces for viewers; login page adds a "Volunteer sign-in" section (shown when auth is enabled).

**Checks:** `npm run typecheck` clean for changed files (the 2 `tsc` errors are the pre-existing
`.ts`-extension imports in `tests/`); `npm run lint` 0 errors; `npm run test` 5/5 pass; dev server boots
with no errors, login renders. Full viewer round-trip needs `SUPABASE_AUTH_ENABLED=1` + a provisioned
account (not exercisable in local mock mode, where the mock session holds all roles).

**To go live:** set `SUPABASE_AUTH_ENABLED=1`, enable Email provider + allow-list `/auth/callback` in
Supabase, then `node scripts/manage-viewers.mjs --add --email <e> --name "<Name>" --commit` per volunteer.

**Follow-ups:** optionally hide write-only nav items (Import/Book/Glossary-add) for viewers — currently
still visible but their actions are blocked; consider an inline per-ayah comment thread later if the
Discussion Notes surface feels too heavy for volunteers.
