# CLAUDE.md — Haitian Creole Qur'an Meanings Translation Review Platform

Project-level guide for working in this repo. Read this before touching translation data or the
review workflow. Workspace-wide rules live in `~/projects/CLAUDE.md` and `~/projects/apps/CLAUDE.md`;
this file is the app-specific layer.

## What this is

A private, staff-facing **review workbench** for producing a Haitian Creole translation of the
meanings of the Qur'an. An imam/sheikh (the qualified reviewer) reads the Arabic, an AI draft is
generated per ayah, and the imam accepts, edits, or rewrites it. Approved ayat compile into a book
(reader, exports, book-builder). This is **sacred-text governance software** — data integrity and an
auditable, append-only history matter more than raw speed. Treat every translation row as precious.

- **Stack:** Next.js 15 (App Router, RSC, Server Actions) · Supabase (Postgres, schema `quran_ht`) ·
  Tailwind + Radix/shadcn UI · Vercel AI SDK + OpenRouter for drafts · `@react-pdf` / `docx` for exports.
- **Run locally:** `./start.sh` (port **3017**) or `npm run dev`. Forge Portal launches via `start.sh`.
- **Checks:** `npm run typecheck`, `npm run lint`, `npm run test` (node test runner), `npm run test:e2e` (Playwright).

## Auth & modes

- **Shared-password gate** (`middleware.ts` + `lib/auth/gate.ts`), not per-user Supabase auth. Because the
  gate doesn't authenticate to Supabase, the data layer reads via the **service-role client** — so
  `SUPABASE_ENABLED` requires the service-role key, not just the anon key (see `lib/supabase/config.ts`).
- **Three gate passwords → three cookie roles** (`rolePasswordMatches` in `lib/auth/gate.ts`):
  `ADMIN_PASSWORD`→`"a"`, `APP_PASSWORD`→`"u"` (reviewer/translator), `VOLUNTEER_PASSWORD`→`"c"`
  (comment-only volunteer). `VOLUNTEER_PASSWORD` is only honored when distinct from the other two.
  `getSharedGateSession` maps `"c"`→`["commenter"]`.
- **`commenter` role = read + add discussion notes, nothing else.** Because the shared gate uses the
  service-role client (RLS is bypassed), the security boundary is the **app-layer `requireRole`/`hasRole`
  guard on every mutation action**, NOT RLS. When adding any new write action/route, gate it with
  `hasRole(...)` excluding `"commenter"` (translation writes, AI, glossary, book, calendar, exports all do).
  Only `createDiscussion` includes `"commenter"`. The sidebar/header slim down for `"c"` via `getGateRole()`.
