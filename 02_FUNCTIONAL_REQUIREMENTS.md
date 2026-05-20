# Haitian Creole Qur'an Meanings Translation Review Platform

## Functional Requirements

**Document Name:** Functional Requirements Specification  
**Project:** Haitian Creole Qur'an Meanings Translation Review Platform  
**Document Type:** Builder-Ready Functional Requirements  
**Status:** Approved Design Direction — Option 1 Enterprise Blue Command Center  
**Primary Users:** Admin, Imam Reviewer, Translator/Contributor, Viewer  
**Purpose:** Define what the platform must do screen-by-screen, workflow-by-workflow, and action-by-action.

---

## 1. Functional Purpose

The platform must support the complete workflow for producing a Haitian Creole translation of the meanings of the Qur'an using AI-assisted drafting and human scholarly review.

The application must allow users to:

1. Browse all surahs.
2. View Arabic Qur'an source text.
3. Generate AI-assisted Haitian Creole draft translations.
4. Review translations ayah-by-ayah or segment-by-segment.
5. Edit and approve final Haitian Creole wording.
6. Track all edits through version history and diff views.
7. Maintain a controlled terminology glossary.
8. Capture discussion notes and decisions.
9. Track milestones and deadlines.
10. Export approved content.
11. Manage platform settings, users, permissions, and auditability.

The system must treat the Arabic Qur'an text as source material and the Haitian Creole output as a translation of the meanings, not a replacement for the Qur'an itself.

---

## 2. Approved Design Direction

All pages must follow the approved visual style:

**Option 1 — Enterprise Blue Command Center**

This design uses:

- Deep Haitian-blue left sidebar.
- White main workspace.
- Haitian red for urgent states only.
- Green/gold for approved/final states.
- Clean enterprise cards.
- Professional dashboard spacing.
- Large readable Arabic text.
- Minimal distraction.
- Strong reviewer usability.

The platform should feel:

- Serious.
- Scholarly.
- Professional.
- Easy to navigate.
- Enterprise-grade.
- Haitian-inspired without being visually busy.

---

## 3. User Roles and Permissions

### 3.1 Admin

Admin users can:

- View all pages.
- Manage surahs, ayahs, and segments.
- Generate AI drafts.
- Edit translations.
- Send drafts to review.
- Approve or override statuses if permitted.
- Manage glossary terms.
- Create discussion notes.
- Manage calendar milestones.
- Export approved content.
- Manage users and roles.
- View audit logs.
- Manage system settings.
- Restore versions.
- Lock/unlock approved content.

### 3.2 Imam Reviewer

Imam Reviewer users can:

- View assigned review queue items.
- View Arabic source text.
- View AI Haitian Creole drafts.
- Edit reviewer final translations.
- Add comments.
- Approve translations.
- Request revisions.
- Reject translations.
- View version history.
- View glossary guidance.
- Add discussion notes.
- View approved surahs.
- Export approved surahs if permission is granted.

### 3.3 Translator / Contributor

Translator users can:

- View assigned surahs or segments.
- Draft translations.
- Suggest edits.
- Add notes.
- View glossary.
- View comments.
- Submit work for review.

Translator users cannot:

- Final approve.
- Lock approved sections.
- Delete source text.
- Manage users.
- Change platform settings.

### 3.4 Viewer

Viewer users can:

- View approved content only.
- Search approved surahs.
- Download approved exports if allowed.

Viewer users cannot:

- Edit.
- Comment.
- Approve.
- Generate AI drafts.
- View internal notes unless explicitly allowed.

---

## 4. Global Navigation Requirements

### 4.1 Left Sidebar

The platform must include a persistent left sidebar on desktop.

Sidebar items:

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

### 4.2 Sidebar Requirements

The sidebar must:

- Show active page state.
- Show notification badges where applicable, especially Review Queue count.
- Include the platform logo/title.
- Include a project progress card.
- Include a Qur'anic reminder or short quote area.
- Collapse on smaller screens.
- Convert to bottom navigation on mobile.

### 4.3 Top Header

The top header must include:

- Global search.
- Calendar shortcut.
- Notifications bell.
- Current user profile menu.
- Optional current workspace/project context.

### 4.4 Global Search

The global search must support searching:

- Surah names.
- Arabic text.
- Ayah numbers.
- Haitian Creole translation text.
- Glossary terms.
- Discussion notes.
- Version history entries.

