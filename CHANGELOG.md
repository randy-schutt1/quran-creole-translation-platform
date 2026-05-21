# CHANGELOG

**Project:** Haitian Creole Qur’an Meanings Translation Review Platform  
**Purpose:** Track all meaningful changes to the project files, requirements, designs, architecture, and implementation over time.  
**Format:** Keep newest entries at the top.  
**Change Types:** Added, Changed, Fixed, Removed, Deferred, Notes.

---

## 2026-05-21 (production-readiness sweep) — Gaps 1–18 closed

The 18-item production-readiness audit list from the prior turn is now
addressed in full.

### Data correctness (gaps 1–4, 6)
- **Surah Workspace** resolves real `segment_id` + `current_version_id`
  for the selected ayah and passes them to Approve / Reject / Save Draft.
  No more `mock-segment-${surah.id}-2` fake IDs.
- **Right sidebar** (current version, last update, lock state, version
  history) reads live data via the new `lib/db/segment.ts` helpers.
- **AI Drafts** page takes `?surah=&ayah=` and the Open button deep-links
  per row. New `AIInspector` client component supports Edit Draft (saves
  a `human_edit` version) and Regenerate this Ayah (re-hits the gateway).
- **Version History** queries real translation_versions for any (surah,
  ayah) chosen via a small form. Word-level diff is computed between the
  two newest versions.
- **getSurahAyahs / getAlFatihah** no longer merge fabricated Creole mock
  text into Surah 1. Sacred-text governance fix.

### UX polish (gaps 5, 8, 9, 10, 11, 12)
- **Approved Reader sidebar** shows real Juz range, revelation place,
  ayah count, status, and approval date (new `getSurahDetail`).
- **Calendar** supports `?y=&m=` prev/next month navigation and a Today
  reset. Calendar grid no longer hardcoded to May 2026.
- **Mobile reviewer** (`/m/review`) now loads real DB data and wires
  Approve/Reject to the actual segment/version uuids.
- **AI Drafts inspector** Edit Draft + Regenerate are wired (above).
- **Admin destructive maintenance** is no longer visible on the main Admin
  page. Cache clearing and reviewer-data reset now live under the protected
  `/admin/system/maintenance` route. Reset requires backup acknowledgment and
  exact typed confirmation. Full project delete is no longer exposed in the UI.
- **Admin Platform Configuration** cards are real anchor links with live
  row counts; two new sub-pages `/admin/audit` (searchable audit log)
  and `/admin/users` (profiles + roles).

### Identity + governance (gap 7)
- Login form requires a display name. New `lib/auth/actor.ts` stores it
  in a cookie. `recordAudit()` injects `actor_label` into metadata so
  every write is attributable. Activity feed shows the real "by" name.

### Infrastructure (gaps 13, 14, 15, 16, 17, 18)
- **Playwright smoke tests** under `tests/e2e/` cover login, surah
  workspace load, approved reader, glossary, calendar month, audit log
  page, mobile reviewer, and the export endpoint. `npm run test:e2e`.
- **Optional Supabase Auth (magic-link)** — `SUPABASE_AUTH_ENABLED=1`
  lights up a second sign-in path on `/login` alongside the shared
  password. `/auth/callback` exchanges the OTP, bridges to the existing
  cookie, and writes the actor label from `user_metadata.display_name`
  or email. Shared-password gate remains the default so the live deploy
  is unaffected.
- **Types** — schema introspected via the Supabase MCP confirmed the
  hand-authored `types/database.ts` matches every quran_ht column and
  nullability. Documented the CLI re-gen flow in `scripts/verify-types.md`
  for when a `SUPABASE_ACCESS_TOKEN` is available.
- **Exports → Vercel Blob** — when `BLOB_READ_WRITE_TOKEN` is set, every
  generated file is also persisted to Blob; the `exports` row stores the
  public URL and the Recent Exports list links to it for re-download.
- **Rate limiting** — new `lib/rate-limit.ts` (per-process sliding
  window). `/api/export` limited to 20/IP/10min; `requestAIDraft` limited
  to 15/actor/10min.
- **review_report export** now queries real `audit_logs` actions
  (`approved_segment`, `saved_draft`, `generated_ai_draft`, …) instead of
  `segments.updated_at`, and attributes each row to its `actor_label`.

