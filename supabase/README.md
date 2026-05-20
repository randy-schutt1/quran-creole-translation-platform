# Supabase — Database Layer

Source of truth for the Postgres schema, RLS policies, seed data, and indexes for the Haitian Creole Qur'an Meanings Translation Review Platform.

> **All this project's tables live in the `quran_ht` schema** (NOT `public`). This lets the project share a single Supabase instance with other personal apps without colliding in `public.*`. After running the migrations, you must add `quran_ht` to the project's **Exposed Schemas** in Supabase Dashboard → Settings → API or PostgREST will not surface the tables.

## Migration order

Apply in numeric order:

| File | Purpose |
|---|---|
| `migrations/0001_init.sql` | All 21 tables (spec §9.1–9.21), CHECK constraints, append-only trigger for `translation_versions`, `updated_at` triggers. |
| `migrations/0002_rls.sql` | `auth_has_role()` helper, enables RLS on all sensitive tables, role-based policies aligned with spec §7.2 / §11. |
| `migrations/0003_seed.sql` | Seeds the four roles (`admin`, `reviewer`, `translator`, `viewer`) and default platform settings (spec §9.20). |
| `migrations/0004_indexes.sql` | Foreign-key and filter/sort indexes; enables `pg_trgm` for Arabic search. |

No production Qur'an data is seeded — that belongs to a separate, validated import workflow (see `DATA_SOURCE_NOTES.md`).

## Applying migrations

### Option A — Supabase CLI (recommended)

```bash
# One-time: install the CLI
brew install supabase/tap/supabase

# Link the local repo to a remote project (or run `supabase init` then `supabase start` for a local stack)
supabase link --project-ref <project-ref>

# Push all migrations in order
supabase db push
```

### Option B — `psql` against `DATABASE_URL`

```bash
psql "$SUPABASE_DB_URL" -f supabase/migrations/0001_init.sql
psql "$SUPABASE_DB_URL" -f supabase/migrations/0002_rls.sql
psql "$SUPABASE_DB_URL" -f supabase/migrations/0003_seed.sql
psql "$SUPABASE_DB_URL" -f supabase/migrations/0004_indexes.sql
```

### Option C — Supabase SQL editor

Paste each file into the SQL editor in the Supabase dashboard, in numeric order.

## Regenerating TypeScript types

`types/database.ts` is currently hand-authored. Once a project is connected, replace it with the generated version:

```bash
npx supabase gen types typescript --project-id <project-ref> > types/database.ts
```

The hand-authored file uses the same `Database["public"]["Tables"][T]["Row"]` shape as the generator, so application code does not need to change.

## Schema invariants (do not violate)

These are enforced at the database level — not just app-layer convention:

1. **Arabic source text is locked.** `ayahs.is_source_locked` defaults `true`, and the `ayahs: admin write` RLS policy only allows admins to write. The app must never expose an "Edit Arabic" affordance to non-admins.
2. **`translation_versions` is append-only.** The `trg_translation_versions_append_only` trigger raises an exception on any attempt to mutate the text, version number, segment, source type, or author of an existing row. RLS additionally has no `update` or `delete` policy, so even service role goes through the trigger.
3. **At most one current version per segment.** Enforced by `translation_versions_one_current_per_segment` partial unique index.
4. **Only admins can record `final_lock` approvals.** Enforced by the `approvals: final_lock admin only` policy.
5. **Audit logs are write-only via service role.** No `INSERT`/`UPDATE`/`DELETE` policies are defined on `audit_logs`, so anon/auth users cannot write; the app must use the service-role client from server-only routes.
6. **Viewers see only approved/locked/published content.** Enforced via the `surahs`, `ayahs`, `segments`, `glossary_terms`, and `translation_versions` policies.

## Roles model

The four seeded roles map to the permission matrix in `03_TECHNICAL_REQUIREMENTS.md` §7.2:

- `admin` — manages users, settings, locks, unlocks, audit logs, exports.
- `reviewer` — approves translations, manages discussions, can record initial/scholarly/editorial review.
- `translator` — drafts and edits translations; cannot approve.
- `viewer` — read-only access to approved/published content.

A user can hold multiple roles. The `auth_has_role()` helper accepts an array and returns true if ANY of the roles match.

## Environment variables

Server-side (set in `.env.local` and in Vercel):

```bash
SUPABASE_DB_URL=...                         # postgres connection string for migrations
SUPABASE_SERVICE_ROLE_KEY=...               # server-only — bypasses RLS for AI routes, audit writes
NEXT_PUBLIC_SUPABASE_URL=...                # public — client + server
NEXT_PUBLIC_SUPABASE_ANON_KEY=...           # public — client + server
```

The service-role key must never be exposed to the browser. The lint rule for that lives in `lib/supabase/*.ts` (to be added in the next Phase 2 slice).

## Next slices

1. **Auth wiring** — Supabase client/server helpers, session middleware, role-aware route guards.
2. **Data import** — validated Arabic source import (per `DATA_SOURCE_NOTES.md`).
3. **Per-page wiring** — replace each page's `lib/mock/*` import with real queries, one page at a time.