Search results should categorize results by type.

---

## 5. Status Model

The platform must support these statuses for translation segments:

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

### 5.1 Status Color Rules

- Not Started: gray.
- AI Drafted: blue or purple.
- Awaiting Review: amber/orange.
- In Review: blue.
- Needs Revision: red.
- Needs Discussion: purple.
- Approved: green.
- Approved Pending Lock: green with warning/lock indicator.
- Final Locked: gold/green.
- Rejected: red.

### 5.2 Status Change Requirements

Every status change must create an audit event containing:

- Previous status.
- New status.
- User.
- Timestamp.
- Optional reason.
- Related surah/ayah/segment.

---

## 6. Dashboard / Command Center

### 6.1 Purpose

The dashboard gives users an overview of translation progress, review workload, recent activity, and priority next actions.

### 6.2 Dashboard Must Display

KPI cards:

- Total Surahs.
- Completed Surahs.
- In Progress Surahs.
- Not Started Surahs.
- Awaiting Review Segments.
- Needs Revision Segments.
- Approved Segments.
- Total Segments.

### 6.3 Overall Progress

The dashboard must show:

- Overall translation progress bar.
- Percentage complete.
- Approved segments count.
- Total segments count.

### 6.4 Today's Focus

The dashboard must show a Today's Focus card with:

- Assigned surah.
- Assigned ayah/segment range.
- Due date.
- Continue Reviewing button.

Clicking Continue Reviewing must open the relevant Surah Review Workspace.

### 6.5 Review Queue Snapshot

The dashboard must show:

- Awaiting review items.
- Needs revision items.
- Needs discussion items.
- Go to Review Queue button.

### 6.6 Surah Progress Table

The dashboard must show a compact table with:

- Surah name.
- Arabic name.
- Ayah count.
- Status.
- Progress percentage.
- Awaiting review count.
- Last updated date.

### 6.7 Recent Activity

The dashboard must show recent system activity:

- AI draft generated.
- Imam reviewed ayah.
- Glossary term updated.
- Discussion note added.
- Surah approved.
- Export generated.

Each activity item must include:

- Action summary.
- Related item.
- User.
- Timestamp.

### 6.8 Project Milestones

The dashboard should show key milestones:

- Juz Amma draft complete.
- Surah review milestones.
- Glossary lock phase.
- Full translation completion.

---

## 7. Surah Library

### 7.1 Purpose

The Surah Library lets users browse, search, filter, and open all 114 surahs.

### 7.2 Surah Library Must Display

Each surah card/table row must include:

- Surah number.
- Arabic name.
- English transliteration.
- English meaning/name.
- Ayah count.
- Juz information.
- Status badge.
- Progress percentage.
- Open Surah action.

### 7.3 Views

The Surah Library must support:

- Grid view.
- Table view.

### 7.4 Filters

Users must be able to filter by:

- Status.
- Juz.
- Revelation type.
- Completion percentage.
- Awaiting review.
- Needs revision.

### 7.5 Search

Users must be able to search by:

- Surah number.
- Arabic name.
- English transliteration.
- English meaning/name.

### 7.6 Open Surah Action

Clicking Open Surah must route to:

- Surah Review Workspace if not final locked.
- Approved Surah Reader if final locked and user chooses reader view.

### 7.7 Pagination

The library must support pagination and configurable rows/cards per page.

---

## 8. Surah Review Workspace

### 8.1 Purpose

The Surah Review Workspace is the primary work area where the reviewer sees Arabic text, AI draft translation, final Haitian Creole edit field, notes, comments, glossary guidance, approval controls, and version history.

### 8.2 Page Header

The page header must show:

- Surah name.
- Arabic surah name.
- Current ayah.
- Current segment.
- Surah progress.
- Status.
- Search.
- User profile.

### 8.3 KPI Cards

The workspace must show compact cards for:

- Surah progress.
- Awaiting review count.
- Needs revision count.
- Approved segments count.
- Surah completion percentage.

### 8.4 Left Segment Panel

The left panel must show a list of ayahs/segments with:

- Ayah number.
- Segment number if applicable.
- Status badge.
- Small progress indicator.

Clicking an item must load that ayah/segment in the main review panel.

### 8.5 Arabic Text Panel

The main panel must show:

- Arabic ayah text in large readable typography.
- Ayah number.
- Surah name.
- Status.
- Copy Arabic button.