### Dependencies added
- `@vercel/blob` (dynamic import inside the export route)
- `@playwright/test` (dev only)

### Notes
- The live shared-password gate is unchanged; Supabase Auth is opt-in.
- `npm run build` passes with 22 routes (added `/api/export`,
  `/admin/audit`, `/admin/users`, `/auth/callback`).

---

## 2026-05-21 — Wire-up sweep: every decorative button now does real work

The remaining mock surfaces from the imam-handoff list are now wired end-to-end.

### Added
- **Save Draft (Surah Review Workspace)** — creates a `translation_versions`
  row with `source_type=human_edit`. Inline status. Append-only preserved.
  Backed by a new `saveTranslationDraft()` server action that shares a single
  writer (`writeTranslationVersion`) with `importTranslation()`.
- **Glossary CRUD** — Add Term and per-row Edit both open a modal and write
  to `quran_ht.glossary_terms`. New `lib/actions/glossary.ts`,
  `components/shared/glossary-editor.tsx`. `getGlossary` now surfaces the
  real DB uuid + raw category/status keys so Edit round-trips correctly.
- **Discussion Notes** — New Discussion modal writes to
  `quran_ht.discussion_notes` (title, summary, decision, type, status).
  `getDiscussions` / `getDiscussionTotals` now map real DB rows to the UI
  shape instead of always returning mock.
- **Calendar + Milestones** — Add Event (header + Schedule Review Block +
  Add Deadline shortcuts) writes to `calendar_events`. New Milestone (Quick
  Actions) writes to `milestones`. `getMilestones` and `getCalendarTotals`
  now query real tables.
- **Exports — real file generation**. New `GET /api/export?type=…&format=…`
  Route Handler renders downloadable files for `approved_content`,
  `glossary`, `surah_summary`, `review_report`, and `all_project_data` in
  PDF (`@react-pdf/renderer`), DOCX (`docx`), CSV, JSON, and Markdown.
  Records an `exports` row + audit entry per generation. Export Builder
  wizard and Quick Export Presets now anchor to these URLs. Glossary
  "Export Glossary (CSV)" button is wired to the same endpoint.
- **Bookmark (Approved Reader)** — localStorage-backed bookmark toggle.
- **AI draft → Send to Review Queue** — `promoteAIDraftToReview()` server
  action takes the latest `ai_generated` version for an ayah, marks it
  `is_current`, syncs `translation_current`, sets the segment to
  `in_review`, and flips related `ai_suggestions` rows from `drafted`
  to `under_review`. Wired to both Send buttons on the AI Drafts page.
- **Version History — word-level diff**. New `WordDiff` component does a
  patience-style LCS over tokens and renders inline additions/removals
  with color + strike-through. `diffCounts()` drives the badges, replacing
  the static mock counts.
- **Admin — Editable Project Settings**. Reads / writes a hand-picked
  allowlist of keys (`platform_name`, `default_language`, `timezone`,
  `ai_model`, `public_reader_enabled`) from `quran_ht.settings` with
  audit logging.

### Changed
- `lib/actions/import.ts` refactored: `importTranslation` and the new
  `saveTranslationDraft` both delegate to a shared
  `writeTranslationVersion(...)` to avoid drift between the two flows.
- Dead "Save Draft" button removed from `ReviewActionButtons` (the wired
  one now lives in `SaveDraftForm`).
- `GlossaryTerm.id` is now a string (DB uuid) instead of a sequential
  number. Mock data adjusted accordingly.
- `/admin` is now `dynamic = "force-dynamic"` because it reads
  service-role data at request time.

### Deferred
- Supabase `gen types` against the `quran_ht` schema. The Supabase MCP's
  generator only emits the `public` schema, and the local environment
  doesn't have the `supabase` CLI installed. The hand-authored
  `types/database.ts` continues to work in the meantime.

### Notes
- New deps: `@react-pdf/renderer ^4.5.1`, `docx ^9.6.1` (both used only
  inside the `/api/export` Route Handler, dynamically imported).
- `npm run build` passes. 19 routes (was 18 — `/api/export` added).
- All write paths still go through the service-role client because the
  shared-password gate is the security boundary in this deployment.

---

## 2026-05-20 (handoff) — Live deploy + imam-import + real AI drafts

