# AGENTS.md — Haitian Creole Qur'an Meanings Translation Review Platform

Project guide for any coding agent (Claude Code loads it through `CLAUDE.md`). Read this before touching
translation data or the review workflow. Workspace-wide rules live in `~/projects/CLAUDE.md` and
`~/projects/apps/CLAUDE.md`; this file is the app-specific layer.
**Before running or writing anything in `scripts/`, read [`scripts/CLAUDE.md`](scripts/CLAUDE.md)** — script
catalog, dry-run and RPC rules, and the surah audit / drafting workflow.

## Purpose

A private, staff-facing **review workbench** for producing a Haitian Creole translation of the meanings of the
Qur'an. An imam/sheikh (the qualified reviewer) reads the Arabic, an AI draft is generated per ayah, and the imam
accepts, edits, or rewrites it. Approved ayat compile into a book (reader, exports, book-builder). This is
**sacred-text governance software** — data integrity and an auditable, append-only history matter more than raw
speed. Treat every translation row as precious.

## Commands

| Command | What it does |
|---|---|
| `./start.sh` | Forge Portal entry. `npm install` if `node_modules` is missing, then `npx next dev -p ${PORT:-3017}` → http://localhost:3017 |
| `npm run dev` | Plain `next dev` — serves **http://localhost:3000** unless `PORT` is set. Use `./start.sh` for 3017. |
| `npm run build` / `npm run start` | Production build / `next start` (port 3000 unless `PORT`). |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | `eslint .` (flat config over `next/core-web-vitals` + `next/typescript`) |
| `npm run test` | Node's built-in runner: `node --experimental-strip-types --test tests/*.test.ts` — needs Node ≥ 22.6 |
| `npm run test:e2e` | Playwright on `tests/e2e/`; starts `PORT=3017 npm run dev` itself unless `PLAYWRIGHT_BASE_URL` is set |
| `npm run test:e2e:install` | One-time `playwright install chromium` |
| `npm run seed:demo` | Seeds the **separate public read-only demo** Supabase project. Reads `DEMO_SUPABASE_URL` / `DEMO_SUPABASE_SERVICE_ROLE_KEY` only (never `.env.local`); pass `-- --yes`. See [`docs/demo-mode.md`](docs/demo-mode.md). |

- **Migrations** (`supabase/migrations/0001`–`0009`, schema `quran_ht`): there is **no migration command** in
  `package.json`. Apply by hand, in numeric order, against the live project — Supabase SQL editor,
  `psql "$SUPABASE_DB_URL" -f …`, `supabase db push`, or the Supabase MCP `apply_migration`
  ([`supabase/README.md`](supabase/README.md) documents the options but only tables 0001–0004). 0005 is the Qur'an
  text; `scripts/push-quran-batches.mjs` splits it into `supabase/migrations/chunks/` for the MCP and
  `scripts/seed-quran-push.mjs` pushes it over `SUPABASE_DB_URL`. Per log.md, 0008 was applied 2026-07-10 and 0009
  via the SQL editor on 2026-07-15. Record every apply in log.md.
- **Deploy:** Vercel; merges to `main` go to production — verified 2026-10-03: PR #9's merge commit `dba0aa0`
  deployed as environment *Production* via the GitHub ↔ Vercel integration (branch pushes get *Preview* deployments).

## Architecture

- **Stack:** Next.js 15 (App Router, RSC, Server Actions; `next ^15.1.4`, 15.5.18 installed) · React 18 · Supabase
  (Postgres, schema `quran_ht`) · Tailwind 3 + Radix/shadcn-style UI written inline · Vercel AI SDK (`ai` 6) +
  OpenRouter for drafts · `@react-pdf/renderer` / `docx` for exports · optional `@vercel/blob` export storage.
- `app/(app)/…` — authenticated app pages (dashboard, surahs workspace, review-queue, read, book, exports, admin,
  ai-drafts, glossary, calendar, version-history, …). `app/m/review` — mobile review. `app/api/**` and
  `app/(app)/**/route.ts` — exports. `app/login` — gate.
- `lib/actions/*` — server actions (the write side). `lib/db/*` — read side. `lib/ai/*` — draft generation
  (prompts in `lib/ai/prompts.ts`, versions tracked in [`AI_PROMPTS.md`](AI_PROMPTS.md)). `lib/book/*` — book
  compilation. `lib/reference/*` — French (Hamidullah) + English (Saheeh Intl) reference toggles.
  `lib/exports/*` — export renderers. `lib/demo/*` — read-only demo mode. `lib/mock/*` — offline mock data.
- `components/shared/ayah-workbench.tsx` — the imam's main edit surface. `save-draft-form.tsx`,
  `review-action-buttons.tsx` — the other write entry points.
- `scripts/*.mjs` — standalone Node maintenance/seed tools on the service-role client via `scripts/_supabase.mjs`.
  They bypass server-action guarantees — see [`scripts/CLAUDE.md`](scripts/CLAUDE.md).
