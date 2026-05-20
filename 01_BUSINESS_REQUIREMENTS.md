# Haitian Creole Qur'an Meanings Translation Review Platform

## Business Requirements Document

**Document Type:** Business Requirements / Product Requirements  
**Project:** Haitian Creole Qur'an Meanings Translation Review Platform  
**Status:** Approved for Build Planning  
**Prepared For:** Abdar + Imam Reviewer  
**Primary Build Tools:** Codex / Claude Code  
**Design Direction:** Option 1 — Enterprise Blue Command Center  

---

## 1. Project Purpose

The purpose of this platform is to support the creation, review, approval, versioning, and eventual publication of a **Haitian Creole translation of the meanings of the Qur'an**.

This platform is not a casual translation tool. It is a structured scholarly workflow system designed to help an AI-generated or imported Haitian Creole draft be reviewed, corrected, approved, and preserved by a qualified human reviewer.

The Arabic Qur'an remains the immutable source text. The Haitian Creole output is a translation of the meanings of the Qur'an, not a replacement for the Qur'an itself.

---

## 2. Core Business Objective

Build a professional internal web platform where:

1. The Arabic Qur'an is organized by surah, ayah, and segment.
2. AI can generate Haitian Creole draft translations.
3. Existing Haitian Creole translations can be uploaded or manually entered.
4. The imam/reviewer can review, edit, approve, reject, or request revisions.
5. Every change is tracked with version history, timestamps, and change details.
6. Approved sections can be viewed in a clean reader format.
7. Glossary terms are controlled for consistency across the translation.
8. Discussion notes and decisions are captured for accountability.
9. Calendar milestones help track translation progress.
10. Final approved content can be exported for publication, review, or backup.

---

## 3. Guiding Principle

The platform must follow this operating principle:

> AI may draft, suggest, compare, and assist — but only qualified human review may approve.

The system must never imply that AI has final religious authority. All approved translation content must be tied to a human reviewer approval record.

---

## 4. Target Users

### 4.1 Admin

The admin is responsible for governing the platform, managing content, generating drafts, monitoring progress, and exporting approved work.

Admin capabilities include:

- Manage users and roles
- View all dashboards and progress metrics
- Generate AI drafts
- Upload/import existing translations
- Edit content if needed
- View and restore version history
- Manage glossary terms
- Manage discussion notes
- Manage calendar milestones
- Export approved content
- Access admin/settings
- Review system health and activity logs

### 4.2 Imam Reviewer

The imam reviewer is responsible for reviewing Haitian Creole translation content and approving or rejecting it.

Reviewer capabilities include:

- View assigned review tasks
- Open surahs and ayahs
- View Arabic source text
- View AI Haitian Creole draft
- Edit Haitian Creole translation
- Leave comments and notes
- Mark items as approved, needs revision, rejected, or needs discussion
- Review glossary guidance
- View version history
- Approve final sections

### 4.3 Viewer / Read-Only User

A viewer can access approved content only.

Viewer capabilities include:

- View approved surahs
- Read Arabic and Haitian Creole side by side
- Download approved exports if allowed
- No editing or approval rights

---

## 5. Approved Design Direction

The selected design style is:

## Option 1 — Enterprise Blue Command Center

This is the approved visual direction for the platform.

Design characteristics:

- Deep Haitian blue left sidebar
- Clean white main workspace
- Haitian red accents only for urgent or negative states
- Gold/green accents for approved, locked, or final states
- Professional dashboard card layout
- Enterprise-grade spacing and typography
- Simple navigation
- Large readable Arabic text
- Clean Haitian Creole review fields
- Minimal distraction
- Strong auditability and workflow clarity
- Serious, scholarly, calm, and easy for a non-technical imam reviewer to use

The design should feel like a **translation command center**, not a public marketing website.

---

## 6. Approved Screens

The following screens have been approved and should be referenced as design sources during implementation.

### 6.1 Dashboard / Command Center

Purpose:

The dashboard gives a high-level overview of translation progress, review workload, recent activity, and next priorities.

