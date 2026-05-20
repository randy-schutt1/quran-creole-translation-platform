# BUILD_NOTES

**Project:** Haitian Creole Qur'an Meanings Translation Review Platform

Build log for AI coding agents. Newest entries first. Each entry should let the next agent pick up cold.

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
