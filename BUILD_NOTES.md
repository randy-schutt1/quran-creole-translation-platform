# BUILD_NOTES

**Project:** Haitian Creole Qur'an Meanings Translation Review Platform

Build log for AI coding agents. Newest entries first. Each entry should let the next agent pick up cold.

---

## 2026-05-25 — Accurate ayah progress and bulk imam import mapping

**What was changed**

- Replaced stale/hard-coded dashboard progress with approval-derived ayah progress.
- Added a shared progress helper that counts completed ayahs from approved/final/locked/published segment states.
- Updated Dashboard KPI/progress display to show completed ayahs as `approved / total`, e.g. `2 / 6,236`.
- Updated Surah Library and mobile review progress to use derived per-surah progress instead of `surahs.completion_percentage`.
- Updated surah summary exports to use the same derived progress calculation.
- Added bulk Imam Import for CSV/TSV, one-ayah-per-line sequential imports, and OpenRouter-backed AI document mapping.
- Added an explicit human checkbox for whether bulk imports are imam-approved completed work; AI mapping never approves by itself.
- Added focused tests for progress calculation and bulk import parsing.

**Why it was changed**

The dashboard showed inaccurate progress because the main percentage was hard-coded and approved ayah totals were derived from whole-surah statuses instead of real ayah/segment approval state. The imam also needs an efficient path to import completed surahs such as Al-Baqarah, Aal-Imran, An-Nisa, and Al-Ma'idah without manually entering one ayah at a time.

**Files modified**

- `app/(app)/dashboard/page.tsx`
- `app/(app)/import/page.tsx`
- `components/shared/import-form.tsx`
- `lib/actions/import.ts`
- `lib/db/surahs.ts`
- `lib/exports/data.ts`
- `lib/import-parser.ts`
- `lib/progress.ts`
- `tests/import-parser.test.ts`
- `tests/progress-calculation.test.ts`
- `BUILD_NOTES.md`

**Requirements referenced**

- `AGENTS.md` §8-§10: human approval remains authoritative; version history and approval records are preserved.
- `AGENTS.md` §11, §18, §23: progress must reflect real ayah/segment state and decisions must be documented.
- `02_FUNCTIONAL_REQUIREMENTS.md` §6: dashboard must show accurate translation progress, approved segments/ayahs, and review workload.
- `03_TECHNICAL_REQUIREMENTS.md` §3 and §9: no destructive overwrites; every imported translation creates a new version.

**Design image referenced**

- `Design/1. Dashboard.png`
- `Design/2. Surah Library.png`
- `Design/3. Surah Review Workspace.png`
- `Design/13. Mobile view.png`

**Known issues**

- Native `.xlsx` and `.docx` binary parsing is not implemented yet. The supported path is CSV/TSV export from Excel, plain text upload, paste, or AI-assisted mapping from pasted document text.
- AI document mapping depends on `OPENROUTER_API_KEY` and the app's AI provider being set to OpenRouter.
- Bulk imports are capped at 1,000 ayahs per run to avoid accidental oversized submissions.

**Next recommended step**

- Test an imam-provided CSV export for one completed surah, verify the mapped rows, then import with "Mark as imam-approved completed work" enabled so progress advances from the actual approved ayah count.

---

## 2026-05-23 — Approved design fidelity update

**What was changed**

- Brought the main dashboard closer to the approved command-center reference with a navy header band, focused status summary, and darker progress table header.
- Expanded the Surah Review Workspace into the approved three-column reviewer layout: segment rail, Arabic source panel, AI/current translation comparison, glossary guidance, approval status, version history, and discussion/decision context.
- Reworked AI Drafts toward the approved workspace: generation controls, model badge, draft controls, dark generated-drafts table header, AI governance warning, and richer inspector panels for alternatives, translator notes, and theological warnings.
- Updated the Approved Surah Reader with the approved dark column header, locked status column, and stronger final-reader presentation.
- Updated the Mobile Reviewer flow with a navy mobile header, reviewer summary, progress band, Arabic source, AI draft, comment area, sticky review actions, and bottom navigation.
- Tightened Surah Library and Review Queue visual treatment with command-center table headers and more structured cards.

**Why it was changed**

The design audit found the app was directionally correct but simplified compared with the approved screenshots, especially on the review workspace, AI drafts, approved reader, and mobile reviewer screens. This pass improves fidelity while preserving the existing real actions and sacred-text governance.

**Files modified**

- `app/(app)/dashboard/page.tsx`
- `app/(app)/surahs/[surahId]/page.tsx`
- `app/(app)/ai-drafts/page.tsx`
- `app/m/review/page.tsx`
- `components/shared/ai-inspector.tsx`
- `components/shared/approved-reader.tsx`
- `components/shared/review-queue-client.tsx`
- `components/shared/surah-library-client.tsx`
- `tests/e2e/golden-paths.spec.ts`
- `BUILD_NOTES.md`

**Requirements referenced**

- `AGENTS.md` §2, §4, §6, §18, §19: Option 1 Enterprise Blue Command Center, approved screenshots, visual tokens, design fidelity, and responsive reviewer flow.
- `AGENTS.md` §8-§10: AI must not approve, human approval is required, and locked/final states must remain explicit.
- `02_FUNCTIONAL_REQUIREMENTS.md` review, AI drafts, approved reader, and mobile reviewer page requirements.

**Design image referenced**

- `Design/1. Dashboard.png`
- `Design/2. Surah Library.png`
- `Design/3. Surah Review Workspace.png`
- `Design/4. Review Queue.png`
- `Design/5. AI Draft Workspace.png`
- `Design/7. Approved Surah Reader View.png`
- `Design/13. Mobile view.png`

**Known issues**

- Admin remains an intentional approved deviation from `Design/12. Admin : Settings.png`: the visible Danger Zone is still hidden from normal navigation per the owner's safety request.
- Some detailed controls remain visual/contextual until their matching backend workflows are finalized, but the core save, AI draft, review action, reader, filtering, and navigation flows remain wired.