Arabic text must be read-only.

### 8.6 AI Draft Translation Panel

The workspace must show:

- AI Haitian Creole draft.
- AI draft version number.
- AI confidence score if available.
- AI notes if available.
- Generated timestamp.

The AI draft must not be editable as final text directly unless copied into the reviewer field.

### 8.7 Reviewer Final Translation Field

The workspace must include an editable text area for the reviewer final translation.

It must support:

- Manual editing.
- Character count.
- Autosave.
- Save Draft button.
- Creating a new version when saved.
- Validation against empty approval.

### 8.8 Translator Notes

The workspace must include an internal notes field for:

- Translation reasoning.
- Context.
- Issues.
- Follow-up questions.

Internal notes must not automatically appear in public exports.

### 8.9 Action Buttons

The workspace must include:

- Save Draft.
- Approve.
- Needs Revision.
- Reject.
- Add Comment.
- Compare Versions.

### 8.10 Approval Behavior

When the reviewer clicks Approve:

1. The system must confirm that final translation text exists.
2. The system must create a new version if unsaved changes exist.
3. The system must set status to Approved or Approved Pending Lock.
4. The system must record approved_by and approved_at.
5. The system must create an audit log entry.

### 8.11 Needs Revision Behavior

When the reviewer clicks Needs Revision:

1. The system must require or encourage a comment/reason.
2. The system sets status to Needs Revision.
3. The item appears in Review Queue under Needs Revision.
4. An audit log entry is created.

### 8.12 Reject Behavior

When the reviewer clicks Reject:

1. The system must require a rejection reason.
2. The system sets status to Rejected.
3. The system preserves all previous drafts and comments.
4. The system creates an audit log entry.

### 8.13 Approval and Status Panel

The right panel must show:

- Assigned reviewer.
- Due date.
- Current status.
- Priority.
- Approval stamp if approved.

### 8.14 Version History Preview

The right panel must show recent versions:

- Version number.
- Created by.
- Timestamp.
- Status.
- Short summary.
- View All link.

### 8.15 Glossary Guidance

The right panel must show relevant glossary terms detected in the ayah/segment.

Each term must include:

- Arabic term.
- Transliteration.
- Meaning.
- Preferred Haitian Creole translation.
- Approval status.

### 8.16 Discussion / Comments

The right panel must show:

- Comments.
- Comment author.
- Timestamp.
- Comment type if applicable.
- Add Comment action.

---

## 9. Review Queue

### 9.1 Purpose

The Review Queue is the imam/reviewer task center. It shows all translation items that require review, revision, or discussion.

### 9.2 Summary Cards

The page must show cards for:

- Awaiting Review.
- Needs Revision.
- Needs Discussion.
- Approved Pending Lock.

### 9.3 Queue Tabs

The page must include tabs:

- All.
- Awaiting Review.
- Needs Revision.
- Needs Discussion.
- Approved.

### 9.4 Queue Table

Each row must include:

- Priority.
- Surah / Ayah.
- Segment number.
- Preview of Haitian Creole translation.
- Status.
- Last updated.
- Action button.

### 9.5 Priority

Priority values:

- High.
- Medium.
- Low.

Priority should be visually indicated.

### 9.6 Review Now Action

Clicking Review Now must open the Surah Review Workspace at the correct surah/ayah/segment.

### 9.7 Row Actions Menu

Each row should include an overflow menu with:

- Open.
- Assign reviewer.
- Change priority.
- Mark needs discussion.
- View history.
- Add note.

### 9.8 Filters

Users must filter by:

- Status.
- Priority.
- Surah.
- Reviewer.
- Date updated.
- Due date.

---

## 10. AI Drafts Workspace

### 10.1 Purpose

The AI Drafts Workspace allows Admin users to generate, review, manage, and send AI-generated Haitian Creole draft translations to the review queue.

### 10.2 Draft Setup Controls

The page must allow selection of:

- Surah.
- Ayah range.
- Translation style.
- Include alternative wording.
- Include translator notes.
- Include theological warnings.
- Reference sources.

### 10.3 Generate AI Draft

The Generate AI Draft button must:

1. Generate draft translations for selected range.
2. Save generated drafts as AI draft versions.
3. Set draft status to AI Drafted.
4. Display generated drafts in the draft list.
5. Create audit log entries.

### 10.4 Generated Drafts List

The list must include:

- Checkbox selection.
- Ayah number.
- Arabic preview.
- Status.
- AI confidence.
- Actions menu.

### 10.5 Draft Detail Panel

When a generated draft is selected, display:

- Arabic text.
- Haitian Creole primary draft.
- Alternative wording.
- Translator notes.
- Theological warnings.
- AI confidence.
- Generated timestamp.

### 10.6 Draft Actions

The user must be able to:

- Edit draft.
- Regenerate this ayah.
- Send selected draft to Review Queue.
- Send all selected to Review Queue.
- Delete draft if not sent.

### 10.7 Send to Review Queue

When a draft is sent to Review Queue:

1. Status becomes Awaiting Review.
2. Draft becomes visible to reviewer.
3. A queue item is created.
4. Version history records AI draft source.

### 10.8 AI Warnings

The AI Drafts Workspace must visibly show warnings for theological terms and high-risk translation choices.

Examples:

- Allah.
- Rabb.
- Taqwa.
- Shirk.
- Kufr.
- Rahman.
- Rahim.
- Iman.
- Salah.
- Jannah.
- Jahannam.

---

## 11. Version History / Diff View

### 11.1 Purpose

The Version History / Diff View allows users to trace every translation change, compare versions, view edits, and restore previous versions when allowed.

### 11.2 Page Header

The page must show:

- Surah.
- Ayah.
- Segment.
- Current status.

### 11.3 Filters

The page must allow filtering by:

- Version.
- Author.
- Date range.
- Status.

### 11.4 Version Timeline

The left panel must show versions chronologically.

Each version card must include:

- Version number.
- Current marker if applicable.
- Status.
- Timestamp.
- Author.
- Short change summary.

### 11.5 Diff Panel

The right panel must show:

- Compared version numbers.
- Added word count.
- Removed word count.
- Changed section count.
- Arabic text.
- Haitian Creole diff.

### 11.6 Diff Behavior

The diff must show:

- Removed text with red strikeout.
- Added text with green highlight.
- Changed text clearly marked.

### 11.7 Change Details

The page must show:

- Changed by.
- Date.
- Change reason.
- Notes.

### 11.8 Restore Version

If the user has permission, they may restore a prior version.

Restore behavior:

1. System asks for confirmation.
2. System requires reason.
3. System creates a new version based on restored content.
4. System does not delete later versions.
5. Status may revert to In Review or Needs Review depending on rules.
6. Audit log is created.

### 11.9 Compare Another Version

Users must be able to select two versions and compare them.

---

## 12. Approved Surah Reader View

### 12.1 Purpose

The Approved Surah Reader View displays final approved and locked translations in a clean reading format.

### 12.2 Header

The page must show:

- Back to Surah Library.
- Page title: Approved Surah Reader.
- Approved & Locked badge.
- Bookmark option.
- Text size controls.
- Theme toggle.
- Print / PDF button.

### 12.3 Surah Metadata

The page must show:

- Surah number.
- Arabic name.
- English transliteration.
- English meaning/name.
- Ayah count.
- Revelation type.
- Juz.
- Status.
- Approval date.
- Approval stamp.

### 12.4 Reader Table

The reader must show Arabic and Haitian Creole side by side.

Each row must include:

- Ayah number.
- Arabic text.
- Transliteration if enabled.
- Haitian Creole approved translation.
- Bookmark icon.

### 12.5 Reader Controls

Users must be able to:

- Increase/decrease text size.
- Toggle theme.
- Print surah.
- Download PDF.
- Download DOCX.
- Navigate previous/next surah.
- Use quick ayah navigation.

### 12.6 Surah Overview Panel

Right panel must show:

- Surah number.
- Arabic name.
- English name.
- Revelation type.
- Ayah count.
- Juz.
- Status.
- Approved on.
- Approved by.

### 12.7 Actions Panel

Actions must include:

- Download Surah PDF.
- Download Surah DOCX.
- Share link.
- Print Surah.

### 12.8 Notes Panel

The reader should show final public notes if available.

Internal notes must not appear unless specifically enabled.

---

## 13. Glossary / Terminology Control

### 13.1 Purpose

The Glossary page manages standardized Arabic-to-Haitian-Creole terminology to preserve consistency and theological accuracy.

### 13.2 Summary Cards

The page must show:

- Total terms.
- Approved terms.
- Pending review terms.
- Terms needing update.

### 13.3 Glossary Table