- **Mock mode:** when Supabase env is absent, `lib/db/*` returns mock data and server actions no-op the DB
  write but still call `recordAudit()`, so flows are exercisable offline. Mock session has all roles
  (`hasRole` returns `true` in mock mode, so guards don't block offline).
- Roles: `admin`, `reviewer`, `translator`, `commenter` (`lib/auth/roles.ts`), mirrored by RLS `auth_has_role()`.

## Data model (the part that bites)

Tables live in schema `quran_ht` (migrations in `supabase/migrations/`). The translation chain:

`surahs → ayahs → segments → translation_versions` (+ denorm `translation_current`).

- **`segments`** — one per ayah (the default "whole-ayah" segment is `segment_number = 1`). Holds `status`.
- **`translation_versions`** — **append-only** (enforced by trigger `trg_translation_versions_append_only`,
  which blocks UPDATE of text/version_number/segment_id/source_type/created_by/created_at). Every edit =
  a new row. `source_type` ∈ `ai_generated | human_edit | restored | imported`. A partial unique index
  (`translation_versions_one_current_per_segment`) allows **at most one `is_current = true` per segment**.
- **`translation_current`** — denormalized pointer/cache: `(segment_id, current_version_id, current_text, status)`.

### ⚠️ TWO sources of truth for "the current translation" — keep them in sync

This is the #1 footgun and the root of the "verses reverted" class of bugs:

| View | Reads | Via |
|---|---|---|
| Reader / book / surah list / progress | `translation_current.current_text` | `lib/db/reader.ts` |
| Per-ayah workbench + version history | `translation_versions.is_current` | `lib/db/segment.ts` (`resolveSegmentForAyah`) |

If a write updates one but not the other, the two views **disagree**: a verse the imam approved shows as
"reverted"/unapproved in the workbench while still showing (possibly stale) text in the reader.

**Rule: every "make this version current" write MUST go through the RPC
`set_current_translation_version(p_segment_id, p_version_id, p_status, p_updated_by)`**
(migration `0006`). It atomically demotes the old `is_current`, promotes the new one, upserts
`translation_current`, and sets `segments.status`. App paths that already do this correctly:
`lib/actions/import.ts` (`saveTranslationDraft`), `lib/actions/ai.ts` (`promoteAIDraftToReview`),
`lib/actions/translation.ts`. **Never hand-write `is_current` in a one-off script without also updating
`translation_current`** — that is exactly what desynced the corpus before (see log.md).

## Where things live

- `app/(app)/…` — authenticated app pages (dashboard, surahs workspace, review-queue, read, book, exports,
  admin). `app/m/review` — mobile review. `app/api/**` and `app/(app)/**/route.ts` — exports.
- `lib/actions/*` — server actions (the write side). `lib/db/*` — read side. `lib/ai/*` — draft generation.
  `lib/book/*` — book compilation. `lib/reference/*` — French (Hamidullah) + English (Saheeh Intl) reference toggles.
- `components/shared/ayah-workbench.tsx` — the imam's main edit surface. `save-draft-form.tsx`,
  `review-action-buttons.tsx` — the other write entry points.
- `scripts/*.mjs` — standalone Node maintenance/seed tools. They use the service-role client via
  `scripts/_supabase.mjs` (NOT the `server-only` app modules). **Scripts bypass server-action guarantees —
  audit and dual-table sync are on you.** Always dry-run first; most take `--commit`/`--write`.

## Working conventions

- **Branch** for anything touching the schema, the review workflow, or bulk data. Direct-to-main only for
  typos/docs/one-line fixes (per `~/projects/apps/CLAUDE.md`).
- Prefer editing translation data through the **app / RPC**, not ad-hoc SQL, so history + both tables stay right.
- Any new bulk/maintenance script: **dry-run by default**, print a full before→after diff, write new
  versions (never mutate text in place — the trigger blocks it anyway), and record `audit_logs`.
- Reference PDFs (`Clear Quran.pdf`, French/standard Qur'an PDFs) are large and committed; don't add more.
- Secrets live in `.env.local` (gitignored). `.env.example` is the template.
- Keep a running work log in `log.md`.

## Auditing a surah (run this before a surah is considered "done")

- `node scripts/audit-surah.mjs --surah N` — four-layer audit: structural integrity, mechanical
  conventions (D1/D2/typography), terminology vs the locked lexicon, completeness (quote spans,
  brackets, unnoted aqida verses, length-vs-Saheeh candidates). **Dry-run by default.**
  `--commit` applies ONLY the unambiguous mechanical class, as new append-only versions promoted
  through the RPC. `--status any` also lints `ai_drafted` segments. `--json <file>` for structured output.
- `node scripts/post-audit-annotations.mjs --surah N --file scripts/data/audit-findings/surah-N.json --commit`
  — publishes non-mechanical findings as open annotations on `/read/surah/N` so the sheikh rules on
  them in context. The JSON is `{ author, findings: [{ ayah, kind, text }] }` with `kind` ∈
  `kontni | non | ponktiyasyon` and Creole `text`. No flags = the original Surah 3 set. `--remove`
  withdraws that surah's audit annotations only.
- ⚠️ **The mechanical layer cannot catch a wrong verse.** Surah 3:17 was well-formed, correctly
  spelled, conventionally perfect — and was a duplicate of 3:16 with the real content missing.
  Only reading each ayah against the stored EN/FR references finds that class of defect. Do the
  meaning pass; don't let a green lint stand in for it.
- ⚠️ **Every approved surah needs the verse-by-verse meaning pass, not just the lint.** Until
  2026-09-25 it had only been done for 8–10; the corpus pass that day found ~200 meaning defects in 1–7
  and 11 (two more duplicated verses, 2:175 and 3:17; reversed referents; dropped clauses). Run it on
  every surah the sheikh finishes.
- Accepted notes and corpus-wide consistency changes are applied with
  `node scripts/apply-text-edits.mjs --file scripts/data/consistency/<batch>.json` (dry-run default,
  `--commit`, `--only 2:49,3:17`). Edits are exact find→replace data, reviewed before commit; each verse
  becomes one new append-only version through the RPC. Set `maxSurah` below the surah the sheikh is in.
- **Drafts ahead of the sheikh** (not yet reviewed) are fixed in their source files, not in the DB:
  `node scripts/apply-draft-edits.mjs --file scripts/data/consistency/<batch>.json [--write]` edits the
  `creole` strings in `scripts/data/translations/surah-0NN*.json` in place (same edit shape, plus
  `minSurah`), refusing any verse that is not `ai_drafted`, has a non-AI version, or whose file text
  differs from the DB. Then `node scripts/load-creole-drafts.mjs <file> --reason <batch> --model <id>`
  appends the revised drafts as new `ai_generated` versions (run loads in the background — many files
  exceed the 2-minute shell limit). Load after each batch; a second batch on an unloaded file is refused.
- ⚠️ **`scripts/data/translations/surah-0NN*.json` for approved surahs (1–12…) are the ORIGINAL AI drafts,
  not the sheikh's text.** His approved wording lives only in the DB (`translation_current` / `is_current`).
  Never quote or copy from those files as "approved" — give drafting/review agents an export of the approved
  text from the DB instead. 2026-09-28: three Surah 39 draft notes cited superseded AI wording as approved
  (3:4 «Mèt vanjans», which he had replaced with «se Li ki gen pouvwa pou pini»; 10:32; 3:136).
- Before the sheikh reaches a drafted surah, give it the same meaning pass (read against AR/EN/FR +
  the approved parallels) — AI-draft errors he approves unchanged are the hardest to catch later.
  2026-09-26 pre-review of 13–28: ~180 fixes, 3 of them outright reversals (16:20, 25:3, 27:60).
- ⚠️ **JavaScript `\b` is ASCII-only.** In Creole text an accented letter creates a false word
  boundary (`/\b[nlkmtyws] ap\b/` matches inside `lòt ap`). Any new text rule must use the
  Unicode lookarounds (`LB`/`RB`/`uword`) in `audit-surah.mjs`, never bare `\b`.

## Sanity / integrity checks

- `node scripts/repair-current-flags.mjs` — dry-run report of `is_current` vs `translation_current` drift.
  ⚠️ Its `--write` mode trusts `translation_current` as truth and re-flags `is_current` to match; that is
  **wrong when the imam's `human_edit` is the real current but the denorm still points at an old AI draft**
  (it would demote the imam's edit). Use the reconciliation approach in log.md instead for that pattern.
