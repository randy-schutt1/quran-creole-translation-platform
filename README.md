# Haitian Creole Qur’an Meanings Translation Review Platform

## Project Overview

This project is an internal web application for producing, reviewing, approving, preserving, and exporting a Haitian Creole translation of the meanings of the Qur’an.

The platform is designed to support a disciplined translation workflow between Abdar and qualified human reviewers, including an imam/reviewer, while using AI only as an assistant for drafting, checking, and suggestion generation.

This is not a generic translation app.  
This is not a public marketing website.  
This is not a casual document editor.

This is a sacred-text review and approval platform built for accuracy, traceability, review discipline, and long-term preservation.

---

## Core Mission

The mission of this platform is to help produce a Haitian Creole translation of the meanings of the Qur’an through a structured workflow:

```text
Arabic Source → AI Draft → Human Review → Version History → Approval → Final Lock → Export
```

The Arabic Qur’an remains the Qur’an.  
The Haitian Creole output is a translation of the meanings.

AI may assist, but qualified human review remains authoritative.

---

## Approved Visual Direction

The approved design direction is:

```text
Option 1 — Enterprise Blue Command Center
```

This means the platform must visually follow:

- Deep Haitian-blue sidebar
- Clean white main workspace
- Professional enterprise dashboard layout
- Haitian red accents only for urgent/revision states
- Gold/green accents only for approved/final states
- Clean typography
- Large readable Arabic text
- Simple reviewer workflow
- Minimal clutter
- Calm scholarly tone
- Mobile-friendly reviewer experience

The approved design screenshots in the project folder are the source of visual truth.

Do not replace the approved design with a generic SaaS template.

---

## Required Reading Order for AI Agents

Before writing code, editing files, generating components, or changing architecture, read these files in order:

```text
AGENTS.md
01_BUSINESS_REQUIREMENTS.md
02_FUNCTIONAL_REQUIREMENTS.md
03_TECHNICAL_REQUIREMENTS.md
CHANGELOG.md
DECISION_LOG.md
DATA_SOURCE_NOTES.md, if present
```

Then inspect the `/designs` folder.

The requirements and approved design images must guide the build.

---

## Project Files

Recommended root folder structure:

```text
/
├── AGENTS.md
├── README.md
├── CHANGELOG.md
├── DECISION_LOG.md
├── DATA_SOURCE_NOTES.md
├── .env.example
│
├── 01_BUSINESS_REQUIREMENTS.md
├── 02_FUNCTIONAL_REQUIREMENTS.md
├── 03_TECHNICAL_REQUIREMENTS.md
│
├── /designs
│   ├── dashboard.png
│   ├── surah-library.png
│   ├── surah-review-workspace.png
│   ├── review-queue.png
│   ├── ai-drafts-workspace.png
│   ├── version-history-diff-view.png
│   ├── approved-surah-reader-view.png
│   ├── glossary-terminology-control.png
│   ├── discussion-notes-decision-log.png
│   ├── calendar-milestones.png
│   ├── exports.png
│   ├── admin-settings.png
│   └── mobile-reviewer-view.png
│
└── /app
    └── future application code
```

File names may vary slightly, but the intent should remain the same.

---

## Requirements Documents

### `01_BUSINESS_REQUIREMENTS.md`

Defines:

- Product purpose
- Users and roles
- Business objectives
- Success outcomes
- Platform scope
- Sacred-text governance principles
- High-level workflows

### `02_FUNCTIONAL_REQUIREMENTS.md`

Defines:

- Page-by-page functionality
- Workflow behavior
- Buttons/actions
- Review states
- Versioning behavior
- Approval behavior
- Export behavior
- Mobile reviewer behavior

### `03_TECHNICAL_REQUIREMENTS.md`

Defines:

- Recommended technology stack
- Architecture
- Database schema
- Auth and authorization
- AI integration
- API routes
- Security requirements
- Export system
- Deployment direction
- Testing expectations

### `AGENTS.md`

Defines:

- How AI coding agents must operate
- Required reading order
- Design fidelity rules
- Implementation phases
- Sacred-text restrictions
- Build documentation expectations

### `CHANGELOG.md`

Tracks what changed in the project over time.

### `DECISION_LOG.md`

Tracks why key project decisions were made.

---

## Approved Pages

The application should include the following approved pages:

```text
Dashboard / Command Center
Surah Library
Surah Review Workspace
Review Queue
AI Drafts Workspace
Version History / Diff View
Approved Surah Reader View
Glossary / Terminology Control
Discussion Notes / Decision Log
Calendar / Milestones
Exports
Admin / Settings
Mobile Reviewer View
```

Recommended routes:

```text
/dashboard
/surahs
/surahs/[surahId]
/review-queue
/ai-drafts
/version-history
/approved
/approved/[surahId]
/glossary
/discussion-notes
/calendar
/exports
/admin
```

---

## Recommended Technical Stack

Use this stack unless explicitly changed by the project owner:

```text
Frontend/App Framework: Next.js
UI Library: React
Language: TypeScript
Styling: Tailwind CSS
Component System: shadcn/ui
Backend: Supabase
Database: PostgreSQL
Auth: Supabase Auth
Storage: Supabase Storage
AI: OpenAI API and/or OpenRouter API
Hosting: Vercel
Version Control: GitHub
```

---

## Sacred-Text Governance Rules

These rules are non-negotiable.

### Arabic Source Text

- Arabic Qur’an source text must be protected.
- Arabic text must not be casually editable.
- Do not fabricate Qur’an text.
- Use verified source data.
- Any source correction must be admin-only and audit-logged.