Each row must include:

- Arabic term.
- Transliteration.
- Haitian Creole standard term.
- Notes / usage guidance.
- Category.
- Status.
- Last updated.
- Actions.

### 13.4 Term Categories

Categories may include:

- Core Beliefs.
- Names of Allah.
- Key Concepts.
- Worship.
- People & Prophets.
- Legal / Fiqh.
- Hereafter.
- Other.

### 13.5 Term Statuses

Glossary term statuses:

- Draft.
- Pending Review.
- Approved.
- Needs Update.
- Hidden.

### 13.6 Glossary Actions

Users with permission must be able to:

- Add new term.
- Edit term.
- Approve term.
- Flag term for review.
- Hide term.
- View where term is used.
- Export glossary CSV.
- Import glossary terms.

### 13.7 Term Detail View

Each term detail must show:

- Arabic term.
- Transliteration.
- Root/meaning if available.
- Preferred Haitian Creole term.
- Alternative Haitian Creole terms.
- Usage rules.
- Notes.
- Related ayahs.
- Status.
- Approval history.

### 13.8 Consistency Impact

The page should show a glossary usage impact section with:

- Consistency score.
- Segments using glossary.
- Terms needing review.
- Recent updates.

---

## 14. Discussion Notes / Decision Log

### 14.1 Purpose

The Discussion Notes / Decision Log captures translation discussions, phone call outcomes, terminology decisions, and rationale.

### 14.2 Summary Cards

The page must show:

- Total discussions.
- Decisions made.
- Pending decisions.
- Informational notes.
- This month count.

### 14.3 Discussion Table

Each row must include:

- Discussion title.
- Related surah/ayah.
- Type.
- Participants.
- Status.
- Last activity.
- Actions.

### 14.4 Discussion Types

Supported types:

- Translation Clarification.
- Translation Review.
- Editorial Note.
- Terminology Standard.
- Language Preference.
- Theological Concern.
- General.

### 14.5 Discussion Statuses

Supported statuses:

- Pending Decision.
- Decision Made.
- Informational.
- Needs Input.
- Resolved.

### 14.6 New Discussion

Users must be able to create a new discussion with:

- Title.
- Type.
- Related surah.
- Related ayah.
- Related segment.
- Related glossary term.
- Participants.
- Summary.
- Decision field.
- Action items.

### 14.7 Discussion Detail Panel

The right panel must show selected discussion details:

- Discussion summary.
- Decision.
- Participants.
- Related actions.
- Open Discussion button.

### 14.8 Related Actions

Discussion notes can create related actions such as:

- Update glossary term.
- Apply change to affected verses.
- Create review queue item.
- Schedule follow-up.

### 14.9 Export Discussion Report

Users must be able to export discussion logs as reports.

---

## 15. Calendar / Milestones

### 15.1 Purpose

The Calendar / Milestones page manages review schedules, deadlines, milestones, and project commitments.

### 15.2 Summary Cards

The page must show:

- Upcoming milestones.
- Completed milestones.
- On-track percentage.
- At-risk milestones.
- Next milestone.

### 15.3 Calendar Views

The calendar must support:

- Month view.
- Week view.
- List view.

### 15.4 Calendar Event Types

Supported event types:

- Surah Review.
- Draft Review.
- Translation Review.
- Glossary Review.
- Discussion Review.
- Team Meeting.
- Milestone.
- Reminder.

### 15.5 Event Card Requirements

Calendar event cards must show:

- Event title.
- Date.
- Time if applicable.
- Type.
- Status.
- Related surah/ayah if applicable.

### 15.6 Milestone Timeline

The right panel must show a milestone timeline with:

- Completed milestones.
- Current milestone.
- Future milestones.
- Due dates.
- At-risk indicators.

### 15.7 Add Milestone

Users with permission must be able to add milestones with:

- Title.
- Description.
- Due date.
- Owner.
- Related surah/juz/phase.
- Status.

### 15.8 Milestone Statuses

Milestone statuses:

- Not Started.
- On Track.
- At Risk.
- Completed.
- Delayed.

### 15.9 Export Calendar

Users should be able to export calendar data to ICS or CSV.

---

## 16. Exports

### 16.1 Purpose

The Exports page allows users to export approved content, reports, glossary data, and project backups.

### 16.2 Export Summary Cards

The page must show:

- Total exports.
- Successful exports.
- Exports this month.
- Storage used.