- `supabase/migrations/` — schema, RLS, RPCs. `types/database.ts` — hand-authored DB types
  (re-gen notes: `scripts/verify-types.md`). `tests/` — node unit tests + `tests/e2e/`.

### Auth & modes

- **Shared-password gate** (`middleware.ts` + `lib/auth/gate.ts`), not per-user Supabase auth. Because the gate
  doesn't authenticate to Supabase, the data layer reads via the **service-role client** — so `SUPABASE_ENABLED`
  requires the service-role key, not just the anon key (see `lib/supabase/config.ts`).
- **Three gate passwords → three cookie roles** (`rolePasswordMatches` in `lib/auth/gate.ts`): `ADMIN_PASSWORD`→`"a"`,
  `APP_PASSWORD`→`"u"` (reviewer/translator), `VOLUNTEER_PASSWORD`→`"c"` (comment-only volunteer).
  `VOLUNTEER_PASSWORD` is only honored when distinct from the other two. `getSharedGateSession` maps `"c"`→`["commenter"]`.
- **`commenter` role = read + add discussion notes, nothing else.** Because the shared gate uses the service-role
  client (RLS is bypassed), the security boundary is the **app-layer `requireRole`/`hasRole` guard on every mutation
  action**, NOT RLS. When adding any new write action/route, gate it with `hasRole(...)` excluding `"commenter"`
  (translation writes, AI, glossary, book, calendar, exports all do). Only `createDiscussion` includes `"commenter"`
  (and reader annotations — `createAnnotation` in `lib/actions/annotations.ts`, migration 0009). The sidebar/header
  slim down for `"c"` via `getGateRole()`.
- **One sign-in with the book platform** (separate app and database): see
  [`docs/books-platform-sign-in.md`](docs/books-platform-sign-in.md). Link to it with a plain `<a>`, never `<Link>`.