Required elements:

- Left sidebar navigation
- Top search/header area
- KPI cards for:
  - Total surahs
  - Completed surahs
  - In progress surahs
  - Not started surahs
  - Awaiting review
  - Needs revision
  - Approved segments
  - Total segments
- Overall translation progress bar
- Today's focus card
- Surah progress overview table
- Review queue snapshot
- Recent activity panel
- Project milestones summary

Business value:

This page allows the admin and reviewer to immediately understand project status and next actions.

---

### 6.2 Surah Library

Purpose:

The Surah Library allows users to browse, search, filter, and open all 114 surahs.

Required elements:

- Grid or table view toggle
- Search by surah name, Arabic name, English name, or number
- Filters for status, juz, and revelation type
- KPI summary of surah counts
- Surah cards showing:
  - Surah number
  - Arabic name
  - English/transliteration name
  - Ayah count
  - Juz
  - Status badge
  - Progress percentage
  - Open Surah action
- Table fallback for structured view

Business value:

This page is the main entry point into specific surahs and gives visual progress across the entire Qur'an translation project.

---

### 6.3 Surah Review Workspace

Purpose:

The Surah Review Workspace is the primary work area where the imam reviews and edits translation segments.

Required elements:

- Surah title and Arabic name
- Current ayah/segment progress
- Status summary cards
- Left segment/ayah navigation panel
- Arabic source text display
- AI draft Haitian Creole translation
- Reviewer final Haitian Creole translation editor
- Internal translator notes
- Buttons:
  - Save Draft
  - Approve
  - Needs Revision
  - Reject
- Approval/status sidebar
- Version history sidebar
- Glossary guidance sidebar
- Discussion/comments area

Business value:

This is the core workflow screen. It must make review easy, accurate, and traceable.

---

### 6.4 Review Queue

Purpose:

The Review Queue gives the reviewer a focused task list of sections needing attention.

Required elements:

- Summary cards for:
  - Awaiting review
  - Needs revision
  - Needs discussion
  - Approved pending lock
- Tabs for:
  - All
  - Awaiting Review
  - Needs Revision
  - Needs Discussion
  - Approved
- Search and filters
- Table with:
  - Priority
  - Surah / ayah
  - Segment number
  - Haitian Creole preview
  - Status
  - Last updated
  - Action button
- Review Now button
- Pagination

Business value:

The imam can open this page and immediately know what to review next without searching through the platform.

---

### 6.5 AI Drafts Workspace

Purpose:

The AI Drafts Workspace allows the admin to generate and manage AI translation drafts before sending them to the review queue.

Required elements:

- Select Surah
- Select ayah range
- Select translation style
- Include options:
  - Alternative wording
  - Translator notes
  - Theological warnings
- Optional reference sources selector
- Generate AI Draft button
- Advanced settings button
- Generated draft list
- Draft confidence indicators
- Draft detail panel showing:
  - Arabic text
  - Haitian Creole primary draft
  - Alternative wording
  - Translator notes
  - Theological warnings
- Actions:
  - Edit Draft
  - Regenerate This Ayah
  - Send to Review Queue
  - Select all

Business value:

This screen speeds up translation drafting while preserving human review before approval.

---

### 6.6 Version History / Diff View

Purpose:

The Version History / Diff View preserves accountability by showing every change made to a translation segment.

Required elements:

- Surah, ayah, segment, and current status summary
- Filters for version, author, and date range
- Version timeline showing:
  - Version number
  - Status
  - Date/time
  - Author
  - Reason/notes
- Current version detail panel
- Arabic text reference
- Haitian Creole diff view
- Added/removed/changed word counts
- Change details:
  - Changed by
  - Date
  - Change reason
  - Notes
- Actions:
  - Restore This Version
  - Compare Another Version

Business value:

This screen ensures that no translation change is lost and that all changes can be audited later.

---

### 6.7 Approved Surah Reader View

Purpose:

The Approved Surah Reader View shows the final approved translation in a clean reading format.

