> **Original build spec (2026-05-20), moved here from the repo-root `AGENTS.md` on 2026-09-30.**
> Superseded for day-to-day work by the root [`AGENTS.md`](../AGENTS.md); keep this for design-fidelity and requirements reference.

# AGENTS.md  
# Haitian Creole Qur’an Meanings Translation Review Platform

**Purpose:** This file instructs any AI coding agent, builder, assistant, or automation tool how to operate inside this project folder.  
**Applies To:** Codex, Claude Code, ChatGPT, Cursor, Antigravity, Windsurf, Replit Agent, or any other AI-assisted development environment.  
**Project Type:** Internal web application for Qur’an meanings translation review, approval, versioning, and export.  
**Primary Standard:** Build exactly from the approved requirements and approved UI designs. Do not visually improvise.

---

## 1. Project Mission

This project is a secure internal platform for producing, reviewing, approving, preserving, and exporting a Haitian Creole translation of the meanings of the Qur’an.

The platform must support:

- Arabic Qur’an source text
- Haitian Creole AI draft generation
- Human scholarly review
- Reviewer edits
- Approval workflow
- Version history and diff tracking
- Glossary and terminology governance
- Discussion notes and decision logs
- Calendar milestones
- Export generation
- Admin controls
- Mobile reviewer workflow

This is not a generic translation app.  
This is not a marketing website.  
This is not a casual content editor.

This is a sacred-text review workflow platform. Treat accuracy, restraint, traceability, and preservation as first-class requirements.

---

## 2. Non-Negotiable Build Principle

The approved design must be followed exactly.

The platform must use the visual direction:

```text
Option 1 — Enterprise Blue Command Center
```

This means:

- Deep Haitian blue sidebar
- Clean white main workspace
- Professional enterprise dashboard layout
- Haitian red accents only for urgent or revision states
- Gold/green accents only for approved, locked, or final states
- Clear typography
- Large readable Arabic text
- Clean reviewer workflow
- Minimal clutter
- Calm scholarly feel
- Mobile-friendly reviewer flow

Do not redesign the product.  
Do not change the visual identity.  
Do not replace the layout with a different theme.  
Do not introduce a new color system.  
Do not make it look like a generic SaaS template.

Use the approved design screenshots as the source of visual truth.

---

## 3. Required Source Files to Read First

Before writing code, editing code, generating components, creating schemas, or making implementation decisions, read the following files in this order:

```text
01_BUSINESS_REQUIREMENTS.md
02_FUNCTIONAL_REQUIREMENTS.md
03_TECHNICAL_REQUIREMENTS.md
AGENTS.md
```

If file names differ slightly, locate the equivalent files by title:

```text
Business Requirements
Functional Requirements
Technical Requirements
AGENTS.md
```

The requirements documents are authoritative.

If a design image and a requirement seem to conflict:

1. Preserve the business/functional intent.
2. Preserve the approved visual direction.
3. Choose the least destructive implementation.
4. Document the tradeoff in the build notes.

---

## 4. Approved Design References

The project folder contains approved UI design images. Their names may include the following:

```text
dashboard
surah library
surah review workspace
review queue
ai drafts workspace
version history diff view
approved surah reader view
glossary terminology control
discussion notes decision log
calendar milestones
exports
admin settings
mobile reviewer view
```

Treat these images as approved references.

### Design Matching Rules

For every page:

- Match layout structure.
- Match visual hierarchy.
- Match spacing style.
- Match sidebar placement.
- Match card-based structure.
- Match color usage.
- Match professional tone.
- Match page intent.
- Match key UI sections.
- Match buttons, filters, tables, cards, and status areas as closely as possible.

Do not create a different design unless explicitly instructed by the project owner.

---

## 5. Page Build List

Build the application around the approved page set:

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

Recommended app routes:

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

## 6. Visual Identity Requirements

Use the following design tokens unless the project owner provides a final design system file.

```text
Primary Blue: #00209F
Deep Navy: #001B5E
Haitian Red: #D21034
Approval Green: #15803D
Warning Orange: #D97706
Gold: #D4AF37
Background: #F7F9FC
Card: #FFFFFF
Primary Text: #0F172A
Secondary Text: #475569
Border: #E2E8F0
```

### Status Color Rules