### AI Role

AI may:

- Generate Haitian Creole drafts
- Suggest alternative wording
- Review consistency
- Flag possible omissions/additions
- Suggest glossary terms
- Provide notes for human review

AI must not:

- Approve translations
- Lock final text
- Publish final text
- Override reviewer edits
- Change Arabic source text
- Replace human judgment

### Human Review

Qualified human review is authoritative.

Final approval must belong to a human reviewer/imam or approved review process.

---

## Build Phases

### Phase 1 — Static UI Implementation

Build approved screens with mock/sample data.

Goal: faithfully recreate the approved UI designs.

Do not begin with backend complexity before the UI is visually aligned.

### Phase 2 — Supabase Backend

Implement:

- Database schema
- Auth
- Profiles and roles
- Surahs/ayahs/segments
- Translation versions
- Approvals
- Comments
- Glossary
- Audit logs

### Phase 3 — Core Review Workflow

Implement:

- Open surah
- View Arabic
- View AI draft
- Edit Haitian Creole
- Save new version
- Add comments
- Approve
- Needs revision
- Reject
- View diff
- View approved reader

### Phase 4 — AI Integration

Implement:

- Generate draft
- Regenerate segment
- AI review
- Glossary consistency checks
- Store AI suggestions

### Phase 5 — Export System

Implement:

- PDF export
- DOCX export
- CSV export
- JSON export
- Export history

### Phase 6 — Admin Hardening

Implement:

- User management
- Role management
- Settings
- Audit logs
- Lock/unlock flow
- Backups
- Security hardening

---

## MVP Acceptance Criteria

The MVP is acceptable when:

1. The UI matches the approved Option 1 visual direction.
2. All approved pages exist.
3. Sidebar navigation works.
4. Surah Library exists.
5. Surah Review Workspace exists.
6. Review Queue exists.
7. AI Drafts Workspace exists.
8. Version History / Diff View exists.
9. Approved Surah Reader View exists.
10. Glossary / Terminology Control exists.
11. Discussion Notes / Decision Log exists.
12. Calendar / Milestones exists.
13. Exports page exists.
14. Admin / Settings exists.
15. Mobile Reviewer View exists.
16. Arabic text displays correctly.
17. Haitian Creole text displays clearly.
18. Translation versioning is represented.
19. Approval flow is represented.
20. Locked/final state is represented.
21. The build does not visually drift from the approved designs.

---

## Environment Variables

Create a `.env.example` file with:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENAI_API_KEY=
OPENROUTER_API_KEY=
ANTHROPIC_API_KEY=
EXPORT_SIGNING_SECRET=
```

Never commit real secrets.

Only `NEXT_PUBLIC_*` variables may be exposed to the browser.

---

## Development Commands

Once the application is scaffolded, the project should support:

```bash
npm install
npm run dev
npm run build
npm run lint
npm run test
```

Update this README with exact commands once the repository is initialized.

---

## GitHub and Deployment

The project should eventually use:

```text
GitHub = source control and version history
Vercel = deployment for Next.js app
Supabase = backend/database/auth/storage
```

Recommended environments:

```text
local
preview
production
```

---

## Documentation Expectations

Maintain these files as the project evolves:

```text
README.md
AGENTS.md
CHANGELOG.md
DECISION_LOG.md
BUILD_NOTES.md
SETUP.md
DATABASE_SCHEMA.md
AI_PROMPTS.md
DEPLOYMENT.md
SECURITY.md
EXPORTS.md
USER_ROLES.md
```

At minimum, every meaningful build step should update:

```text
BUILD_NOTES.md
CHANGELOG.md
DECISION_LOG.md, if a major decision was made
```

---

## Build Notes Requirement

Create or maintain:

```text
BUILD_NOTES.md
```

Each coding agent should document:

- What was changed
- Why it was changed
- Files modified
- Requirements referenced
- Design image referenced
- Known issues
- Next recommended step

---

## Agent Instructions Summary

Any AI coding agent working in this folder must:

1. Read `AGENTS.md`.
2. Read the business, functional, and technical requirements.
3. Inspect the design images.
4. Follow the approved visual direction exactly.
5. Build in phases.
6. Preserve sacred-text governance.
7. Preserve human approval authority.
8. Preserve version history and auditability.
9. Document changes.
10. Avoid improvising product identity, layout, or stack.

---

## Current Recommended First Build Prompt

Use this when starting the coding agent:

```md
You are working inside the project folder for the Haitian Creole Qur’an Meanings Translation Review Platform.

Before writing any code, read:

1. AGENTS.md
2. 01_BUSINESS_REQUIREMENTS.md
3. 02_FUNCTIONAL_REQUIREMENTS.md
4. 03_TECHNICAL_REQUIREMENTS.md
5. CHANGELOG.md
6. DECISION_LOG.md

Then inspect the /designs folder.

The approved visual direction is Option 1 — Enterprise Blue Command Center.

Start with Phase 1 only: build the static UI implementation using mock data for all approved pages. Match the approved design screenshots as closely as possible. Do not invent a new visual style. Do not implement full backend yet unless needed for scaffolding.

After completing Phase 1, update BUILD_NOTES.md and CHANGELOG.md with what was built, files changed, requirements satisfied, design references used, assumptions, and next steps.
```

---

## Final Reminder

This platform exists to support a serious amanah.

Build with restraint.

The goal is not feature bloat.  
The goal is accuracy, traceability, review discipline, design fidelity, and long-term maintainability.