Required elements:

- Back to Surahs Library link
- Approved and locked status badge
- Surah summary card showing:
  - Surah number
  - Arabic name
  - English name
  - Ayah count
  - Revelation type
  - Juz
  - Approved status
  - Approved date
- Side-by-side reader table:
  - Arabic text
  - Haitian Creole approved translation
- Optional transliteration display
- Bookmark controls
- Text size controls
- Theme controls
- Print/PDF action
- Surah navigation panel
- Surah overview panel
- Export/download actions
- Notes area
- Final approved seal

Business value:

This page is the publication preview and final readable version of approved work.

---

### 6.8 Glossary / Terminology Control

Purpose:

The glossary controls key Arabic terms and their approved Haitian Creole renderings.

Required elements:

- Search Arabic or Creole terms
- Import terms
- Export glossary CSV
- Add new term
- KPI cards:
  - Total terms
  - Approved terms
  - Pending review
  - Needs update
- Tabs:
  - All terms
  - Approved
  - Pending review
  - Needs update
  - Hidden
- Filters by category, source, and status
- Table with:
  - Arabic term
  - Transliteration
  - Haitian Creole standard
  - Notes/usage
  - Category
  - Status
  - Last updated
  - Actions
- Category overview
- Recent updates
- Glossary usage impact
- Consistency score

Business value:

This page ensures theological and linguistic consistency across the entire translation.

---

### 6.9 Discussion Notes / Decision Log

Purpose:

The Discussion Notes / Decision Log records translation discussions, decisions, and rationale.

Required elements:

- Search discussions
- New discussion button
- KPI cards:
  - Total discussions
  - Decisions made
  - Pending decisions
  - Informational notes
  - This month
- Filters by status, type, surah, participants, and date range
- Table with:
  - Discussion title
  - Related surah/ayah
  - Type
  - Participants
  - Status
  - Last activity
  - Actions
- Recent discussion detail panel
- Discussion summary
- Final decision area
- Participants list
- Related actions checklist
- Quick actions
- Discussion category overview
- Participants overview
- Decision impact summary

Business value:

This screen preserves the reasoning behind translation choices, especially decisions made during phone calls.

---

### 6.10 Calendar / Milestones

Purpose:

The Calendar / Milestones page tracks deadlines, review commitments, and long-term progress.

Required elements:

- Search milestone/event
- Add milestone button
- KPI cards:
  - Upcoming milestones
  - Completed milestones
  - On track percentage
  - At risk milestones
  - Next milestone
- Month/week/list toggle
- Calendar month view
- Events by date:
  - Draft review
  - Translation review
  - Team sync
  - Glossary review
  - Version review
  - Milestone due dates
- Milestone timeline panel
- Upcoming events panel
- Milestone progress panel
- Calendar legend
- Quick actions:
  - Add milestone
  - Schedule review
  - Team meeting
  - Export calendar
  - Calendar settings

Business value:

This page keeps the project moving without losing sight of commitments.

---

### 6.11 Exports

Purpose:

The Exports page allows approved content and project data to be downloaded in useful formats.

Required elements:

- Export dashboard metrics:
  - Total exports
  - Successful exports
  - This month
  - Storage used
- Select what to export:
  - Approved content
  - Surah summary
  - Glossary
  - Review reports
  - All project data
- Choose scope:
  - All approved content
  - Selected surahs
  - Date range
- Choose format:
  - PDF
  - DOCX
  - XLSX
  - CSV
  - JSON
  - ZIP package
- Export options:
  - Include Arabic text
  - Include Haitian Creole translation
  - Include metadata
  - Include footnotes/references
  - Include review comments
  - Compress export
- Preview & Export button
- Quick export presets
- Recent exports list
- Export guidelines

Business value:

This page allows the team to preserve, share, publish, and back up approved work.

---

### 6.12 Admin / Settings

Purpose:

The Admin / Settings page manages platform configuration, user access, permissions, and system preferences.

Required elements:

- Settings categories:
  - General settings
  - User management
  - Review workflow
  - Surah/content settings
  - Glossary/terminology settings
  - Notification settings
  - Security/access
  - Data/backup
  - Integrations
  - System logs
- System overview cards:
  - Total users
  - User roles
  - System uptime
  - Database size
  - Backup schedule
- Platform preferences:
  - Default language
  - Timezone
  - Date format
  - Time format
  - Items per page
  - Theme
- Role overview:
  - Imam reviewer
  - Admin
  - Reviewer
  - Translator
- Account overview panel
- Recent activity panel
- System health panel
- Help/documentation panel
- Danger zone for irreversible actions

Business value:

This page allows the platform to be governed and maintained safely.

---

### 6.13 Mobile Reviewer View

Purpose:

The Mobile Reviewer View allows the imam to review translation sections from a phone in a simplified vertical layout.

Required elements:

- Mobile-friendly header
- Surah/ayah context
- Progress indicator
- Arabic text section
- AI draft section
- Reviewer final translation field
- Comments/notes field
- Glossary guidance if available
- Version indicator
- Buttons:
  - Save Draft
  - Approve
  - Needs Revision
  - Reject
- Simple navigation to next/previous ayah
- Bottom action area optimized for thumb use

Business value:

This ensures the reviewer can work from Haiti using a mobile device without needing a desktop setup.

---

## 7. Core Workflow Requirements

The main workflow must support the following sequence:

1. Admin opens AI Drafts Workspace.
2. Admin selects surah and ayah range.
3. Admin generates AI Haitian Creole draft.
4. Admin reviews the generated draft.
5. Admin sends draft to Review Queue.
6. Imam opens Review Queue.
7. Imam opens a segment in Surah Review Workspace.
8. Imam reviews Arabic source and Haitian Creole draft.
9. Imam edits translation if needed.
10. Imam saves draft or marks status.
11. If acceptable, imam approves the segment.
12. System records version history.
13. System updates dashboard progress.
14. Approved sections become available in Approved Surah Reader View.
15. Final approved content can be exported.

---

## 8. Status Lifecycle

Each segment should support the following statuses:

1. Not Started
2. AI Drafted
3. Awaiting Review
4. In Review
5. Needs Revision
6. Needs Discussion
7. Approved
8. Approved Pending Lock
9. Final Locked
10. Rejected

Status rules:

- AI-generated content cannot become approved automatically.
- Approved content must have a human reviewer approval record.
- Final locked content should not be casually editable.
- Unlocking final content should require admin action and a reason.
- Any edit after approval creates a new version and requires reapproval.

---

## 9. Version History Requirements

Every translation segment must maintain full history.

Each version should record:

- Version number
- Segment ID
- Surah
- Ayah
- Haitian Creole text
- Source type: AI, human, imported
- Author/user
- Date and time
- Status at time of version
- Change reason
- Notes
- Previous version reference

Users must be able to:

- View all versions
- Compare current version to previous version
- See added text
- See removed text
- See changed text
- Restore previous version if authorized
- Download/export diff report if needed

---

## 10. Glossary Requirements

The glossary must preserve consistent usage of key terms.

Each glossary term should include:

- Arabic term
- Transliteration
- Haitian Creole standard term
- Definition/meaning
- Category
- Usage notes
- Status
- Approved by
- Last updated
- Related surahs/ayahs

Important term categories:

- Names of Allah
- Core beliefs
- Worship
- Legal/fiqh terms
- Akhirah terms
- Prophets and people
- Places
- Sensitive theological terms

The system should flag inconsistent usage where possible.

---

## 11. Discussion / Decision Requirements

The platform must allow the team to document important decisions.

Each discussion should include:

- Title
- Type
- Related surah/ayah/segment
- Participants
- Summary
- Decision
- Status
- Related actions
- Date/time
- Last activity

Discussion types:

- Translation clarification
- Terminology standard
- Language preference
- Editorial note
- Theological concern
- Review decision
- General project note

---

## 12. Export Requirements

Exports should support both human-readable and machine-readable outputs.