**Next recommended step**

- Do a final owner review against the approved screenshots, especially the Surah Review Workspace and Mobile Reviewer, then tune spacing/copy if any page needs stricter pixel-level matching.

---

## 2026-05-21 — Protected maintenance and hidden destructive controls

**What was changed**

- Removed the visible Danger Zone card from `/admin`.
- Added `/admin/system/maintenance` as an intentionally non-navigation maintenance route.
- Kept cache clearing available as a safe maintenance action.
- Kept reviewer-generated data reset, but added backup/export acknowledgment and exact typed confirmation: `RESET REVIEWER DATA`.
- Removed full project deletion from the UI. The server action remains disabled unless `ENABLE_HARD_PROJECT_DELETE=true` is set and still requires exact confirmation plus backup acknowledgment.
- Added smoke tests proving `/admin` hides destructive controls and the maintenance reset button stays disabled until both safeguards are satisfied.

**Why it was changed**

The project contains sacred-text translation work and append-only review history. Destructive controls should not be easy to discover or accidentally activate from the normal Admin workflow.

**Files modified**

- `app/(app)/admin/page.tsx`
- `app/(app)/admin/system/maintenance/page.tsx`
- `components/shared/danger-zone.tsx`
- `lib/actions/admin.ts`
- `.env.example`
- `SECURITY.md`
- `CHANGELOG.md`
- `tests/e2e/golden-paths.spec.ts`
- `BUILD_NOTES.md`

**Requirements referenced**

- `AGENTS.md` §17, §22, §23: durable, traceable, documented maintenance.
- `03_TECHNICAL_REQUIREMENTS.md` §7 and §11: admin operations and auditability.
- `02_FUNCTIONAL_REQUIREMENTS.md` §17.16: Danger Zone actions require confirmation and should be restricted.

**Design image referenced**

- `Design/12. Admin : Settings.png` — destructive controls were intentionally removed from the main Admin surface to reduce accidental access.

**Known issues**

- This is UI and server-action hardening, not a substitute for per-user Supabase Auth roles. A future super-admin-only permission should gate `/admin/system/maintenance` when real user roles are fully enforced.

**Next recommended step**

- After deploying, bookmark `/admin/system/maintenance` only for the owner/super-admin and keep `ENABLE_HARD_PROJECT_DELETE=false` unless doing an intentional disaster-recovery drill.

---

## 2026-05-21 — AI provider configurability and workflow hardening

**What was changed**

- Added a server-only AI provider layer with OpenRouter as the default provider.
- Added `lib/ai/prompts.ts`, `lib/ai/openrouter.ts`, and `lib/ai/provider.ts` so prompt text, provider calls, and model resolution are separated.
- AI Drafts now supports per-run model and temperature overrides from the UI, with candidate models read from settings.
- Admin settings now exposes `ai_provider`, `ai_model`, `ai_model_candidates`, and `ai_temperature`.
- Added `supabase/migrations/0006_current_version_rpc.sql` with `quran_ht.set_current_translation_version(...)` so current-version promotion is atomic in the database.
- Updated Save Draft, AI draft promotion, and generic translation-version creation to use the current-version RPC.
- Added `AI_PROMPTS.md` and `SECURITY.md`.

**Why it was changed**

The owner wants to add an OpenRouter API key and compare models without code churn. The app now keeps the API key in environment variables, keeps model choices in editable settings, stores provider/model/prompt metadata with every AI suggestion, and preserves the human-review workflow.

**Files modified**

- `app/(app)/ai-drafts/page.tsx`
- `components/shared/ai-generate-button.tsx`
- `components/shared/ai-inspector.tsx`
- `components/shared/settings-editor.tsx`
- `lib/actions/ai.ts`
- `lib/actions/import.ts`
- `lib/actions/settings.ts`
- `lib/actions/translation.ts`
- `lib/settings/keys.ts`
- `supabase/migrations/0003_seed.sql`
- `supabase/migrations/0006_current_version_rpc.sql`
- `.env.example`
- `AI_PROMPTS.md`
- `SECURITY.md`
- `BUILD_NOTES.md`

**Requirements referenced**

- `AGENTS.md` §8 and §16: AI may draft/suggest but never approve; AI calls should be centralized and prompt/version metadata stored.
- `03_TECHNICAL_REQUIREMENTS.md` §3, §9, §12: append-only versions, AI metadata, server-side secrets.
- `02_FUNCTIONAL_REQUIREMENTS.md` §5: status/audit traceability.

**Design image referenced**

- `Design/5. AI Draft Workspace.png`
- `Design/12. Admin : Settings.png`

**Known issues**

- `0006_current_version_rpc.sql` must be applied to the live Supabase project before Save Draft / Promote AI Draft can use the atomic RPC in production.
- OpenRouter generation requires `OPENROUTER_API_KEY` in `.env.local` or deployment secrets. The key is intentionally not stored in app settings.
- The model candidate defaults are starter values and should be adjusted after checking cost/quality for the models you want to compare.

**Next recommended step**

- Add your OpenRouter key, apply migration `0006_current_version_rpc.sql`, then test a small model comparison on one non-final ayah before generating larger batches.

---

## 2026-05-21 — Production-readiness bug sweep

**What was changed**

- Fixed shared-password sessions when Supabase is configured: `requireRole()` now recognizes a valid signed gate cookie and actor label, so reviewer/admin server actions do not fail with "Not authenticated" in the current deployment model.
- Moved review, unlock, export, and generic translation-version writes to the server-only service-role client after role validation. This matches the existing shared-gate architecture while keeping audit logging intact.
- Fixed current-version saving so `translation_current.current_version_id` is populated with the inserted version id immediately instead of attempting a not-null-violating placeholder write.
- Fixed AI draft promotion to use the schema-approved `ai_suggestions.status = 'sent_to_review'` value.
- Fixed `createTranslationVersion()` current-version swaps by demoting existing current rows before inserting a new current row, avoiding the partial unique index conflict.
- Added missing production auth/AI variables to `.env.example`.
- Fixed the Playwright harness to load `.env.local` and call the export endpoint from the logged-in browser context.
- Removed two unused imports that caused lint warnings.