```text
Not Started = Gray
AI Drafted = Blue
Awaiting Review = Orange
In Review = Blue
Needs Revision = Red
Needs Discussion = Purple
Approved = Green
Final Locked = Gold
Published = Deep Blue / Gold
```

### Typography

Use clean modern typography for English/Haitian Creole text.

Recommended:

```text
Inter
Geist
System UI
```

Use a readable Arabic font for Arabic text.

Recommended:

```text
Amiri
Noto Naskh Arabic
Scheherazade New
```

Arabic text must be:

- Right-to-left
- Large enough for comfortable reading
- Visually respected
- Not compressed into small table cells when in reader/review mode

---

## 7. Technical Stack Direction

Use the stack defined in the technical requirements unless explicitly changed.

Recommended stack:

```text
Next.js
React
TypeScript
Tailwind CSS
shadcn/ui
Supabase
PostgreSQL
Supabase Auth
Supabase Storage
OpenAI/OpenRouter API
Vercel
GitHub
```

Do not switch to a different stack without explicit approval.

Avoid:

- Plain HTML-only build
- WordPress
- No-code-only implementation
- Unstructured Firebase-only document design unless explicitly approved
- Visual-only prototype with no path to real backend

---

## 8. Sacred Text Governance Rules

This platform deals with the meanings of the Qur’an. Follow these rules strictly.

### 8.1 Arabic Source Text

- Arabic Qur’an source text must be protected.
- Arabic source text must not be casually editable.
- Any future Arabic source correction must be admin-only and audit-logged.
- Do not fabricate Qur’an text.
- Use reliable imported source data.

### 8.2 AI Role

AI may:

- Generate draft Haitian Creole translations
- Suggest alternative wording
- Flag possible glossary inconsistencies
- Flag possible omissions/additions
- Provide reviewer notes
- Suggest terminology issues

AI must not:

- Approve translations
- Lock final content
- Publish final text
- Override imam/reviewer edits
- Change Arabic source text
- Silently replace human-approved text

### 8.3 Human Approval

Final authority belongs to qualified human review.

The system must preserve this flow:

```text
Arabic Source → AI Draft → Human Review → Version History → Approval → Final Lock → Export
```

---

## 9. Versioning Rules

Never overwrite meaningful translation history.

Every meaningful edit must create a new version.

Required behavior:

- AI draft creates a version.
- Human edit creates a version.
- Imported translation creates a version.
- Restored old version creates a new version.
- Approval links to a specific version.
- Diff view compares versions.
- Locked content cannot be edited without unlock.

Do not implement translation editing as a simple single mutable text field without version records.

---

## 10. Approval and Locking Rules

Segments and surahs must support status transitions.

Segment statuses:

```text
not_started
ai_drafted
awaiting_review
in_review
needs_revision
needs_discussion
approved
approved_pending_lock
final_locked
published
```

Surah statuses:

```text
not_started
ai_drafted
in_review
needs_revision
approved
final_locked
published
```

Final locked content requires:

- Admin unlock to edit
- Unlock reason
- Audit log
- Reapproval before final lock again

---

## 11. Required Data Model Concepts

At minimum, the implementation must account for:

```text
users / profiles
roles
surahs
ayahs
segments
translation_versions
current_translation
review_comments
approvals
glossary_terms
glossary_usage
ai_suggestions
discussion_notes
calendar_events
milestones
exports
audit_logs
settings
attachments
```

Use the technical requirements file as the source of truth for database schema.

Do not simplify the data model in a way that breaks:

- Version history
- Approvals
- Glossary control
- Auditability
- Export readiness
- Reviewer workflow

---

## 12. Implementation Phasing

Build in controlled phases.

### Phase 1 — Static UI From Approved Designs

Goal: match the approved screenshots with mock/sample data.

Build:

```text
Dashboard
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

Do not start backend complexity before the UI shell and design direction are stable.

### Phase 2 — Data Model and Supabase

Implement:

```text
Supabase project connection
Auth
Profiles
Roles
Surahs
Ayahs
Segments
Translation versions
Comments
Approvals
Glossary
Audit logs
Seed data
```

### Phase 3 — Core Review Workflow

Implement:

```text
Open surah
View Arabic
View AI draft
Edit Haitian Creole
Save new version
Add comments
Approve
Needs revision
Reject
View diff
View approved reader
```

### Phase 4 — AI Integration

Implement:

```text
Generate draft
Regenerate segment
Review uploaded translation
Check glossary consistency
Store AI suggestions
Send to review queue
```

### Phase 5 — Exports

Implement:

```text
Export approved surah
Export selected surahs
Export glossary
Export CSV/JSON
Export PDF/DOCX if feasible
Record export history
```

### Phase 6 — Admin Hardening

Implement:

```text
User management
Role management
Settings
Audit log viewer
Lock/unlock workflow
Backups
Security hardening
```

---

## 13. Frontend Implementation Standards

### 13.1 Component Structure

Use reusable components.

Required component categories:

```text
Layout
Navigation
Dashboard
Surah
Review
Versioning
Glossary
Calendar
Exports
Admin
Mobile
Shared UI
```

Recommended components:

```text
AppShell
Sidebar
TopHeader
PageHeader
KpiCard
StatusBadge
ProgressBar
DataTable
SearchInput
FilterDropdown
ArabicTextBlock
TranslationEditor
AIDraftCard
ReviewActionButtons
DiffViewer
ApprovalStamp
GlossaryTable
DecisionLogTable
MilestoneCalendar
ExportPanel
AdminSettingsCard
MobileReviewCard
```

### 13.2 shadcn/ui Usage

Use shadcn/ui components for:

```text
Button
Card
Badge
Dialog
Dropdown
Tabs
Table
Input
Textarea
Select
Toast
Sheet
Popover
Calendar
```

Customize them to match the approved design.

Do not leave default shadcn styling if it visually conflicts with the approved design.

---

## 14. Backend Implementation Standards

### 14.1 Supabase

Use Supabase for:

```text
Database
Authentication
Storage
RLS
Server-side privileged operations
```

### 14.2 API Layer

Use Next.js API routes or server actions for:

```text
AI calls
Export generation
Admin operations
Role changes
Locked content operations
Import processing
```

### 14.3 Server-Side Only Secrets

Never expose these to the browser:

```text
SUPABASE_SERVICE_ROLE_KEY
OPENAI_API_KEY
OPENROUTER_API_KEY
ANTHROPIC_API_KEY
EXPORT_SIGNING_SECRET
```

Only variables prefixed with `NEXT_PUBLIC_` can be used client-side.

---

## 15. Required Environment Variables

Use a `.env.example` file with:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENAI_API_KEY=
OPENROUTER_API_KEY=
ANTHROPIC_API_KEY=
EXPORT_SIGNING_SECRET=
```

Do not commit real secrets.

---

## 16. AI Integration Standards

Create an internal AI service abstraction.

Do not scatter direct provider calls throughout the app.

Recommended files:

```text
lib/ai/provider.ts
lib/ai/openai.ts
lib/ai/openrouter.ts
lib/ai/prompts.ts
lib/ai/schemas.ts
```

AI outputs must be structured JSON where possible.

Store:

```text
provider
model
prompt_version
input_payload
output_payload
suggested_text
confidence
created_at
```

AI prompt files should be versioned.

Recommended:

```text
translation-draft-v1.md
translation-review-v1.md
glossary-check-v1.md
meaning-check-v1.md
readability-check-v1.md
theological-warning-v1.md
```

---

## 17. Quality Bar

The build must feel:

- Professional
- Calm
- Scholarly
- Enterprise-grade
- Easy for a non-technical imam
- Durable
- Traceable
- Respectful of sacred text

The build must not feel:

- Generic
- Flashy
- Distracting
- Toy-like
- Overly decorative
- Like a marketing landing page
- Like an unfinished prototype
- Like a random SaaS dashboard unrelated to Qur’an review

---

## 18. Design Fidelity Rules

When implementing a page from a design image:

1. Identify the matching approved image.
2. Recreate the layout structure first.
3. Recreate navigation/sidebar.
4. Recreate main cards/tables/forms.
5. Recreate statuses and badges.
6. Recreate spacing and hierarchy.
7. Recreate color use.
8. Recreate mobile responsiveness.
9. Only then wire to mock or real data.

Do not skip visual fidelity.

If exact pixel matching is not feasible, preserve the visual system and structure closely.

---

## 19. Responsive Design Rules

The platform must support:

```text
Desktop
Tablet
Mobile
```

Desktop is primary for admin/review work.

Mobile is primary for quick reviewer approval and comments.

Mobile reviewer view must prioritize:

```text
Arabic text
AI draft
Final translation editor
Comment box
Approve / Needs Revision buttons
Progress context
```