### Added
- **`/login`** shared-password gate. Single `APP_PASSWORD` env var; signed HMAC cookie (Web Crypto so it runs in Edge middleware); 30-day session.
- **`/import`** — Imam Import page. Picks surah + ayah, shows Arabic source from the DB, accepts Haitian Creole + translator notes, writes a new `translation_versions` row (append-only) via service-role client, updates `translation_current`, records an `imam_import` audit entry. Sidebar entry added.
- **`/ai-drafts`** Generate button wired to **Vercel AI Gateway** (AI SDK v6, `"openai/gpt-4o"` provider/model string). Fetches Arabic from DB → sends prompt → stores result as both `ai_suggestions` row and `translation_versions` row marked `ai_generated`.
- **Mobile Reviewer** approve/needs-revision/reject buttons wired through the same server actions the desktop workspace uses.
- **Review Queue** "Review Now" button now deep-links to the surah workspace via real `surahNumber`.
- **Dashboard KPIs + Recent Activity feed** now read from the real database (surahs, segments, audit_logs) instead of mock counts.
- **All 114 surahs + 6,236 ayahs** loaded into `quran_ht.ayahs` via Supabase's `http` extension fetching from `api.alquran.cloud`.
- **`IMAM_GUIDE.md`** — plain-English how-to for the imam: login, importing, reviewing, AI drafts, version history.

### Changed
- Schema moved from `public.*` → dedicated **`quran_ht`** schema so the app shares the user's existing Supabase project with other personal apps without colliding.
- Supabase clients target `db.schema = 'quran_ht'`. PostgREST exposes `quran_ht` via `alter role authenticator set pgrst.db_schemas`.
- Auth gate uses Web Crypto (`crypto.subtle.sign`) instead of `node:crypto`, fixing Edge-middleware runtime crashes.

### Fixed
- Service-role grants on `quran_ht.*` were a no-op because `grant all on all tables` ran before any tables existed. Fixed via `ALTER DEFAULT PRIVILEGES` + an explicit re-grant at the bottom of the init migration.
- Misleading "`.env.local`" error text on the imam import when run on Vercel — now surfaces the actual underlying error.
- Middleware was crashing with `MIDDLEWARE_INVOCATION_FAILED` because `node:crypto` doesn't run in Edge. Rewrote auth gate with Web Crypto.

### Deployed
- GitHub: https://github.com/abdarrazzaq981/quran-creole-translation-platform
- Vercel: https://quran-creole-translation-platform.vercel.app
- Vercel env: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `APP_PASSWORD`, `AUTH_COOKIE_SECRET` set for Production + Preview.
- Pending Vercel env (Phase-3 polish): `AI_GATEWAY_API_KEY` for the AI Drafts generate path. On Vercel deployments the gateway can also bind via OIDC automatically.

### Notes
- The original 6 broken/static surfaces that remain decorative for the next session: Save Draft button, Bookmark, Glossary "Add Term", Discussion Notes "New Discussion", Calendar "Add Event", Exports "Download" actions. All other buttons either work or navigate sensibly.

---

## 2026-05-20 (overnight) — Phase 2 complete: auth, data layer, server actions

### Added
- `@supabase/supabase-js` and `@supabase/ssr` dependencies.
- `lib/supabase/{config,server,browser,middleware}.ts` — server client (anon, cookie-aware), browser client, service-role client (audit + AI writes), and SSR cookie-refresh helper. `SUPABASE_ENABLED` constant gates the whole layer so the app runs without env vars.
- `middleware.ts` at the repo root — refreshes Supabase cookies on every request; guarding is permissive until a login flow exists.
- `lib/auth/roles.ts` — `getSession()`, `hasRole()`, `requireRole()`. In mock mode returns a permissive admin/reviewer/translator session so the UI is fully browsable; in Supabase mode reads `user_roles` via `roles!inner(name)`.
- `lib/db/` — data-access layer. One module per domain (`surahs`, `glossary`, `discussions`, `milestones`, `activity`, `versions`, `exports`, `review`); each function returns mock data when Supabase isn't configured, otherwise queries the live schema and maps to the UI shape. All 13 pages and the `/approved/[surahId]` + `/surahs/[surahId]` dynamic routes now import from `@/lib/db` instead of `@/lib/mock/*`.
- `lib/audit.ts` — `recordAudit()` helper that writes via the service-role client; logs to console in mock mode.
- `lib/actions/review.ts` — `approveSegment`, `rejectSegment`, `markNeedsRevision`, `finalLockSegment` (admin-only), `unlockSegment` (admin + reason → audit metadata). Each writes an `approvals` row, updates `segments.status`, and records an audit event.
- `lib/actions/translation.ts` — `createTranslationVersion` (auto-increments `version_number`, sets `is_current` via service-role privileged update) and `restoreTranslationVersion` (creates a new `restored` version copying older text — append-only is preserved).
- `lib/actions/ai.ts` — `requestAIDraft` records the request as a `drafted` `ai_suggestions` row with audit entry. Provider call is deferred to Phase 3.
- `lib/actions/exports.ts` — `requestExport` records a `pending` `exports` row + audit entry. File generation is a Phase 3 worker.
- `components/shared/review-action-buttons.tsx` — client component wiring the Surah Review Workspace's Approve / Needs Revision / Reject buttons to the server actions, with inline status feedback. In mock mode the click flow runs end-to-end and emits a `[audit:mock]` log.

