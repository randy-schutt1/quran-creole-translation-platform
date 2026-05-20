# DECISION LOG

**Project:** Haitian Creole Qur’an Meanings Translation Review Platform  
**Purpose:** Record key project decisions, the reasoning behind them, alternatives considered, and outcomes.  
**Format:** Keep newest decisions at the top or continue sequential numbering.  
**Rule:** Any major decision affecting scope, design, architecture, security, translation governance, AI behavior, or publication workflow must be recorded here.

---

## Decision 00X — Next.js 15 + Tailwind 3 for Phase 1 (vs Next.js 16 + Tailwind 4)

**Date:** 2026-05-20
**Decision Owner:** Phase 1 implementation agent (with user pre-approval of stack)
**Decision:** Scaffold the Phase 1 static UI with **Next.js 15.1** + **Tailwind CSS 3.4**, instead of Next.js 16 + Tailwind v4.

**Reason:**
- The `apps/CLAUDE.md` default stack mentions Next.js 16 + Cache Components, but Phase 1 is UI-only (no caching, no server actions, no database). Next.js 15 covers everything Phase 1 needs.
- Tailwind 3.4 is the most-tested pairing with shadcn-style component patterns and with the icon / class-variance-authority / radix ecosystem used here.
- Reduces surface area for upgrade-path surprises during the visual-fidelity review.
- Migration to Next.js 16 + Tailwind 4 is a localized, non-blocking change to be done at the start of Phase 2 (before introducing Cache Components and Supabase RSC fetches).

**Tradeoff:** Phase 2 will need a small upgrade step. Acceptable — Next.js 15 → 16 is documented and codemodded; Tailwind 3 → 4 requires a config rewrite but the design tokens are already centralized in `tailwind.config.ts`.

**Alternatives Considered:**
- Next.js 16 + Tailwind 4 from day one — more current but adds ecosystem risk for the visual review pass.
- Pure HTML/CSS prototypes — rejected; doesn't match the technical-requirements direction.

**Outcome:** Phase 1 compiles cleanly (`next build` green, 16 routes). All 13 approved screens render with the approved tokens.

---

## Decision 00Y — Write shadcn-style components inline (no `shadcn` CLI)

**Date:** 2026-05-20
**Decision Owner:** Phase 1 implementation agent
**Decision:** Author the small set of needed shadcn-style primitives (Button, Card, Badge, Input, Textarea, Separator, Progress) directly under `components/ui/` rather than running `npx shadcn init` and pulling them via the CLI.

**Reason:**
- The project folder already contained authoritative docs and a `Design/` directory before scaffolding; `shadcn init` expects a clean working state and an interactive prompt.
- The set of primitives needed for Phase 1 is small (~7 files, <250 lines total) and tuned to the approved Haitian palette, which would require post-CLI customization anyway.
- Inline authoring kept the design tokens (`haiti-blue`, `approval`, `gold`, etc.) consistent across primitives without rewriting CLI-generated CSS variables.

**Tradeoff:** Phase 2+ contributors who run `npx shadcn add <component>` will pull components configured against the default shadcn token system. Mitigation: keep the `tailwind.config.ts` tokens stable and document that new shadcn components must adopt the `haiti-*` / `approval` / `gold` token classes rather than `primary` / `accent` aliases. (Aliases for shadcn defaults are already wired in `tailwind.config.ts` for compatibility.)

**Alternatives Considered:**
- `npx shadcn init` then customize — equivalent end-state, more steps.
- Use a different headless library (Headless UI, Ariakit) — rejected; technical requirements call out shadcn.

**Outcome:** All 13 pages use the same primitives and match the approved design language consistently.

---

## Decision 001 — Build a Dedicated Translation Review Platform

**Date:** 2026-05-20  
**Decision Owner:** Abdar  
**Decision:** Build a dedicated internal platform for Arabic-to-Haitian-Creole Qur’an meanings translation review instead of relying only on Google Docs, spreadsheets, or manual document workflows.

**Reason:**  
The project requires structured surah/ayah/segment management, AI-assisted drafts, human scholarly review, approval tracking, version history, glossary control, audit logs, and export readiness. A document-only workflow would not provide enough traceability, governance, or long-term structure.