### 16.3 Export Content Types

Users must be able to export:

- Approved content.
- Surah summary.
- Glossary.
- Review reports.
- All project data.
- Discussion reports.
- Version history reports.

### 16.4 Export Scope

Users must choose scope:

- All approved content.
- Selected surahs.
- Date range.
- Selected juz.
- Specific ayah range.

### 16.5 Export Formats

Supported formats:

- PDF.
- DOCX.
- XLSX.
- CSV.
- JSON.
- ZIP package.

### 16.6 Export Options

Options must include:

- Include Arabic text.
- Include Haitian Creole translation.
- Include metadata.
- Include footnotes and references.
- Include review comments.
- Compress export.

Internal comments must be excluded by default unless selected by permitted users.

### 16.7 Preview & Export

The page must include a Preview & Export button.

Clicking it must:

1. Validate export selections.
2. Estimate file size.
3. Generate preview if possible.
4. Generate downloadable file.
5. Add item to recent exports.
6. Create audit log.

### 16.8 Recent Exports

Recent exports list must show:

- Export title.
- Format.
- Date/time.
- File size.
- Download button.

### 16.9 Export Guidelines

The page must show export guidelines:

- Exports include only approved content unless specified.
- Sensitive internal notes excluded by default.
- Large exports may take time.
- Export history is retained for a defined period.

---

## 17. Admin / Settings

### 17.1 Purpose

Admin / Settings allows authorized users to manage platform configuration, users, permissions, workflows, security, backups, integrations, and system health.

### 17.2 Settings Categories

The page must include these categories:

1. General Settings
2. User Management
3. Review Workflow
4. Surah & Content Settings
5. Glossary & Terminology
6. Notification Settings
7. Security & Access
8. Data & Backup
9. Integrations
10. System Logs

### 17.3 General Settings

Admin can manage:

- Platform name.
- Default language.
- Timezone.
- Date format.
- Time format.
- Theme.
- Items per page.

### 17.4 User Management

Admin can:

- Add user.
- Edit user.
- Deactivate user.
- Assign role.
- Reset password if applicable.
- View last login.

### 17.5 Review Workflow Settings

Admin can configure:

- Status stages.
- Approval rules.
- Locking rules.
- Required comments for rejection.
- Required comments for revision.
- Who can final lock content.

### 17.6 Surah & Content Settings

Admin can manage:

- Surah metadata.
- Display preferences.
- Segmentation rules.
- Source text settings.

Arabic source text must be protected from normal edits.

### 17.7 Glossary & Terminology Settings

Admin can configure:

- Glossary categories.
- Term approval workflow.
- Consistency checks.
- Hidden terms.

### 17.8 Notification Settings

Admin can configure notifications for:

- New review assignment.
- Needs revision.
- Approved content.
- Comment mention.
- Due date approaching.
- Export ready.

### 17.9 Security & Access

Admin can configure:

- Password policy.
- 2FA settings.
- Session timeout.
- Role permissions.
- Access logs.

### 17.10 Data & Backup

Admin can manage:

- Backup schedule.
- Manual backup.
- Restore backup.
- Retention settings.
- Export project data.

### 17.11 Integrations

Admin can configure:

- AI provider API key.
- OpenAI/OpenRouter/Anthropic settings.
- Storage settings.
- External calendar settings if added later.

### 17.12 System Logs

Admin can view:

- Audit logs.
- Error logs.
- Export logs.
- Login logs.
- AI generation logs.

### 17.13 System Overview

Admin page must show:

- Total users.
- User roles.
- System uptime.
- Database size.
- Backup schedule.

### 17.14 Platform Preferences

Admin page must show editable preferences:

- Default language.
- Timezone.
- Date format.
- Time format.
- Items per page.
- Theme.

### 17.15 Role Overview

Admin page must show role table:

- Role.
- Users count.
- Access level.
- Manage roles action.

### 17.16 Danger Zone

Admin page must include a restricted Danger Zone with:

- Clear cache.
- Reset system.
- Delete project data.

Danger Zone actions require confirmation and should be restricted.

---

## 18. Mobile Reviewer View

### 18.1 Purpose

The Mobile Reviewer View allows the imam/reviewer to review translations on a phone using a simplified vertical workflow.

### 18.2 Mobile Header

Mobile header must include:

- Menu icon.
- Haitian flag/logo.
- Platform name.
- Notifications.
- User profile.