**Why it was changed**

The app currently combines a shared-password gate with optional Supabase Auth. Several live Supabase write paths still assumed a Supabase-authenticated `auth.uid()`, which would block production reviewer actions for shared-password users. The versioning fixes preserve append-only history while making the "current version" pointer reliable.

**Files modified**

- `lib/auth/roles.ts`
- `lib/actions/review.ts`
- `lib/actions/exports.ts`
- `lib/actions/translation.ts`
- `lib/actions/import.ts`
- `lib/actions/ai.ts`
- `app/(app)/admin/page.tsx`
- `app/(app)/approved/[surahId]/page.tsx`
- `.env.example`
- `playwright.config.ts`
- `tests/e2e/golden-paths.spec.ts`
- `BUILD_NOTES.md`

**Requirements referenced**

- `AGENTS.md` §8-§10: AI cannot approve, human approval must be preserved, and meaningful edits create versions.
- `03_TECHNICAL_REQUIREMENTS.md` §7, §9, §11: role checks, version/current tables, RLS/service-role boundaries.
- `02_FUNCTIONAL_REQUIREMENTS.md` §5: status changes and auditability.

**Design image referenced**

- No visual layout changes were made. Approved Option 1 screenshots remain the visual reference set.

**Known issues**

- Shared-password users are treated as admin/reviewer/translator until full Supabase role assignment is enforced. This is consistent with the current app gate but should be replaced by per-user Supabase Auth before broad multi-user production use.
- `translation_versions` current swaps are still multi-statement writes rather than a database RPC transaction. For a small internal reviewer workflow this is acceptable, but a future migration should add a single `set_current_translation_version()` SQL function for stronger concurrency guarantees.

**Next recommended step**

- Run the full smoke suite with a live Supabase project configured, including saving two drafts for the same ayah, approving the current version, promoting an AI draft, and generating an export.

---

## 2026-05-21 — Frontend QA and interaction polish

**What was changed**

- Global header search now routes to `/surahs?query=...`, and the notification bell routes to `/review-queue`.
- Surah Library now honors the incoming `query` URL param so searches from the header appear directly on the page.
- Verified existing wired controls for the Surah Library filters/view toggle, Review Queue filters, Surah Workspace ayah selection/actions, Approved Reader text sizing/quick ayah anchors, and Mobile Reviewer approve flow.
- Replaced deprecated interactive `next lint` script with non-interactive `eslint .`; added a flat ESLint config and cleaned config lint issues.

**Why it was changed**

- The project owner requested a bug/design pass with special attention to front-end text visibility and working buttons. Always-visible header controls were previously decorative; they now perform useful navigation.

**Files modified**

- `components/shell/top-header.tsx`
- `app/(app)/surahs/page.tsx`
- `components/shared/surah-library-client.tsx`
- `package.json`
- `eslint.config.mjs`
- `postcss.config.mjs`
- `tailwind.config.ts`

**Requirements referenced**

- `AGENTS.md` §13 Frontend Implementation Standards
- `AGENTS.md` §18 Design Fidelity Rules
- `02_FUNCTIONAL_REQUIREMENTS.md` §4 Global Navigation Requirements
- `02_FUNCTIONAL_REQUIREMENTS.md` §7 Surah Library behavior

**Design image referenced**

- `Design/1. Dashboard.png`
- `Design/2. Surah Library.png`
- `Design/3. Surah Review Workspace.png`
- `Design/13. Mobile view.png`

**Known issues**

- The dev server should be restarted after running `npm run build`; running production build while `next dev` is active can temporarily show a stale `.next/server` module overlay.
- Several secondary controls are still intentionally shallow or navigation-only in the current phase (for example advanced calendar controls, admin danger-zone operations, and AI draft edit/regenerate details). They should be wired as the matching backend behaviors are finalized.

**Next recommended step**

- Add lightweight Playwright smoke tests for the core reviewer paths: login, dashboard continue-review, Surah Library filtering, Review Queue filtering, Save Draft, Approve/Needs Revision, Approved Reader text-size toggle, and mobile approval.

---

## 2026-05-21 — Wire-up sweep (Phase 3 polish)

**What was built**

Every "still mock / decorative" item from the imam-handoff list is now wired
end-to-end (except Slice 8, see Deferred). Brief slice-by-slice index for the
next agent:

1. **Save Draft** — `SaveDraftForm` (client) on `/surahs/[surahId]` calls
   `saveTranslationDraft({surahNumber, ayahNumber, haitianCreoleText,
   translatorNotes})`. Reuses the same `writeTranslationVersion(...)` helper
   as `importTranslation`, with `source_type=human_edit`.
2. **Glossary CRUD** — `GlossaryEditor` modal (Add + Edit) → `addGlossaryTerm`
   / `updateGlossaryTerm` in `lib/actions/glossary.ts`. `getGlossary` surfaces
   `id` (uuid), `categoryKey`, `statusKey` for round-trip.
3. **Discussion Notes** — `NewDiscussionButton` → `createDiscussion()`.
   `getDiscussions` / `getDiscussionTotals` map real rows.
4. **Calendar + Milestones** — `AddEventButton`, `AddMilestoneButton` →
   `createCalendarEvent()` / `createMilestone()`. `getMilestones` /
   `getCalendarTotals` query real tables. Shortcut buttons in Quick Actions
   reuse `AddEventButton` with different `defaultType`/labels.
5. **Exports** — `app/api/export/route.ts` Node Route Handler. Query params
   `type` (approved_content | glossary | surah_summary | review_report |
   all_project_data) and `format` (pdf | docx | csv | json | markdown).
   - Data: `lib/exports/data.ts` (`buildExportBundle`).
   - Render: `lib/exports/renderers.ts` (`renderCsv`, `renderJson`,
     `renderMarkdown`, `renderDocx`, `renderPdf`).
   - PDF: `@react-pdf/renderer` dynamically imported.
   - DOCX: `docx` package dynamically imported.
   - Records an `exports` row + audit entry.
   - UI: `ExportBuilder` (client) wires the wizard; `ExportPresetLink`
     wires the Quick Presets list; Glossary page's "Export Glossary (CSV)"
     is now a direct anchor to the same endpoint.