**Alternatives Considered:**
- Google Docs
- Microsoft Word
- Spreadsheet-only workflow
- Manual review through email/phone
- Public-facing website first

**Outcome:** Approved.

**Notes:**  
The platform should be treated as a sacred-text review and preservation workflow, not a casual translation editor.

---

## Decision 002 — Treat the Work as Translation of the Meanings of the Qur’an

**Date:** 2026-05-20  
**Decision Owner:** Abdar  
**Decision:** Frame the project as a Haitian Creole translation of the meanings of the Qur’an, not as “the Qur’an itself” in Haitian Creole.

**Reason:**  
The Arabic Qur’an remains the Qur’an. The Haitian Creole output is a translation/explanation of meanings. This distinction protects theological accuracy and should be reflected in the platform language, exports, and publication materials.

**Alternatives Considered:**
- Calling it simply “Qur’an Translation”
- Calling it “Haitian Creole Qur’an”
- Calling it “Qur’an Meanings Translation”

**Outcome:** Approved.

**Notes:**  
Recommended platform naming: **Haitian Creole Qur’an Meanings Translation Review Platform**.

---

## Decision 003 — AI May Assist but Must Not Approve

**Date:** 2026-05-20  
**Decision Owner:** Abdar  
**Decision:** AI can generate drafts, suggest revisions, review consistency, and flag issues, but AI must never approve, lock, or publish final translation text.

**Reason:**  
Final authority must remain with qualified human review. AI is a support tool, not a scholarly authority.

**Alternatives Considered:**
- Allowing AI to auto-approve low-risk segments
- Allowing AI to publish approved-looking translations
- Using AI as the primary translator without human review

**Outcome:** Approved.

**Notes:**  
Core governance chain:  
Arabic Source → AI Draft → Human Review → Version History → Approval → Final Lock → Export.

---

## Decision 004 — Use Segment-Level Review

**Date:** 2026-05-20  
**Decision Owner:** Abdar  
**Decision:** Break surahs into ayahs and optional meaning-based segments so the imam/reviewer can review manageable pieces.

**Reason:**  
Some ayahs are long and benefit from smaller meaning units. Segment-level review supports better readability, easier approvals, clearer version history, and more focused comments.

**Alternatives Considered:**
- Whole-surah review only
- Ayah-only review
- Paragraph-based review independent of ayah structure

**Outcome:** Approved.

**Notes:**  
Segmentation must not copy copyrighted segmentation from another translation. Use custom meaning-based segmentation.

---

## Decision 005 — Approved Visual Direction: Option 1 — Enterprise Blue Command Center

**Date:** 2026-05-20  
**Decision Owner:** Abdar  
**Decision:** Use **Option 1 — Enterprise Blue Command Center** as the approved visual direction for the entire platform.

**Reason:**  
Option 1 feels professional, enterprise-grade, calm, scholarly, and easier for the imam to navigate. It is better suited for long review sessions and internal workflow use than a highly decorative public-facing design.

**Alternatives Considered:**
- More decorative Haitian-themed design
- More public website-style design
- More colorful/expressive dashboard style

**Outcome:** Approved.

**Notes:**  
Design fidelity is non-negotiable. All pages should follow the approved deep Haitian-blue sidebar, white workspace, clean cards, red for revision/urgent states, and gold/green for approved/final states.

---

## Decision 006 — Design All Core Pages Before Coding

**Date:** 2026-05-20  
**Decision Owner:** Abdar  
**Decision:** Create approved design images for all major platform pages before generating the full build prompt or beginning coding.

**Reason:**  
The user wants the final app to match the approved screens closely. Creating the visual references first prevents the coding agent from inventing a different UI.

**Alternatives Considered:**
- Start coding immediately from text requirements
- Design only the dashboard and let the builder infer the rest
- Use a generic SaaS template

**Outcome:** Approved.

**Notes:**  
Approved design pages include:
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

---

## Decision 007 — Maintain Separate Business, Functional, and Technical Requirements