- **Mock mode:** when Supabase env is absent, `lib/db/*` returns mock data and server actions no-op the DB write but
  still call `recordAudit()`, so flows are exercisable offline. Mock session has all roles (`hasRole` returns `true`
  in mock mode, so guards don't block offline).
- Roles: `admin`, `reviewer`, `translator`, `commenter` (`lib/auth/roles.ts`), mirrored by RLS `auth_has_role()`.

### Data model (the part that bites)

Tables live in schema `quran_ht`. The translation chain: `surahs → ayahs → segments → translation_versions`
(+ denorm `translation_current`).

- **`segments`** — one per ayah (the default "whole-ayah" segment is `segment_number = 1`). Holds `status`.
- **`translation_versions`** — **append-only** (trigger `trg_translation_versions_append_only` blocks UPDATE of
  text/version_number/segment_id/source_type/created_by/created_at). Every edit = a new row. `source_type` ∈
  `ai_generated | human_edit | restored | imported`. Partial unique index
  `translation_versions_one_current_per_segment` allows **at most one `is_current = true` per segment**.
- **`translation_current`** — denormalized pointer/cache: `(segment_id, current_version_id, current_text, status)`.

## Conventions

- **Branch** for anything touching the schema, the review workflow, or bulk data. Direct-to-main only for
  typos/docs/one-line fixes (per `~/projects/apps/CLAUDE.md`).
- Prefer editing translation data through the **app / RPC**, not ad-hoc SQL, so history + both tables stay right.
- AI output is only ever a draft: never current, never approved, never locked (see [`AI_PROMPTS.md`](AI_PROMPTS.md)).
- New surah drafts follow the house style in [`TEMPLATE_SURAH_DRAFT.md`](TEMPLATE_SURAH_DRAFT.md), derived from
  [`SHEIKH_STYLE_FEEDBACK_2026-06.md`](SHEIKH_STYLE_FEEDBACK_2026-06.md).
- New UI reads over the whole corpus must page through `lib/db/fetch-all.ts` (stable `.order()` required).
- Secrets live in `.env.local` (gitignored). `.env.example` is the template.
- Keep the running work log in `log.md` (see Current state).

## Decisions

- Recorded in [`DECISION_LOG.md`](DECISION_LOG.md) — e.g. Next.js 15 + Tailwind 3 instead of 16 + 4, shadcn-style
  components written inline (no CLI), AI may assist but must not approve, segment-level review.
- Shared-password gate + service-role reads instead of per-user Supabase Auth (small internal review group;
  [`SECURITY.md`](SECURITY.md) notes broad use should move to per-user roles).
- Locked translation conventions (sheikh, 2026-06-28): **D1** prophet/proper names French-only; **D2** apostrophe
  contractions (`n'ap`, `l'ap`, …) except `p ap` and `tè a` stay spaced. Full list + fixed terminology in
  [`TEMPLATE_SURAH_DRAFT.md`](TEMPLATE_SURAH_DRAFT.md).
- New drafts are written in-session (no API cost) and loaded with `scripts/load-creole-drafts.mjs`.

## Gotchas

### ⚠️ TWO sources of truth for "the current translation" — keep them in sync

This is the #1 footgun and the root of the "verses reverted" class of bugs:

| View | Reads | Via |
|---|---|---|
| Reader / book / surah list / progress | `translation_current.current_text` | `lib/db/reader.ts` |
| Per-ayah workbench + version history | `translation_versions.is_current` | `lib/db/segment.ts` (`resolveSegmentForAyah`) |

If a write updates one but not the other, the two views **disagree**: a verse the imam approved shows as
"reverted"/unapproved in the workbench while still showing (possibly stale) text in the reader.

**Rule: every "make this version current" write — app or script — MUST go through the RPC
`set_current_translation_version(p_segment_id, p_version_id, p_status, p_updated_by)`** (migration `0006`, re-created
in `0007` after the live function drifted). It atomically demotes the old `is_current`, promotes the new one, upserts
`translation_current`, and sets `segments.status`. App paths that already do this correctly: `lib/actions/import.ts`
(`saveTranslationDraft`), `lib/actions/ai.ts` (`promoteAIDraftToReview`), `lib/actions/translation.ts`.

### Other gotchas

- **Local = production data.** `.env.local` points at the real Supabase project (HANDOFF.md; `scripts/seed-lib.mjs`
  header), which other personal apps share (`quran_ht` isolates this app's tables).
- Script-level hazards — draft JSON files are not the sheikh's approved text, JavaScript `\b` is ASCII-only in
  Creole, `repair-current-flags.mjs --write` can demote the imam's edit — are in [`scripts/CLAUDE.md`](scripts/CLAUDE.md).
- `AUTH_COOKIE_SECRET` is required in production — `lib/auth/gate.ts` refuses to sign/verify cookies with the dev
  fallback when `NODE_ENV=production`. Rotating it signs everyone out.
- The Supabase SQL editor's `search_path` is `public`: schema-qualify functions in migrations
  (`quran_ht.auth_has_role`). `quran_ht` must be in the project's Exposed Schemas or PostgREST won't see it.
- PostgREST caps selects at ~1000 rows; unpaginated corpus reads silently truncate (see `lib/db/fetch-all.ts`).
- The reference PDFs (`Clear Quran.pdf`, `standard1-quran.pdf`, `fr_Noble_Coran_…pdf`) are **gitignored, not
  committed** — they exist only locally. `scripts/gen-clear-quran-*.mjs` need `Clear Quran.pdf` at the repo root.
- `BLOB_READ_WRITE_TOKEN` (optional Vercel Blob storage in `app/api/export/route.ts`) is not in `.env.example`.
- `next.config.mjs` externalizes `@react-pdf/renderer` and `docx`; bundling them breaks PDF rendering (React #31).
- Book PDF Arabic (`lib/book/render.ts`): needs `direction: "rtl"` or each line's words come out reversed, and the bundled
  Scheherazade New — Amiri misplaces the pause marks. **Check rendered pages by eye after any react-pdf or font change.**
  A book export must stay streamed (Vercel caps plain responses at 4.5 MB). Load react-pdf with `import()`, not
  `nodeRequire`, or it drops out of the deployed function's file trace; check `.next/server/**/route.js.nft.json`.
- Book PDF pages use react-pdf's opt-in page breaker (`experimentalPagination` / `layout` in `lib/book/render.ts`); the
  default one strands headings and leaves gaps. Page numbers and the contents list are drawn in the `layout` template:
  `render` nodes and `fixed` footers misbehave there. `patches/` holds a needed react-pdf fix — recheck it on upgrade.
- Env names: see `.env.example` (Supabase URL/anon/service-role, `APP_PASSWORD`, `ADMIN_PASSWORD`,
  `VOLUNTEER_PASSWORD`, `AUTH_COOKIE_SECRET`, `OPENROUTER_API_KEY`, `AI_*`, `NEXT_PUBLIC_DEMO_MODE`, feature flags).

## Current state

- **Read [`log.md`](log.md) for current work.** Its header says reverse-chronological, but **the newest entries are
  at the bottom** (latest: 2026-10-03, Surahs 70–77 drafted + pre-reviewed).
- [`HANDOFF.md`](HANDOFF.md) is a **historical** 2026-05-20 handoff (stale; banner at its top lists what changed).
- Other references: [`IMAM_GUIDE.md`](IMAM_GUIDE.md), [`SECURITY.md`](SECURITY.md), `01_`–`03_*_REQUIREMENTS.md`,
  [`docs/BUILD_SPEC.md`](docs/BUILD_SPEC.md) (original build spec), `CHANGELOG.md`, `BUILD_NOTES.md`,
  `DATA_SOURCE_NOTES.md`, `scripts/data/{TRANSLATION,REVIEW}_GUIDE.md`.
- **As of 2026-10-03:** drafts 39–51 (PR #8) and 52–77 (PR #9) merged to `main`
  and deployed; all drafted + pre-reviewed, loaded as `ai_drafted`. 1–13 approved; 78–114 are the older Juz Amma drafts (`awaiting_review`).
