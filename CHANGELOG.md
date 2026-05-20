# CHANGELOG

**Project:** Haitian Creole Qur’an Meanings Translation Review Platform  
**Purpose:** Track all meaningful changes to the project files, requirements, designs, architecture, and implementation over time.  
**Format:** Keep newest entries at the top.  
**Change Types:** Added, Changed, Fixed, Removed, Deferred, Notes.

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