Avoid dense tables on mobile.

Convert tables to cards.

---

## 20. Accessibility Requirements

Implement basic accessibility:

- Keyboard navigability
- Visible focus states
- Labels on inputs
- ARIA labels for icon-only buttons
- Good contrast
- Do not rely only on color for status
- Readable font sizes
- RTL support for Arabic
- Text scaling where practical

---

## 21. Testing Expectations

At minimum, test or manually verify:

```text
Dashboard loads
Sidebar navigation works
Surah Library filters/search works
Surah Review Workspace displays Arabic and Haitian Creole fields
Saving translation creates version
Approval updates status
Needs revision updates status
Diff view shows changes
Approved Reader displays final approved text
Glossary add/edit works
Discussion note creation works
Calendar milestone display works
Export page creates export request
Admin settings page renders
Mobile reviewer view is usable
Permissions block unauthorized actions
Locked content cannot be edited directly
```

If automated testing is added, prioritize:

```text
Permission checks
Status transitions
Version creation
Diff generation
AI response parsing
Export payload creation
```

---

## 22. Documentation Requirements

Maintain or create these docs:

```text
README.md
SETUP.md
DATABASE_SCHEMA.md
AI_PROMPTS.md
DEPLOYMENT.md
SECURITY.md
EXPORTS.md
USER_ROLES.md
BUILD_NOTES.md
```

Update `BUILD_NOTES.md` whenever:

- A major implementation decision is made
- A tradeoff is chosen
- A requirement is deferred
- A design cannot be matched exactly
- A dependency is added
- A known limitation is introduced

---

## 23. Build Notes Requirement

Create or maintain:

```text
BUILD_NOTES.md
```

Every agent must document:

```text
What was changed
Why it was changed
Files modified
Requirements referenced
Design image referenced
Known issues
Next recommended step
```

This prevents future agents from losing context.

---

## 24. Do Not Do These Things

Do not:

- Ignore the approved design images.
- Invent a new UI style.
- Replace the blue command center design.
- Build only backend without matching UI.
- Build only UI without a path to backend.
- Remove version history.
- Remove approvals.
- Remove glossary control.
- Remove audit logs.
- Allow AI to approve translations.
- Make Arabic text casually editable.
- Hardcode secrets.
- Expose service role keys.
- Make all users admins.
- Store final translation only as one mutable field.
- Export unapproved content as final.
- Use random placeholder Islamic text where actual Qur’an data is required.
- Fabricate ayahs.
- Treat this as a generic CRUD app.

---

## 25. Handling Uncertainty

If a requirement is unclear:

1. Search the requirements docs.
2. Search this `AGENTS.md`.
3. Inspect the approved design image.
4. Choose the most conservative interpretation.
5. Preserve sacred-text governance.
6. Document the assumption in `BUILD_NOTES.md`.

Do not invent major behavior without documentation.

If a decision affects:

- Approval authority
- Qur’an source text
- Version history
- Exported final text
- User roles/security
- AI behavior

then pause and document the decision clearly before implementation.

---

## 26. MVP Acceptance Criteria

The MVP is acceptable only if:

1. The UI matches the approved Option 1 visual direction.
2. All major approved pages exist.
3. Sidebar navigation works.
4. Surah Library exists.
5. Surah Review Workspace exists.
6. Review Queue exists.
7. AI Drafts Workspace exists, even if initially mocked.
8. Version History / Diff View exists.
9. Approved Surah Reader View exists.
10. Glossary / Terminology Control exists.
11. Discussion Notes / Decision Log exists.
12. Calendar / Milestones exists.
13. Exports page exists.
14. Admin / Settings exists.
15. Mobile Reviewer View exists.
16. Translation edits can create versions.
17. Approval flow is represented.
18. Locked/final state is represented.
19. Arabic text displays correctly.
20. Haitian Creole text displays clearly.
21. The build does not visually drift from the approved designs.

---

## 27. Final Build Instruction

Build with restraint.

The goal is not to impress with unnecessary features.

The goal is to faithfully implement the approved platform:

```text
A Haitian Creole Qur’an meanings translation review and approval system
```

The product must preserve:

```text
clarity
accuracy
traceability
review discipline
human approval
sacred-text respect
design fidelity
long-term maintainability
```

Follow the requirements.  
Follow the designs.  
Document decisions.  
Do not improvise the product identity.