**Date:** 2026-05-20  
**Decision Owner:** Abdar  
**Decision:** Maintain three separate requirements documents:
- `01_BUSINESS_REQUIREMENTS.md`
- `02_FUNCTIONAL_REQUIREMENTS.md`
- `03_TECHNICAL_REQUIREMENTS.md`

**Reason:**  
Each document serves a different purpose:
- Business requirements define why the platform exists and what outcomes matter.
- Functional requirements define what the platform must do screen by screen and workflow by workflow.
- Technical requirements define how the platform should be built.

**Alternatives Considered:**
- Business requirements only
- Business + technical only
- One large mega prompt file

**Outcome:** Approved.

**Notes:**  
This structure helps Codex, Claude Code, ChatGPT, and other tools read the project clearly.

---

## Decision 008 — Use an Agnostic AGENTS.md File

**Date:** 2026-05-20  
**Decision Owner:** Abdar  
**Decision:** Create `AGENTS.md` as an AI-agent-agnostic operating file for the project folder.

**Reason:**  
The user wants the folder to work across Codex, Claude Code, ChatGPT, Antigravity, Cursor, or other coding agents. `AGENTS.md` gives every agent the same build instructions, source-of-truth hierarchy, design fidelity rules, and implementation expectations.

**Alternatives Considered:**
- Claude-only instructions
- Codex-only prompt
- README-only instruction file
- No agent instruction file

**Outcome:** Approved.

**Notes:**  
`AGENTS.md` instructs agents to read requirements first, inspect design images, preserve the approved visual identity, and document changes.

---

## Decision 009 — Recommended Technical Stack

**Date:** 2026-05-20  
**Decision Owner:** Abdar  
**Decision:** Use the following recommended stack:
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

**Reason:**  
This stack balances speed, maintainability, structured relational data, authentication, AI integration, deployment simplicity, and long-term scalability.

**Alternatives Considered:**
- Plain HTML/CSS/JavaScript
- WordPress
- Google Docs only
- No-code tools
- Firebase-only architecture

**Outcome:** Approved as recommended direction.

**Notes:**  
Do not switch stacks without explicit approval.

---

## Decision 010 — Build Phase 1 as Static UI First

**Date:** 2026-05-20  
**Decision Owner:** Abdar  
**Decision:** Start development with Phase 1: static UI implementation using mock/sample data, based on the approved designs.

**Reason:**  
The most immediate risk is visual/design drift. Building UI first ensures the app looks like the approved designs before backend complexity is added.

**Alternatives Considered:**
- Backend/database first
- AI integration first
- Build everything at once
- Public reader first

**Outcome:** Approved.

**Notes:**  
Backend, authentication, database schema, AI integration, and export generation should follow after UI fidelity is confirmed.

---

## Decision 011 — Use GitHub and Vercel for Version Control and Deployment

**Date:** 2026-05-20  
**Decision Owner:** Abdar  
**Decision:** Use GitHub for source control and Vercel for deployment as the project matures.

**Reason:**  
GitHub provides version control and change traceability. Vercel provides a simple deployment path for Next.js applications.

**Alternatives Considered:**
- Local-only development
- Manual file sharing
- Other hosting providers
- No formal version control

**Outcome:** Approved.

**Notes:**  
Repository should eventually include README, setup docs, requirements docs, design images, changelog, decision log, and build notes.

---

## Decision 012 — Create Separate CHANGELOG and DECISION_LOG

**Date:** 2026-05-20  
**Decision Owner:** Abdar  
**Decision:** Create both `CHANGELOG.md` and `DECISION_LOG.md`.

**Reason:**  
The changelog tracks what changed. The decision log tracks why key decisions were made. Both are needed for long-term project traceability.

**Alternatives Considered:**
- Only using BUILD_NOTES.md
- Only using CHANGELOG.md
- Only relying on Git commit history

**Outcome:** Approved.

**Notes:**  
Future agents should update these files when meaningful project changes or decisions occur.

---

## Template for Future Decisions

## Decision XXX — Decision Title

**Date:** YYYY-MM-DD  
**Decision Owner:**  
**Decision:**  

**Reason:**  

**Alternatives Considered:**
- 

**Outcome:**  

**Notes:**  
- 