### 18.3 Mobile Progress

The mobile screen must show:

- Current surah.
- Progress count.
- Percent complete.
- Progress bar.

### 18.4 Ayah Navigation

Mobile must include:

- Previous ayah button.
- Current ayah number.
- Next ayah button.
- Bookmark icon.

### 18.5 Mobile Review Cards

The mobile review flow must show stacked cards:

1. Arabic Text.
2. AI Draft Translation.
3. Reviewer Final Translation.
4. Reviewer Comments.
5. Action Buttons.
6. Autosave Status.

### 18.6 Mobile Arabic Text Card

Must include:

- Arabic text.
- Copy Arabic button.
- Ayah number.

### 18.7 Mobile AI Draft Card

Must include:

- Haitian Creole AI draft.
- AI confidence.
- Generated timestamp.
- Compare button.

### 18.8 Mobile Final Translation Card

Must include:

- Editable final translation field.
- Character count.
- Edited indicator.
- Accuracy reminder.

### 18.9 Mobile Comments

Must include:

- Existing comments.
- Add Comment button.

### 18.10 Mobile Actions

Mobile must include large action buttons:

- Request Revision.
- Approve Translation.

Optional actions:

- Save Draft.
- Needs Discussion.
- Reject.

### 18.11 Mobile Bottom Navigation

Mobile bottom nav must include:

- Dashboard.
- Surahs.
- Review Queue.
- History.
- More.

---

## 19. Notifications

### 19.1 Notification Events

The platform must notify users when:

- New item assigned for review.
- Item marked needs revision.
- Comment added or user mentioned.
- Glossary term needs approval.
- Milestone due soon.
- Export completed.
- Version restored.
- Content approved.
- Content locked.

### 19.2 Notification Types

Supported notification types:

- In-app notification.
- Email notification if enabled later.

### 19.3 Notification Panel

Notifications must show:

- Event title.
- Description.
- Related item.
- Timestamp.
- Mark as read.

---

## 20. Comments and Notes

### 20.1 Comment Types

Supported comment types:

- General comment.
- Internal note.
- Translation concern.
- Theological concern.
- Glossary suggestion.
- Revision request.

### 20.2 Comment Requirements

Each comment must include:

- Author.
- Timestamp.
- Related item.
- Comment type.
- Comment body.

### 20.3 Comment Visibility

Visibility options:

- Internal only.
- Reviewer visible.
- Admin only.
- Public note if approved.

---

## 21. Audit Logging

### 21.1 Required Audit Events

The system must log:

- User login.
- User role changes.
- AI draft generation.
- Translation edits.
- Status changes.
- Approval actions.
- Rejections.
- Version restore.
- Glossary changes.
- Discussion decisions.
- Exports.
- Admin setting changes.
- Backup/restore activity.

### 21.2 Audit Log Fields

Each audit event must include:

- User.
- Action.
- Entity type.
- Entity ID.
- Old value where applicable.
- New value where applicable.
- Timestamp.
- IP/device info if available.

---

## 22. Data Import Requirements

### 22.1 Existing Translation Import

The platform must support importing existing Haitian Creole translations.

Initial supported import methods:

- CSV.
- Manual copy/paste.

Future supported methods:

- DOCX.
- Google Docs.
- PDF with caution.

### 22.2 CSV Import Fields

CSV import should support:

- Surah number.
- Surah name.
- Ayah number.
- Segment number if applicable.
- Haitian Creole translation.
- Notes.

### 22.3 Import Validation

The system must validate:

- Surah exists.
- Ayah exists.
- No missing required fields.
- Duplicate ayah/segment detection.
- Invalid surah/ayah numbers.

### 22.4 Import Behavior

Imported translations should become:

- Imported draft versions.
- Awaiting review status unless otherwise configured.
- Logged in version history.

---

## 23. Content Locking

### 23.1 Final Locking

Approved content may be locked as final.

Final locked content:

- Cannot be edited directly.
- Can be exported.
- Appears in Approved Surah Reader.
- Requires unlock workflow to change.

### 23.2 Unlock Workflow

To unlock content:

1. Admin selects Unlock.
2. System requires reason.
3. System creates audit log.
4. Status changes to In Review or Needs Review.
5. New edits require reapproval.

---

## 24. Error Handling and Validation

### 24.1 Required Validation

The platform must prevent:

- Approving empty translation.
- Exporting unapproved content unless explicitly allowed.
- Deleting source Arabic text accidentally.
- Final locking without approval.
- Editing locked content without unlock.
- Saving glossary term without required fields.

### 24.2 User-Friendly Errors

Errors must be clear and actionable.

Examples:

- "Final translation is required before approval."
- "This segment is locked. Unlock it before editing."
- "A rejection reason is required."
- "Only approved content can be exported in this preset."

---

## 25. Accessibility and Usability Requirements

The platform must:

- Use readable text sizes.
- Support large Arabic display.
- Maintain strong contrast.
- Use clear button labels.
- Avoid hidden critical actions.
- Support keyboard navigation where practical.
- Support mobile review workflow.
- Use plain language for reviewer-facing actions.

---

## 26. MVP Functional Scope

### 26.1 MVP Must Include

The MVP must include:

1. Dashboard.
2. Surah Library.
3. Surah Review Workspace.
4. Review Queue.
5. AI Drafts Workspace.
6. Version History / Diff View.
7. Approved Surah Reader View.
8. Glossary / Terminology Control.
9. Discussion Notes / Decision Log.
10. Calendar / Milestones.
11. Exports.
12. Admin / Settings.
13. Mobile Reviewer View.

### 26.2 MVP Core Workflow

The MVP must support this end-to-end workflow:

1. Admin opens AI Drafts.
2. Admin selects surah/ayah range.
3. Admin generates AI Haitian Creole draft.
4. Admin sends draft to Review Queue.
5. Imam opens Review Queue.
6. Imam clicks Review Now.
7. Imam views Arabic text and AI draft.
8. Imam edits final Haitian Creole translation.
9. Imam saves draft.
10. System creates version history.
11. Imam approves translation.
12. Approved segment appears in progress counts.
13. Final approved surah appears in Approved Surah Reader.
14. Admin exports approved content.

### 26.3 MVP Exclusions

The MVP does not need:

- Public website for readers.
- Audio recitation.
- Full tafsir engine.
- Advanced OCR/PDF parsing.
- Multi-institution review board.
- Native mobile app.
- Complex offline mode.

These can be future enhancements.

---

## 27. Future Enhancements

Potential future enhancements:

- Public reader website.
- Public correction submission form.
- Multi-reviewer approval workflow.
- Tafsir reference panel.
- Arabic word-by-word view.
- Audio recitation.
- Community review mode.
- Advanced AI consistency audits.
- Full print manuscript builder.
- Native iOS/Android app.
- Offline reviewer mode.

---

## 28. Acceptance Criteria

The platform is functionally acceptable when:

1. Users can browse all surahs.
2. Users can open a surah and review ayah/segment content.
3. Admin can generate AI drafts.
4. AI drafts can be sent to review.
5. Reviewer can edit Haitian Creole final translation.
6. Reviewer can approve, request revision, reject, or mark discussion needed.
7. Every saved edit creates version history.
8. Diff view clearly shows changes.
9. Approved content appears in Approved Surah Reader.
10. Glossary terms can be added, edited, approved, and referenced.
11. Discussion decisions can be logged and linked.
12. Calendar milestones can be created and tracked.
13. Approved content can be exported.
14. Admin can manage users/settings.
15. Mobile reviewer flow works for core review actions.
16. Audit logs capture important actions.
17. Locked content cannot be casually edited.

---

## 29. Builder Instruction

When implementing this project, do not treat the screenshots as decorative inspiration only. The approved screenshots define the desired layout, visual hierarchy, page structure, and user experience.

Use the approved design direction consistently across all pages:

- Deep blue sidebar.
- White workspace.
- Clean cards.
- Haitian red only for urgent states.
- Green/gold for approval/final states.
- Large readable Arabic.
- Clear reviewer workflow.
- Minimal clutter.

The platform should prioritize accuracy, traceability, and ease of review over visual novelty.

---

## 30. Final Functional Principle

The platform must make the right workflow easy and the risky workflow difficult.

Easy:

- Review Arabic.
- Edit Haitian Creole.
- Save version.
- Approve with accountability.
- Export approved content.

Difficult:

- Edit source Arabic.
- Approve without text.
- Change locked content.
- Lose version history.
- Export unapproved work accidentally.
- Let AI become the authority.

AI assists.  
The imam reviews.  
The system preserves accountability.  
Only approved work becomes publishable.
