# Handoff — Haitian Creole Qur'an Translation Platform

> **Historical handoff dated 2026-05-20 — stale in places (Next version, AI drafts, paths, GitHub account). Current state: [`log.md`](./log.md).**
> Stale points (checked 2026-09-30):
> - **Next version:** says Next.js 16 / React 19; `package.json` is `next ^15.1.4` (15.5.18 installed) with `react ^18.3.1`.
> - **AI drafts:** listed as "not yet wired"; drafting is live (`lib/ai/*`, `lib/actions/ai.ts`, `/ai-drafts`). Exports now generate PDF/DOCX (`app/api/export/route.ts`), not just a `pending` row.
> - **Paths:** `cd` lines use `~/projects/apps/quran-creole-translation-platform`; the repo is now `~/projects/apps/Islamic Apps/quran-creole-translation-platform`.
> - **GitHub account:** says `abdarrazzaq981/…`; `origin` is now `github.com/randy-schutt1/quran-creole-translation-platform`.
> - **Auth:** one shared password is now three (`ADMIN_PASSWORD` / `APP_PASSWORD` / `VOLUNTEER_PASSWORD` → roles), and `AUTH_COOKIE_SECRET` is required in production.
> - **Content:** "only Al-Fatihah has translations" — many surahs are now approved or drafted (see `log.md`).
> - The login password that used to be written below was removed; it is still in git history and should be rotated.

**Date:** 2026-05-20
**Status:** Live on Vercel. Imam can log in and import translations today.

## Live URLs

- **App (for the imam):** https://quran-creole-translation-platform.vercel.app
- **GitHub:** https://github.com/abdarrazzaq981/quran-creole-translation-platform
- **Supabase project:** https://supabase.com/dashboard/project/brriajiqqbzyqjkxtotq
  - Schema: `quran_ht` (isolated from other personal apps in the same project)

## Login credential

- **Password:** not stored here — it is the `APP_PASSWORD` value in the Vercel env / `.env.local` (removed from this doc 2026-09-30).
- Set in Vercel env var `APP_PASSWORD`. Change it before sharing widely:
  ```bash
  vercel env rm APP_PASSWORD production --yes
  echo 'new-strong-password' | vercel env add APP_PASSWORD production
  vercel --prod --yes   # redeploy
  ```

## ⚠ ONE THING YOU MUST DO BEFORE GIVING TO IMAM

The Imam Import page won't write to the database until you add the **Supabase service-role key** to Vercel. The Supabase MCP can't expose this key — it's secret by design.

1. Open https://supabase.com/dashboard/project/brriajiqqbzyqjkxtotq/settings/api
2. Click **Reveal** next to "service_role secret" and copy the JWT.
3. In your terminal:
   ```bash
   cd /Users/randyschutt/projects/apps/quran-creole-translation-platform
   echo 'eyJ...PASTE_THE_SERVICE_ROLE_JWT...' | vercel env add SUPABASE_SERVICE_ROLE_KEY production
   echo 'eyJ...PASTE_THE_SERVICE_ROLE_JWT...' | vercel env add SUPABASE_SERVICE_ROLE_KEY preview
   echo 'eyJ...PASTE_THE_SERVICE_ROLE_JWT...' | vercel env add SUPABASE_SERVICE_ROLE_KEY development
   vercel --prod --yes
   ```
4. Also paste it into `.env.local` (the file is gitignored):
   ```
   SUPABASE_SERVICE_ROLE_KEY=eyJ...
   ```

Without it, the imam will see "SUPABASE_SERVICE_ROLE_KEY is not set" when he tries to import.

## What's working

- **Login page** with shared-password gate (`/login`).
- **Imam Import page** (`/import`) — pick surah + ayah, paste Haitian Creole translation, save. Each save creates a new `translation_versions` row; nothing is overwritten (the DB physically blocks edits to old text). Recent imports panel shows the last 15.
- **All 114 surahs + 6,236 ayahs** of Arabic source text (Uthmani edition) loaded into `quran_ht.ayahs`.
- **Surah Library** (`/surahs`) lists all 114 with real metadata.
- **Surah Review Workspace** (`/surahs/[n]`) shows the right surah's ayahs (not always Al-Fatihah).
- **Approved Reader** (`/approved/[n]`) same — shows the navigated surah.
- **Sign out** button in the top header (right side).
- **Approve / Needs Revision / Reject** buttons on the Surah Review Workspace work end-to-end (write to `approvals` + `audit_logs`).
- **Vercel auto-deploys** on every push to `main`.

## What's not yet wired (Phase 4)

- **AI Drafts "Generate"** button — needs an AI provider (OpenRouter / Vercel AI Gateway). The action exists but no model call yet.
- **Export Download** buttons — need PDF / DOCX / XLSX generators. Action exists; writes a `pending` row only.
- **Mobile Reviewer** approve/reject — read-only right now.
- **Save Draft** on Surah Review Workspace — placeholder.
- **Bookmark, Text Size, Export** buttons on Approved Reader — placeholders.
- **Real Haitian Creole translations** — only Al-Fatihah has the hand-typed mock translations the design demo used. Everything else shows blank for the Creole side until the imam imports it via `/import`.

## How the imam uses it

1. Open https://quran-creole-translation-platform.vercel.app
2. Enter the shared password (the `APP_PASSWORD` value — see Vercel env / `.env.local`).
3. Click **Imam Import** in the sidebar (second item).
4. Pick a surah (1–114) and ayah number. The Arabic source appears.
5. Paste the Haitian Creole translation in the big text box.
6. Optionally add translator notes (tafsir reference, word-choice rationale, etc.).
7. Leave "Make this the current translation" checked.
8. Click **Save Import**.
9. Recent imports show on the right panel; full version history at `/version-history`.

## Architecture notes

- **Database:** PostgreSQL via Supabase. Schema `quran_ht` (21 tables). RLS enabled on all tables. `auth_has_role()` SQL helper + `requireRole()` TS helper.
- **App layer:** Next.js 16 App Router, React 19, TypeScript. Tailwind + custom design tokens (Enterprise Blue Command Center palette per spec).
- **Auth:** Shared password (one universal password gate). Signed HTTP-only cookie. No per-user accounts (yet). All DB writes go through service-role on the server.
- **Data access:** `lib/db/*` modules return UI shapes. Each function queries Supabase if `SUPABASE_ENABLED`, else falls back to mock data.
- **Server actions:** `lib/actions/{auth,review,translation,ai,exports,import}.ts`.
- **Audit:** Every state-changing action writes a row to `quran_ht.audit_logs`.

## Local dev

```bash
cd /Users/randyschutt/projects/apps/quran-creole-translation-platform
./start.sh                # http://localhost:3017
```

Reads `.env.local`. Same data as production.

## CI

GitHub repo is connected to Vercel. Every push to `main` triggers a production deploy automatically. Branch pushes get preview URLs.

## Future work — see also CHANGELOG.md, BUILD_NOTES.md for the full chronology.