### Changed
- Pages converted from sync to `async` server components: `/dashboard`, `/surahs`, `/surahs/[surahId]`, `/review-queue`, `/ai-drafts`, `/version-history`, `/approved`, `/approved/[surahId]`, `/glossary`, `/discussion-notes`, `/calendar`, `/exports`. Mock imports replaced with `lib/db` calls in `Promise.all`.
- `types/database.ts` — Insert/Update shape loosened from per-table required keys to `Partial<Row> & Record<string, unknown> & Relationships:[]`. Once `supabase gen types` runs against a live project the strict generated types take over without app-code changes.
- `Export` row interface renamed to `ProjectExport` to avoid shadowing the reserved word in some toolchains.
- The supabase clients no longer pass `<Database>` as the generic. Supabase-js v2's `RejectExcessProperties` constraint on `insert()` is more brittle than the hand-authored Database type can satisfy, and adding the generic back is a one-line change once types are regenerated.

### Notes
- `npm run build` passes — 16 routes prerender, middleware bundle is 89.9 kB, page bundles unchanged at ~111 kB.
- Migrations have not yet been pushed to a Supabase project. The app runs in **mock mode** by default; setting `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (and `SUPABASE_SERVICE_ROLE_KEY` for audit writes) will flip the data layer into real-query mode without a code change.
- AI generation, file-format export generation, and Mobile Reviewer write paths are intentionally deferred to Phase 3.

---

## 2026-05-20 (late evening) — Phase 2.1: Supabase schema + TS types

### Added
- `supabase/migrations/0001_init.sql` — all 21 tables from spec §9.1–9.21 with CHECK constraints on every status / type / category field. Includes an `updated_at` trigger and a `trg_translation_versions_append_only` trigger that physically blocks UPDATE on translation text / version_number / segment_id / source_type / created_by / created_at to honor sacred-text governance.
- `supabase/migrations/0002_rls.sql` — `auth_has_role(role_names text[])` helper (security definer); RLS enabled on all 21 tables; role-based policies aligned to spec §7.2 (viewers see approved/locked/published only; admins-only writes on `ayahs`; final-lock approvals admin-only; `audit_logs` write-only via service role).
- `supabase/migrations/0003_seed.sql` — seeds the four roles (admin / reviewer / translator / viewer) and 9 default platform settings (platform_name, default_language, timezone, approval_required_levels, ai_provider, ai_model, export_defaults, source_text_locked, public_reader_enabled).
- `supabase/migrations/0004_indexes.sql` — foreign-key indexes (Postgres does not auto-index FKs), filter/sort indexes on status + priority + due_date, and a `pg_trgm` GIN index on `ayahs.arabic_text` to prep Phase 4 Arabic search.
- `supabase/README.md` — migration order, three apply options (CLI / `psql` / SQL editor), `supabase gen types` workflow, schema invariants (six rules that must not be violated), roles model.
- `types/database.ts` — hand-authored Supabase-compatible types: string-literal unions for every CHECK enum, one `interface` per row, and a `Database["public"]["Tables"][T]["Row"]` aggregate matching the generator output. Will be replaced once a Supabase project is connected.

### Notes
- No app code is wired yet — the UI still reads from `lib/mock/*`. This slice is schema + types only; auth wiring and per-page data wiring come next.
- No production Qur'an data is included in seeds. Data import is its own validated workflow (see `DATA_SOURCE_NOTES.md`).
- `npm run build` still passes — the new files do not affect the build.

---

## 2026-05-20 (evening) — Phase 1 design-fidelity polish (Pass A + Pass B)

### Added
- `components/shared/avatar.tsx` — `Avatar` + `AvatarStack` with deterministic color hashing and initials. Used by Discussion Notes (Participants column + Featured Discussion + recent comments + Participation Overview) and Glossary (Recent Activity).
- `components/shared/charts.tsx` — hand-rolled SVG `Donut`, `DonutLegend`, `Sparkline`, `MiniBar`. No new dependencies; bundle unchanged.
- Glossary: real donut + legend for Category Overview, sparkline for Glossary Usage Impact (15-day mock trend).
- Discussion Notes: donuts for Type Breakdown and Decision Impact.
- Calendar: four bottom cards added per design — Upcoming Events (Next 7 Days), Milestone Progress (MiniBar), Calendar Legend, Quick Actions. Header gains Refresh + Filter buttons.
- Admin: new Platform Performance card (default language, timezone, fiscal year, version retention, AI provider, glossary lock, API latency, error rate). Each Platform Configuration card now has a count pill.
- Badge: `variant: "soft" | "solid"` — solid variant used by Review Queue priority pills.

### Changed
- Sidebar background switched from flat `bg-haiti-navy` to a `haiti-blue → haiti-navy` vertical gradient, matching the brighter Haitian-flag blue of the approved design.
- Sidebar logo replaced with a gold radial-gradient disc + navy `BookOpen` glyph (was a flat white-on-translucent square).
- Approved Reader (`/approved/[surahId]`): Arabic column moved to the **LEFT**, Creole to the **RIGHT**, matching the design (was reversed). Top "Approved & Locked" pill is now a gold-disc seal in place of a plain green badge.
- Surah Library: KPI labels corrected — "Completed" (`totals.approved`) and "In Progress" (`totals.inReview`) were mis-mapped to each other.
- AI Drafts: `Include Options` is now three real checkboxes (Alt wording / Translator notes / Theological flags) instead of a static icon chip. "All drafts completed" footer is a full-width green banner.
- Calendar: event pills lightened from saturated solid backgrounds to left-bar accent style for visual calm.
- Admin: Danger Zone tinted red; removed unnecessary `dangerouslySetInnerHTML` on Platform Configuration cards (titles/desc are now plain text).
- Review Queue: Priority pills render `variant="solid"` for stronger hierarchy as in the design.

### Fixed
- Glossary: "Hidden" tab count corrected from `0` to `12`.

### Notes
- Build passes (`npm run build`). First Load JS unchanged at ~111 kB per route — all new chart components are hand-rolled SVG.
- A mid-session Next.js dev-server cache corruption (`segment-explorer-node.js` / `__webpack_modules__[moduleId] is not a function`) was resolved by wiping `.next/` and restarting. Not a code defect — production build was always green.
- Smaller audit items deferred for a possible Pass C: Surah Library table-view toggle (needs client state), Version History word-level diff (currently line-level), Review Workspace column-width tuning, Exports option-card icons + Export Categories card, Mobile Reviewer FAB tab.

---

## 2026-05-20 (afternoon) — Phase 1 implementation

### Added
- Renamed project folder `Quran-Creole Translation Platform` → `quran-creole-translation-platform` to match `apps/CLAUDE.md` kebab-case rule.
- Scaffolded Next.js 15 + TypeScript + Tailwind 3 + shadcn-style component layer.
- Added Inter (Latin) and Amiri (Arabic) fonts via `next/font/google`, exposed as CSS variables.
- Implemented the approved Enterprise Blue Command Center design tokens in `tailwind.config.ts` (haiti.blue/navy/red, approval green, warning amber, gold, palette, fonts).
- Built the app shell: deep-navy `Sidebar`, top header with search + notifications + user pill, Haitian-red 6px strip at the bottom of the sidebar.
- Built shared UI primitives: `Button`, `Card`, `Badge`, `Input`, `Textarea`, `Progress`, `Separator`, `StatusBadge` (mapping the 10 segment/surah statuses from `AGENTS.md` §10), `KpiCard`, `PageHeader`, `SectionCard`.
- Built all 13 approved screens with mock data: Dashboard, Surah Library, Surah Review Workspace (`/surahs/[surahId]`), Review Queue, AI Drafts Workspace, Version History & Diff View, Approved Sections + Approved Surah Reader (`/approved/[surahId]`), Glossary / Terminology Control, Discussion Notes / Decision Log, Calendar / Milestones, Exports wizard, Admin / Settings, Mobile Reviewer View (`/m/review`).
- Added `lib/mock/*` data files for surahs, ayahs (Al-Fatihah), activity, glossary, discussions, milestones, calendar events, versions, exports.
- Added `start.sh` Forge-Portal launcher entry (defaults to port 3017).
- Added `BUILD_NOTES.md` with full Phase 1 summary, file map, design fidelity notes, known gaps.

### Notes
- Phase 1 is UI-only with mock data per `AGENTS.md` §12.1 and the user's confirmed plan. **No persistence, no auth, no AI calls, no exports, no Supabase wiring.**
- `npx next build` passes — all 16 routes (14 static, 2 dynamic) compile and prerender cleanly.
- Sacred-text governance respected: Arabic text is rendered from mock data only; no production source data wired. AI Drafts page never offers an Approve action — only "Send to Review Queue". Approved Reader is decorated with a FINAL · APPROVED locked banner; an admin-unlock affordance is intentionally absent (belongs to Phase 6).
- GitHub remote and Forge Portal wiring deferred until visual review per user choice.

---

## 2026-05-20

### Added
- Created initial project concept for a Haitian Creole Qur’an meanings translation review platform.
- Approved the core platform direction as an internal scholarly review and translation workflow system.
- Created and approved the visual direction: **Option 1 — Enterprise Blue Command Center**.
- Created approved design references for the following screens:
  - Dashboard / Command Center
  - Surah Library
  - Surah Review Workspace
  - Review Queue
  - AI Drafts Workspace
  - Version History / Diff View
  - Approved Surah Reader View
  - Glossary / Terminology Control
  - Discussion Notes / Decision Log
  - Calendar / Milestones
  - Exports
  - Admin / Settings
  - Mobile Reviewer View
- Created `01_BUSINESS_REQUIREMENTS.md`.
- Created `02_FUNCTIONAL_REQUIREMENTS.md`.
- Created `03_TECHNICAL_REQUIREMENTS.md`.
- Created `AGENTS.md`.
- Defined approved technical stack direction:
  - Next.js
  - React
  - TypeScript
  - Tailwind CSS
  - shadcn/ui
  - Supabase
  - PostgreSQL
  - Supabase Auth
  - Supabase Storage
  - OpenAI/OpenRouter API
  - Vercel
  - GitHub
- Defined core sacred-text governance rule:
  - AI may assist with drafting, review, and consistency checks.
  - AI must not approve final translations.
  - Qualified human review remains authoritative.
- Defined core workflow:
  - Arabic Source → AI Draft → Human Review → Version History → Approval → Final Lock → Export.
- Defined need for future GitHub repository and Vercel deployment.

### Changed
- Refined the platform from a general translation idea into a structured Qur’an meanings translation review and approval system.
- Refined visual direction away from decorative/public website styling toward an internal enterprise-grade scholarly command center.

### Fixed
- N/A

### Removed
- N/A

### Deferred
- Full Supabase backend implementation deferred until after Phase 1 static UI implementation.
- AI API integration deferred until after core UI and review workflow scaffolding.
- Public website reader deferred until internal review platform is stable.
- Advanced exports such as print-ready manuscript formatting deferred until later phases.

### Notes
- The approved build strategy is to start with **Phase 1 — Static UI Implementation** using mock data.
- Backend, authentication, database schema, AI integration, and export generation should be implemented after the approved UI is faithfully recreated.
- Design fidelity is a non-negotiable requirement.
- The project must preserve accuracy, traceability, version history, human approval, and sacred-text respect.

---

## Template for Future Entries

## YYYY-MM-DD

### Added
- 

### Changed
- 

### Fixed
- 

### Removed
- 

### Deferred
- 

### Notes
- 
