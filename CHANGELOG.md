# CHANGELOG

**Project:** Haitian Creole Qur’an Meanings Translation Review Platform  
**Purpose:** Track all meaningful changes to the project files, requirements, designs, architecture, and implementation over time.  
**Format:** Keep newest entries at the top.  
**Change Types:** Added, Changed, Fixed, Removed, Deferred, Notes.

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