6. **Bookmark** — `BookmarkButton` on `/approved/[surahId]`. localStorage
   only, key `qhct.bookmarks.v1` (no per-user auth in this deployment).
7. **AI Send to Review Queue** — `promoteAIDraftToReview({surahNumber,
   ayahNumber})` in `lib/actions/ai.ts`. Finds latest `ai_generated`
   version, marks it current (demoting prior), syncs `translation_current`,
   sets segment to `in_review`, flips related `ai_suggestions.status` from
   `drafted` to `under_review`. Both Send buttons on `/ai-drafts` wired
   via `SendToReviewButton`.
8. **(Deferred)** — `supabase gen types --schema quran_ht`. MCP only emits
   `public` schema; CLI not installed.
9. **Word-level diff** — `components/shared/word-diff.tsx` (no deps,
   LCS on whitespace-aware tokens). Used in `/version-history`;
   `diffCounts()` drives the +/-/changed badges.
10. **Admin Editable Settings** — `SettingsEditor` reads/writes the
    allowlist in `lib/settings/keys.ts` via `getEditableSettings` /
    `updateSetting`. `/admin` is now `dynamic = "force-dynamic"` because
    it reads service-role data per request.

**File map (new this slice)**

```
app/api/export/route.ts
components/shared/save-draft-form.tsx
components/shared/glossary-editor.tsx
components/shared/new-discussion-button.tsx
components/shared/calendar-buttons.tsx
components/shared/export-builder.tsx
components/shared/bookmark-button.tsx
components/shared/send-to-review-button.tsx
components/shared/word-diff.tsx
components/shared/settings-editor.tsx
lib/actions/glossary.ts
lib/actions/discussions.ts
lib/actions/calendar.ts
lib/actions/settings.ts
lib/exports/data.ts
lib/exports/renderers.ts
lib/settings/keys.ts
```

**Dependencies added**

- `@react-pdf/renderer ^4.5.1`
- `docx ^9.6.1`

Both are dynamically imported only inside `lib/exports/renderers.ts`, so the
page bundles are unchanged.

**Gotchas for the next agent**

- `lib/actions/*.ts` files cannot export plain constants — Next's
  `"use server"` rule requires async-only exports. Constants live in plain
  modules (e.g. `lib/settings/keys.ts`), and the action file re-imports.
- Pages that fetch via the service-role client at request time must declare
  `export const dynamic = "force-dynamic"` (see `/admin`). Otherwise they
  fail at prerender with "SUPABASE_SERVICE_ROLE_KEY missing".
- `GlossaryTerm.id` is now a string (DB uuid). If any new code does
  `Number(g.id)`, it'll silently break for live rows.
- The Save Draft button on Surah Workspace always targets `ayah[1] ?? ayah[0]`
  because the page itself doesn't yet have client-side ayah selection
  state. When the page becomes selection-aware, pass the selected ayah
  number into `SaveDraftForm`.
- The export's `review_report` data uses `segments.updated_at` for the
  "recently changed" view (last 500 rows) — not the audit log.

**What's left after this slice**

- `supabase gen types` for `quran_ht` (Slice 8, deferred).
- Surah Workspace client-side ayah selection (the page still pre-selects
  a single ayah; the Save Draft + Send to Review buttons read from that).
- Vercel Blob storage for exports (current implementation streams the
  file directly without persisting).
- An actual per-user auth model — the bookmark currently relies on
  localStorage; same for any future "my drafts" view.

---

## 2026-05-20 (overnight) — Phase 2 complete: auth + data layer + server actions

**Date:** 2026-05-20
**Phase:** Phase 2.2 → 2.5 — all of Phase 2 wrap.

**What was built**

End-to-end backend integration layer, runnable with or without a Supabase project. When `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` are present the app reads/writes the real schema from Phase 2.1; otherwise it falls back to mock data and console-logged audit events.

- **Supabase clients** (`lib/supabase/`): anon server client (cookie-aware), service-role server client (audit + AI writes), browser client, SSR cookie-refresh middleware. A `SUPABASE_ENABLED` flag in `lib/supabase/config.ts` gates the whole layer.
- **Root middleware** (`middleware.ts`): refreshes Supabase auth cookies on every request via the SSR helper. Guarding is permissive until a `/login` page exists.
- **Role helpers** (`lib/auth/roles.ts`): `getSession()`, `hasRole()`, `requireRole()`. Mock mode returns a permissive admin/reviewer/translator session; live mode pulls `user_roles` joined with `roles` and narrows to `RoleName`.
- **Data-access layer** (`lib/db/`): 8 domain modules (`surahs`, `glossary`, `discussions`, `milestones`, `activity`, `versions`, `exports`, `review`). Each exports async functions returning the UI shape pages already used. Real-query path queries Supabase and maps DB columns → UI shape; mock path is the historical `lib/mock/*` data.
- **All 13 pages refactored** to `async function ... { const [...] = await Promise.all([getX(), getY(), ...]); }` consuming `lib/db` instead of `lib/mock/*`.
- **Audit helper** (`lib/audit.ts`): writes to `audit_logs` via service-role; falls through to `console.info("[audit:mock]", ...)` in mock mode.
- **Server actions** (`lib/actions/`):
  - `review.ts` — `approveSegment`, `rejectSegment`, `markNeedsRevision`, `finalLockSegment` (admin-only), `unlockSegment` (admin + reason).
  - `translation.ts` — `createTranslationVersion` (auto-increments version_number, swaps is_current via service-role), `restoreTranslationVersion` (creates new `restored` version — append-only preserved).
  - `ai.ts` — `requestAIDraft` records request + audit; provider call deferred to Phase 3.
  - `exports.ts` — `requestExport` records a `pending` export row + audit; file generation deferred to Phase 3.
