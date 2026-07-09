# log.md — running work log

Reverse-chronological. One entry per meaningful session. Keep it short; link commits.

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