Required export types:

- Approved surah PDF
- Approved surah DOCX
- Glossary CSV
- Review report XLSX
- Project backup ZIP
- JSON structured data

Export rules:

- By default, exports should include approved content only.
- Internal comments should be excluded unless explicitly selected.
- Sensitive internal notes should not appear in public exports.
- Export history should be retained.

---

## 13. Business Rules

1. The Arabic Qur'an source text must be treated as immutable.
2. AI can generate drafts but cannot approve translation.
3. Human approval is required for every approved segment.
4. Every edit must create a version record.
5. Approved content must be traceable to reviewer, date, and version.
6. Glossary terms should guide translation consistency.
7. Final locked content requires controlled unlock before editing.
8. Public/publishable outputs should only use approved or final locked content.
9. The platform must be usable by a non-technical imam reviewer.
10. Mobile review must be simple and clean.
11. The system must prioritize accuracy, traceability, and clarity over speed.

---

## 14. Navigation Requirements

The left sidebar navigation must include:

1. Dashboard
2. Surahs
3. Review Queue
4. AI Drafts
5. Approved Sections
6. Glossary
7. Calendar
8. Discussion Notes
9. Version History
10. Exports
11. Admin / Settings

Sidebar must remain visually consistent across all approved screens.

---

## 15. UX Requirements

The platform must be:

- Simple enough for a non-technical reviewer
- Fast to navigate
- Clear in status and next actions
- Easy to read for long sessions
- Strong in Arabic typography
- Strong in Haitian Creole readability
- Not visually noisy
- Professional and serious
- Responsive for desktop and mobile
- Consistent with the approved Option 1 design system

---

## 16. MVP Scope

The first build should focus on the minimum complete workflow.

MVP screens:

1. Dashboard
2. Surah Library
3. Surah Review Workspace
4. Review Queue
5. AI Drafts Workspace
6. Version History / Diff View
7. Approved Surah Reader View
8. Glossary
9. Discussion Notes
10. Exports
11. Admin / Settings placeholder
12. Mobile Reviewer View

MVP capabilities:

- View surahs
- View Arabic text
- Generate or enter AI draft
- Save Haitian Creole translation
- Review and approve segments
- Track version history
- View approved surah
- Manage glossary terms
- Capture decisions
- Export approved content

---

## 17. Future Enhancements

Future versions may include:

- Multi-reviewer approval workflow
- Public-facing Qur'an reader website
- Audio recitation integration
- Community correction submission form
- Advanced AI consistency checks
- Tafsir reference integration
- Footnote management
- Print-ready manuscript generator
- Offline review mode
- Email or WhatsApp notifications
- Full analytics dashboard

---

## 18. Acceptance Criteria

The business requirements are satisfied when:

1. Admin can access dashboard and view project progress.
2. User can browse all surahs from the Surah Library.
3. Admin can generate or input Haitian Creole drafts.
4. Reviewer can open assigned review items.
5. Reviewer can edit, approve, reject, or request revision.
6. System saves every edit as a version.
7. Version History shows what changed, who changed it, and when.
8. Approved content appears in the Approved Surah Reader View.
9. Glossary terms can be created, updated, approved, and referenced.
10. Discussion notes can be logged and tied to surahs/ayahs.
11. Calendar milestones can be viewed and managed.
12. Approved content can be exported.
13. Admin/settings structure exists for platform management.
14. Mobile reviewer experience is usable for simple review.
15. The platform maintains the approved Option 1 visual design direction.

---

## 19. Build Instruction for Codex / Claude Code

Use this document as the business requirements source of truth.

Do not begin by inventing a new product direction. Build toward the approved platform concept and approved screens.

Use the approved image designs in the project folder as the visual reference. Maintain the selected design language:

**Option 1 — Enterprise Blue Command Center**

Prioritize the end-to-end translation review workflow before adding advanced features.

The core workflow is:

> Open surah → view Arabic → view AI draft → edit Haitian Creole → save version → compare changes → approve → view final approved surah → export approved content.