- **Proof-of-life UI wiring**: `components/shared/review-action-buttons.tsx` is a client component using `useTransition` + Server Actions to drive the Surah Review Workspace's Approve / Needs Revision / Reject buttons with inline confirmation messages. In mock mode the click flow emits `[audit:mock]` to the server console.

**Files changed**

New files:
- `middleware.ts`
- `lib/supabase/{config,server,browser,middleware}.ts`
- `lib/auth/roles.ts`
- `lib/db/{index,surahs,glossary,discussions,milestones,activity,versions,exports,review}.ts`
- `lib/audit.ts`
- `lib/actions/{review,translation,ai,exports}.ts`
- `components/shared/review-action-buttons.tsx`

Modified files:
- All 13 page modules under `app/(app)/**` and `app/m/review/page.tsx` (no change — mobile page didn't use mock imports).
- `types/database.ts` — loosened Insert/Update shape; renamed `Export` → `ProjectExport`.
- `package.json` / `package-lock.json` — added `@supabase/supabase-js`, `@supabase/ssr`.

**Requirements referenced**

- `03_TECHNICAL_REQUIREMENTS.md` §6 (Supabase Auth), §7 (permissions + locked-content rule), §11 (RLS), §12 (API routes / server actions).
- `01_BUSINESS_REQUIREMENTS.md` (sacred-text governance — append-only versioning, AI never approves, admin-only final-lock).
- `AGENTS.md` §10 (status taxonomy mapped consistently in data layer).

**Known issues / deferred**

- AI provider calls (OpenAI / OpenRouter / Anthropic via AI Gateway) — Phase 3. `requestAIDraft` currently records the request but doesn't call a model.
- File generation for exports (PDF / DOCX / XLSX) — Phase 3 worker. `requestExport` writes a `pending` row.
- `/login` page + sign-up + role assignment UI — Phase 3.
- Mobile Reviewer write paths — Phase 3.
- `next gen types` regeneration — once a live Supabase project is connected, `npx supabase gen types typescript --project-id <ref> > types/database.ts` will replace the hand-authored types and the `<Database>` generic can be restored to the supabase clients.
- The data layer's real-query paths are written but never executed (mock mode is always on locally). First true validation happens when a Supabase project is linked.

**Assumptions**

- The hand-authored Database type's loose Insert/Update is correct enough for the action layer to type-check. Once `supabase gen types` runs, strict required-key sets come back automatically.
- `auth_has_role()` (the SQL helper from Phase 2.1) and `requireRole()` (the TS helper) are kept symmetric: same array semantics, same role names. Drift between the two would be a bug; checks live in both layers because RLS is the security boundary and the TS check is the user-friendly error message.
- Mock-mode role bypass returns admin/reviewer/translator — viewer is not in the mock role set so viewer-only restrictions cannot be exercised locally. Acceptable for Phase 2; testing viewer surfaces requires a real Supabase session.

**Build status**

`npm run build` passes. 16 routes (14 static + 2 dynamic), middleware bundle 89.9 kB, page bundles unchanged at ~111 kB First Load JS. No new runtime dependencies leak into client bundles (`server-only` import on every server module).

**Next recommended step**

Phase 3 — bring the platform online:
1. Push migrations to a real Supabase project. Validate: roles seed, settings seed, RLS denies non-admin writes to `ayahs`, `translation_versions` UPDATE attempts throw the trigger exception.
2. Implement `/login` + sign-up flow + role assignment UI.
3. Validated Arabic source-text import — see `DATA_SOURCE_NOTES.md`.
4. AI provider calls in `lib/ai/*` (provider abstraction; default to OpenRouter `openai/gpt-4o` per spec §9.20 seed).
5. Export generators in `lib/exports/*` (PDF first — `@react-pdf/renderer` or Playwright; DOCX via `docx`).
6. Mobile Reviewer write paths.

---

## 2026-05-20 (late evening) — Phase 2.1: Supabase schema + TS types

**Date:** 2026-05-20
**Phase:** Phase 2.1 — database layer foundation.

**What was built**

Complete database layer matching `03_TECHNICAL_REQUIREMENTS.md` §6–§11. Schema, RLS, seed, indexes, and TypeScript types. No app code touched — `lib/mock/*` still drives every page.

- 21 tables (`profiles`, `roles`, `user_roles`, `surahs`, `ayahs`, `segments`, `translation_versions`, `translation_current`, `review_comments`, `approvals`, `glossary_terms`, `glossary_usage`, `ai_suggestions`, `discussion_notes`, `discussion_links`, `calendar_events`, `milestones`, `exports`, `audit_logs`, `settings`, `attachments`).
- CHECK constraints encoding every allowed-value enum from the spec.
- Append-only `translation_versions`: a `before update` trigger raises an exception on any attempt to change the text/version_number/segment_id/source_type/created_by/created_at; combined with no RLS update/delete policies, history cannot be rewritten by app code or service role through normal channels.
- Append-only `audit_logs`: no insert/update/delete policies → only service role writes.
- `auth_has_role(text[])` security-definer helper for clean role checks in policies.
- RLS policies for all 21 tables matching the §7.2 permission matrix.
- Seed: 4 roles + 9 default settings.
- Indexes: foreign keys + status/priority/due_date filters + `pg_trgm` GIN index on Arabic source.
- Hand-authored `types/database.ts` that mirrors the `supabase gen types` output shape; ready to be swapped without app-code changes.
- `supabase/README.md` documenting migration order, three apply options, regeneration command, six schema invariants, roles model.

**Files changed**

- `supabase/migrations/0001_init.sql` *(new)*
- `supabase/migrations/0002_rls.sql` *(new)*
- `supabase/migrations/0003_seed.sql` *(new)*
- `supabase/migrations/0004_indexes.sql` *(new)*
- `supabase/README.md` *(new)*
- `types/database.ts` *(new)*

**Requirements referenced**

- `03_TECHNICAL_REQUIREMENTS.md` §6 (auth provider), §7 (permissions + locked-content rule), §8 (database system + table list), §9.1–§9.21 (table specs), §11 (RLS requirements).
- `AGENTS.md` §10 (status taxonomy — segment statuses cover the union of UI statuses).
- `01_BUSINESS_REQUIREMENTS.md` (sacred-text governance — translation history append-only, source text locked).
- `DATA_SOURCE_NOTES.md` (no real Qur'an data seeded).

**Known issues / not yet addressed**

- Schema is not yet pushed to a Supabase project — migrations live in-repo only. Applying requires either `supabase link` + `supabase db push`, `psql` against `SUPABASE_DB_URL`, or pasting into the dashboard SQL editor.
- `types/database.ts` is hand-authored; should be replaced with `supabase gen types typescript --project-id <ref> > types/database.ts` once a project ref exists.
- No Supabase client/server helpers exist yet (`lib/supabase/*.ts`). Next slice.
- App code still imports from `lib/mock/*`. No page reads from real data yet.

**Assumptions**

- All "allowed values" enums in the spec are encoded as `text` with CHECK constraints, not Postgres native enums. Trade-off: easier to extend without `ALTER TYPE` migrations; slightly larger storage; identical app-side handling via string-literal unions in `types/database.ts`. If a future migration prefers native enums, the CHECKs can be replaced 1:1.
- The append-only translation_versions trigger blocks changes to text + version_number + segment_id + source_type + created_by + created_at, but allows `is_current` / `translator_notes` / `change_reason` / `ai_confidence` to be updated. This matches typical workflows (set `is_current` when a new version is promoted; add notes after the fact). If even those need to be locked, tighten the trigger.
- RLS allows `text` columns where the spec used CHECK enums — service role bypasses all RLS, so AI route handlers and import scripts can write privileged rows that ordinary users cannot.
- ON DELETE behavior is RESTRICT or SET NULL on content tables; CASCADE only where the child has no historical value (e.g. `glossary_usage`, `discussion_links`). Translation history is never cascade-deleted.

**Build status**

`npm run build` still passes — these files don't enter the Next.js build graph yet. SQL is not lint-checked locally; first true validation will be when the migrations apply against a Supabase instance.

**Next recommended step**

Phase 2.2 — Supabase client/server helpers + auth wiring:
1. Add `@supabase/supabase-js` and `@supabase/ssr` to `package.json`.
2. `lib/supabase/server.ts` (server-only client, reads service role + auth cookies).
3. `lib/supabase/browser.ts` (client-side anon client).
4. `lib/supabase/middleware.ts` (cookie refresh middleware).
5. `middleware.ts` at repo root — route guarding for unauthenticated visitors.
6. `lib/auth/roles.ts` — server-side role check helper (uses `auth_has_role` RPC for symmetry with RLS).

After that, Phase 2.3 — pick one page (recommend `/surahs`) and take it end-to-end as a vertical slice.

---

## 2026-05-20 (evening) — Phase 1.1: Design-fidelity polish (Pass A + Pass B)

**Date:** 2026-05-20
**Phase:** Phase 1.1 — design-fidelity polish after the initial static UI.

**What was built**

Two-pass design-fidelity polish after a screen-by-screen audit of the Phase 1 implementation against the approved `/Design/*.png` references.

*Pass A — global polish:*
- Sidebar: switched to a `haiti-blue → haiti-navy` gradient (brighter Haitian-flag blue per design); replaced flat book icon with a gold radial-gradient disc + navy `BookOpen` glyph.
- Badge: added `variant: "soft" | "solid"` so designs that call for filled solid pills (e.g. Review Queue priority) render correctly.
- New `components/shared/avatar.tsx` — `Avatar` + `AvatarStack` (deterministic color hash, initials, ring overlap).
- New `components/shared/charts.tsx` — `Donut`, `DonutLegend`, `Sparkline`, `MiniBar`. Hand-rolled SVG, no new dependencies.

*Pass B — per-screen fixes:*
- Glossary: donut+legend for Category Overview; sparkline for Glossary Usage Impact; avatars in Recent Activity; Hidden tab count corrected (0 → 12).
- Discussion Notes: donuts for Type Breakdown / Decision Impact; AvatarStack on the Participants column; avatars on Featured Discussion participants + recent comments + Participation Overview.
- Calendar: lighter left-bar event pills; four missing bottom cards added (Upcoming Events / Milestone Progress / Calendar Legend / Quick Actions); Refresh + Filter buttons added to header.
- Approved Reader: Arabic column moved to LEFT, Creole to RIGHT (was reversed vs design); top badge replaced with a gold-disc seal.
- Surah Library: KPI labels fixed (Completed and In Progress were mapped to the wrong totals).
- AI Drafts: Include Options is now three real checkboxes; "drafts completed" footer expanded into a full-width green banner.
- Admin: Platform Performance card added; count pills on Platform Configuration cards; Danger Zone tinted red; unnecessary `dangerouslySetInnerHTML` removed.
- Review Queue: priority pills switched to `variant="solid"`.

**Files changed**

- `components/shell/sidebar.tsx`
- `components/ui/badge.tsx`
- `components/shared/avatar.tsx` *(new)*
- `components/shared/charts.tsx` *(new)*
- `app/(app)/glossary/page.tsx`
- `app/(app)/discussion-notes/page.tsx`
- `app/(app)/calendar/page.tsx`
- `app/(app)/approved/[surahId]/page.tsx`
- `app/(app)/surahs/page.tsx`
- `app/(app)/ai-drafts/page.tsx`
- `app/(app)/admin/page.tsx`
- `app/(app)/review-queue/page.tsx`

**Requirements referenced**

- `AGENTS.md` §10 (status taxonomy / colors), §12.1 (Phase 1 static UI fidelity rule).
- `01_BUSINESS_REQUIREMENTS.md` (sacred-text governance, gold/green for approved-and-locked states).
- `03_TECHNICAL_REQUIREMENTS.md` (Next.js + Tailwind + shadcn-style components; no new heavy chart deps).

**Design images referenced** — all 13: `Design/1. Dashboard.png` through `Design/13. Mobile view.png`. Per-screen citations in the CHANGELOG entry above.

**Known issues / not yet addressed** (candidate Pass C)

- Surah Library table-view toggle is still decorative (needs client state).
- Version History diff is line-level; the design shows inline word-level highlights.
- Surah Review Workspace columns are equal-width; design center column is wider (~2-4-2 vs current 1-1-1).
- Exports Step-1 option cards lack icons; "Export Categories" card is not implemented.
- Mobile Reviewer header lacks the gold logo glyph; bottom tab bar lacks the raised "Review Queue" FAB.

**Assumptions**

- Solid badge variant is the right default for priority chips (Review Queue) and the gold-disc seal is the right pattern for approved-and-locked headers; both are reversible if visual review disagrees.
- Hand-rolled SVG charts are preferred over importing `recharts` to keep the bundle small and the visual tone matched to the rest of the UI. If interactive tooltips become a requirement later, this can be revisited.
- Mock counts on Admin Platform Configuration cards (8 / 18 / 12 / …) are placeholders; real counts come in Phase 2.

**Build status**

`npm run build` passes cleanly. All 16 routes (14 static, 2 dynamic) prerender. First Load JS ~111 kB per route, unchanged from the initial Phase 1 build.

**Next recommended step**

Either (a) complete the workspace "mandatory wiring contract" from `apps/CLAUDE.md` — verify `start.sh` against the Forge Portal port, add `launcher.js` `PROJECTS` entry and `forges.js` card — or (b) begin Phase 2: Supabase schema, auth scaffolding, and replacing mock data with real data layer per `03_TECHNICAL_REQUIREMENTS.md`. (User selected "Commit + update docs" this turn; the wiring/Phase 2 decision is open for the next session.)

---

## 2026-05-20 — Phase 1: Static UI Implementation

### What was built

Phase 1 of the implementation per `AGENTS.md` §12 / `README.md` "Build Phases" — the static UI shell and all 13 approved pages, wired to mock data, matching the approved **Option 1 — Enterprise Blue Command Center** design direction.

### Stack

- **Next.js 15** (App Router, `app/` directory, React 18, TypeScript strict)
- **Tailwind CSS 3.4** with a custom token layer for the approved palette
- **shadcn-style components** (Button, Card, Badge, Input, Textarea, Separator, Progress) written inline rather than via the `shadcn` CLI — see DECISION_LOG entry for 2026-05-20
- **lucide-react** for icons
- **`@radix-ui/react-slot`** + **`class-variance-authority`** for the button primitive
- **Fonts:** Inter (Latin) + Amiri (Arabic) via `next/font/google`, exposed as `--font-inter` / `--font-amiri`

### Route map

| Route | Purpose | Design ref |
|---|---|---|
| `/` | Redirects to `/dashboard` | — |
| `/dashboard` | Command Center | `Design/1. Dashboard.png` |
| `/surahs` | Surah Library (grid + table) | `Design/2. Surah Library.png` |
| `/surahs/[surahId]` | Surah Review Workspace | `Design/3. Surah Review Workspace.png` |
| `/review-queue` | Review Queue (tabbed table) | `Design/4. Review Queue.png` |
| `/ai-drafts` | AI Drafts Workspace | `Design/5. AI Draft Workspace.png` |
| `/version-history` | Version Timeline + Diff View | `Design/6. Version History : Diff view.png` |
| `/approved` | Approved Sections list | (derived) |
| `/approved/[surahId]` | Approved Surah Reader View | `Design/7. Approved Surah Reader View.png` |
| `/glossary` | Glossary / Terminology Control | `Design/8. Glossary : Terminology Control.png` |
| `/discussion-notes` | Discussion Notes / Decision Log | `Design/9. Discussion Notes : Decision Log.png` |
| `/calendar` | Calendar / Milestones | `Design/10. Calendar : Milestone.png` |
| `/exports` | Exports wizard | `Design/11. Exports.png` |
| `/admin` | Admin / Settings | `Design/12. Admin : Settings.png` |
| `/m/review` | Mobile Reviewer View | `Design/13. Mobile view.png` |

### Files / directories created

```
app/
├── layout.tsx                   # Inter + Amiri fonts, html lang/dir
├── globals.css                  # Tailwind + design tokens + Arabic utility
├── page.tsx                     # → redirect to /dashboard
├── (app)/
│   ├── layout.tsx               # AppShell wrapper (sidebar + header)
│   ├── dashboard/page.tsx
│   ├── surahs/page.tsx
│   ├── surahs/[surahId]/page.tsx
│   ├── review-queue/page.tsx
│   ├── ai-drafts/page.tsx
│   ├── version-history/page.tsx
│   ├── approved/page.tsx
│   ├── approved/[surahId]/page.tsx
│   ├── glossary/page.tsx
│   ├── discussion-notes/page.tsx
│   ├── calendar/page.tsx
│   ├── exports/page.tsx
│   └── admin/page.tsx
├── m/
│   └── review/                  # mobile reviewer (no desktop chrome)
│       ├── layout.tsx
│       └── page.tsx
components/
├── shell/
│   ├── app-shell.tsx
│   ├── sidebar.tsx              # Deep-navy sidebar w/ Haitian-red strip
│   └── top-header.tsx
├── shared/
│   ├── page-header.tsx
│   ├── kpi-card.tsx             # Tone-mapped (blue/green/amber/red/purple/gold/ink)
│   ├── status-badge.tsx         # Maps the 10 statuses defined in AGENTS.md §10
│   └── section-card.tsx
└── ui/
    ├── badge.tsx
    ├── button.tsx
    ├── card.tsx
    ├── input.tsx
    ├── progress.tsx
    ├── separator.tsx
    └── textarea.tsx
lib/
├── utils.ts                     # cn() helper (clsx + tailwind-merge)
└── mock/
    ├── surahs.ts                # 12 surahs + Al-Fatihah ayahs + project totals
    ├── activity.ts              # Recent activity, milestones, queue snapshot
    ├── glossary.ts              # 15 glossary terms + totals
    ├── discussions.ts           # 6 discussions + totals
    ├── milestones.ts            # Calendar events for May 2026 + totals
    ├── versions.ts              # Al-Fatihah ayah 2 version history + diff
    └── exports.ts               # Recent exports + totals
tailwind.config.ts               # haiti.{blue,navy,red}, approval/warning/gold, fonts
next.config.mjs
postcss.config.mjs
tsconfig.json
package.json
start.sh                         # Forge Portal launcher entry
```

### Requirements referenced

- `AGENTS.md` §2 (visual direction), §4 (design matching), §5 (page list), §6 (tokens), §10 (statuses), §12 (phasing), §13 (component structure), §18 (fidelity rules), §19 (responsive), §26 (MVP acceptance).
- `01_BUSINESS_REQUIREMENTS.md` — sacred-text governance, approval workflow.
- `02_FUNCTIONAL_REQUIREMENTS.md` — per-page behavior referenced for KPI placement, queue tabs, glossary status set, version timeline ordering.
- `03_TECHNICAL_REQUIREMENTS.md` — Next.js / Tailwind / shadcn / Supabase stack direction.
- `README.md` — required reading order and MVP acceptance criteria.
- `apps/CLAUDE.md` — kebab-case naming, default Next.js stack, Forge Portal wiring contract.

### Design fidelity notes

The build matches the approved Enterprise Blue Command Center direction:

- Deep navy sidebar (`#001B5E`) with Haitian-red 6px strip at the bottom.
- White workspace on `#F7F9FC` background.
- Approval green / warning amber / red / gold accents applied only where the approved screens use them.
- KPI strip pattern (icon tile + label + large tabular number) reused across all 13 screens.
- Status badges follow the exact mapping in `AGENTS.md` §10 (gray / blue / amber / red / purple / green / gold).
- Arabic text uses Amiri, large size, RTL direction, line-height 2.1.
- Card pattern: `rounded-xl border border-line shadow-card` consistent everywhere.

Minor compromises (will be revisited in design-review pass):

- The glossary "usage trend" sparkline is currently a static placeholder div — the approved design shows a sparkline; charting library not added in Phase 1.
- The exports "preview" panel shows a summary band instead of a full sample preview pane.
- The calendar uses a 6-row May-2026 month grid; not all 12 events visible per cell (truncates to 3 with overflow indicator omitted).
- Admin "Platform Configuration" card icons use a single tone (blue tile) rather than per-card tone variation shown in the screenshot.

### Sacred-text governance

- Arabic source text is rendered via mock data only; **no production source data is wired**. `standard1-quran.pdf` is git-ignored and explicitly flagged in `DATA_SOURCE_NOTES.md` as not-yet-validated.
- The Reviewer Final Translation field is a textarea component that does **not** persist (no backend yet). Per `AGENTS.md` §9, version creation is not bypassed — it just isn't implemented yet because Phase 1 is UI-only.
- AI Drafts page shows AI-generated suggestions with confidence + flags but never offers an "approve" path; only "Send to Review Queue" → human review.
- Approved Surah Reader is decorated with a `FINAL · APPROVED` lock banner; an admin-unlock affordance is not present (correct — admin-unlock UI belongs in Phase 6 hardening).

### Known issues / gaps

- No persistence. All state is mock data; no Supabase, no auth, no API routes.
- No real AI integration. AI Drafts page shows static mocked drafts/flags.
- No diff engine. Version diff is a hardcoded before/after pair.
- No real export generation. The wizard preview button is non-functional.
- Mobile Reviewer View is its own standalone screen at `/m/review`; the desktop AppShell is not yet made responsive (sidebar is `hidden lg:flex`, but no hamburger drawer exists below `lg`). Phase 2 should add the drawer.
- The folder `Design/` is checked into the repo (designs are part of the source of truth). The README's recommended `/designs` lowercase path is preserved by the existing capitalization.

### How to preview locally

```bash
cd ~/projects/apps/quran-creole-translation-platform
npm install
npm run dev
# open http://localhost:3000
```

Or use the launcher:

```bash
./start.sh
```

Pages worth checking first:

1. `/dashboard` — top-level greeting + KPI strip + progress card + queue snapshot
2. `/surahs` — grid view of 12 surahs with status badges and progress bars
3. `/surahs/1` — Surah Review Workspace (most complex screen)
4. `/approved/1` — Reader view of approved Al-Fatihah, Arabic + Creole side by side
5. `/m/review` — Mobile Reviewer View (open in a phone-sized viewport)

### Next recommended steps (Phase 2 — Supabase Backend)

Per `AGENTS.md` §12.2:

1. Pause and request user review of the visual fidelity for each of the 13 pages.
2. After visual sign-off, wire to GitHub remote `abdarrazzaq981/quran-creole-translation-platform` and add to Forge Portal (`launcher.js` PROJECTS + `forges.js` card).
3. Bootstrap Supabase: project, env keys, RLS-aware schema for the data-model concepts in `AGENTS.md` §11.
4. Replace `lib/mock/*` consumers with Supabase queries via Server Components.
5. Implement auth + role gates before introducing any write paths.

### Assumptions

- Next.js 15 + Tailwind 3 chosen over Next.js 16 + Tailwind 4 for ecosystem stability. The choice is captured in `DECISION_LOG.md`.
- The Surah Review Workspace uses Al-Fatihah ayah 2 as the focused ayah, mirroring the approved screenshot.
- Mobile Reviewer View uses Al-Baqarah 2:154 (the ayah shown in the approved design).
- Sample Haitian Creole strings are illustrative — clearly mock, not approved translation content.
- The `Design/` folder uses the file names as shipped (with colons in some filenames). They are referenced unchanged in this build.
