# Haitian Creole Qur’an Meanings Translation Review Platform  
# Technical Requirements

**Document Type:** Technical Requirements Specification  
**Project:** Haitian Creole Qur’an Meanings Translation Review Platform  
**Status:** Approved for Build Planning  
**Visual Direction:** Option 1 — Enterprise Blue Command Center  
**Primary Builder Audience:** Codex, Claude Code, Cursor, or other AI-assisted coding agents  
**Document Purpose:** Define the technical architecture, technology stack, database model, APIs, security model, deployment approach, implementation standards, and non-negotiable engineering requirements for building the platform.

---

## 1. Executive Technical Summary

This platform is an internal web application for managing the production, review, approval, versioning, and export of a Haitian Creole translation of the meanings of the Qur’an.

The application must support:

- Arabic Qur’an source text management
- Haitian Creole AI draft generation
- Human reviewer edits and approvals
- Segment-level version history
- Diff comparison with strikeout/addition highlighting
- Glossary and terminology governance
- Review queues and workflow statuses
- Discussion notes and decision logs
- Calendar milestones
- Approved reader views
- Export workflows
- Admin/settings controls
- Mobile reviewer workflow

The system must be built as a secure, scalable, maintainable web application, not as static HTML pages.

---

## 2. Recommended Technology Stack

### 2.1 Primary Stack

Use the following stack unless there is a strong technical reason not to:

```text
Frontend/App Framework: Next.js
UI Library: React
Language: TypeScript
Styling: Tailwind CSS
Component System: shadcn/ui
Backend-as-a-Service: Supabase
Database: PostgreSQL via Supabase
Authentication: Supabase Auth
File Storage: Supabase Storage
AI Provider: OpenAI API and/or OpenRouter API
Hosting: Vercel
Code Repository: GitHub
```

### 2.2 Why This Stack

The project requires:

- Strong frontend interactivity
- Structured relational data
- Authentication and role-based access
- Secure API endpoints
- AI integration
- File storage
- Version history
- Export generation
- Fast deployment

Next.js + Supabase is appropriate because it allows rapid development while still supporting production-grade structure.

---

## 3. Application Architecture

### 3.1 High-Level Architecture

```text
User / Reviewer / Admin
        ↓
Next.js Web Application
        ↓
Server Actions / API Routes
        ↓
Supabase Auth + PostgreSQL + Storage
        ↓
AI Provider APIs
        ↓
Export Generation Services
        ↓
Vercel Hosting
```

### 3.2 Architectural Principles

The platform must follow these principles:

1. **Human approval is authoritative.**
   AI may draft, compare, and suggest, but AI must never approve final translation text.

2. **Arabic source text must be immutable by default.**
   The Arabic Qur’an source text should not be casually editable.

3. **No destructive overwrite of translation text.**
   Every meaningful edit creates a new version.

4. **Approved and locked content requires special handling.**
   Locked content cannot be edited without an explicit unlock action and audit log.

5. **Everything important must be traceable.**
   Translation edits, approvals, exports, glossary updates, and settings changes must be logged.

6. **Reviewer workflow must remain simple.**
   Technical complexity should be hidden behind clean UX.

7. **Mobile workflow must be supported.**
   The imam/reviewer may use a phone, so review actions must work well on mobile.

---

## 4. Repository Structure

Use a clean Next.js app structure.

Recommended repository layout:

```text
/
├── app/
│   ├── dashboard/
│   ├── surahs/
│   │   ├── page.tsx
│   │   └── [surahId]/
│   │       └── page.tsx
│   ├── review-queue/
│   ├── ai-drafts/
│   ├── approved/
│   ├── glossary/
│   ├── calendar/
│   ├── discussion-notes/
│   ├── version-history/
│   ├── exports/
│   ├── admin/
│   ├── api/
│   │   ├── ai/
│   │   ├── exports/
│   │   └── webhooks/
│   ├── layout.tsx
│   └── page.tsx
│
├── components/
│   ├── layout/
│   ├── dashboard/
│   ├── surahs/
│   ├── review/
│   ├── glossary/
│   ├── calendar/
│   ├── exports/
│   ├── admin/
│   └── ui/
│
├── lib/
│   ├── supabase/
│   ├── ai/
│   ├── auth/
│   ├── permissions/
│   ├── diff/
│   ├── exports/
│   ├── validators/
│   └── utils/
│
├── types/
│   ├── database.ts
│   ├── quran.ts
│   ├── translation.ts
│   ├── glossary.ts
│   └── users.ts
│
├── db/
│   ├── migrations/
│   ├── seed/
│   └── schema.sql
│
├── public/
│   ├── assets/
│   └── images/
│
├── docs/
│   ├── 01_BUSINESS_REQUIREMENTS.md
│   ├── 02_FUNCTIONAL_REQUIREMENTS.md
│   └── 03_TECHNICAL_REQUIREMENTS.md
│
├── .env.example
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── README.md
```

---

## 5. Core Application Routes

The following routes are required.

```text
/dashboard
/surahs
/surahs/[surahId]
/review-queue
/ai-drafts
/approved
/approved/[surahId]
/glossary
/calendar
/discussion-notes
/version-history
/exports
/admin
```

Optional future routes:

```text
/login
/profile
/settings
/public/surah/[surahId]
/corrections
```

---

## 6. Authentication Requirements

### 6.1 Authentication Provider

Use Supabase Auth.

The app must support:

- Email/password login
- Password reset
- Session persistence
- Protected routes
- User profile records
- Role-based access control

### 6.2 Initial Access Model

Although early prototypes may use open access, the production-intended system must support login.

Minimum user roles:

```text
Admin
Reviewer
Translator
Viewer
```

### 6.3 Role Definitions

#### Admin

Can:

- Manage users
- Manage roles
- Import source data
- Generate AI drafts
- Edit translation text
- Approve if allowed by configuration
- Lock/unlock content
- Manage glossary
- Manage settings
- Export content
- View audit logs
- Manage backups

#### Reviewer

Can:

- View assigned review items
- Edit reviewer final translation
- Approve segments
- Mark needs revision
- Add comments
- View glossary
- View version history
- Use mobile reviewer view

#### Translator

Can:

- Draft or edit translation text before review
- Add notes
- Send items to review
- View glossary
- Cannot final approve unless specifically granted

#### Viewer

Can:

- View approved content
- View approved reader
- Cannot edit or approve

---

## 7. Authorization Requirements

### 7.1 Permission Model

Implement role-based access checks at both:

1. Application level
2. Database/Supabase Row Level Security level

### 7.2 Permission Matrix

| Feature | Admin | Reviewer | Translator | Viewer |
|---|---:|---:|---:|---:|
| View Dashboard | Yes | Yes | Yes | Limited |
| View Surah Library | Yes | Yes | Yes | Approved only |
| Generate AI Draft | Yes | Optional | Optional | No |
| Edit Draft | Yes | Yes | Yes | No |
| Approve Translation | Optional/Configurable | Yes | No | No |
| Reject / Needs Revision | Yes | Yes | Optional | No |
| Lock Approved Content | Yes | No | No | No |
| Unlock Approved Content | Yes | No | No | No |
| Manage Glossary | Yes | Optional | Suggest only | View only |
| Export Content | Yes | Optional | No | No |
| Manage Users | Yes | No | No | No |
| View Audit Logs | Yes | Optional | No | No |

### 7.3 Locked Content Rule

If a segment or surah has status `final_locked`, it must not be editable unless:

1. Admin unlocks it
2. Admin provides an unlock reason
3. System creates audit log entry
4. Reapproval is required before relocking

---

## 8. Database Requirements

### 8.1 Database System

Use PostgreSQL through Supabase.

### 8.2 Required Tables

Minimum required tables:

```text
profiles
roles
user_roles
surahs
ayahs
segments
translation_versions
translation_current
review_comments
approvals
glossary_terms
glossary_usage
ai_suggestions
discussion_notes
discussion_links
calendar_events
milestones
exports
audit_logs
settings
attachments
```

---

## 9. Database Schema Detail

### 9.1 profiles

Stores user profile information.

Required fields:

```sql
id uuid primary key references auth.users(id)
display_name text not null
email text not null
avatar_url text
default_role text
is_active boolean default true
created_at timestamptz default now()
updated_at timestamptz default now()
```

---

### 9.2 roles

Stores platform roles.

Required fields:

```sql
id uuid primary key default gen_random_uuid()
name text unique not null
description text
created_at timestamptz default now()
```

Seed roles:

```text
admin
reviewer
translator
viewer
```

---

### 9.3 user_roles

Maps users to roles.

Required fields:

```sql
id uuid primary key default gen_random_uuid()
user_id uuid references profiles(id)
role_id uuid references roles(id)
created_at timestamptz default now()
created_by uuid references profiles(id)
```

---

### 9.4 surahs

Stores surah metadata.

Required fields:

```sql
id uuid primary key default gen_random_uuid()
surah_number integer unique not null
name_arabic text not null
name_english text not null
name_transliteration text not null
revelation_place text
ayah_count integer not null
juz_start integer
juz_end integer
status text default 'not_started'
completion_percentage numeric default 0
created_at timestamptz default now()
updated_at timestamptz default now()
```

Allowed statuses:

```text
not_started
ai_drafted
in_review
needs_revision
approved
final_locked
published
```

---

### 9.5 ayahs

Stores ayah-level Arabic source text.

Required fields:

```sql
id uuid primary key default gen_random_uuid()
surah_id uuid references surahs(id)
surah_number integer not null
ayah_number integer not null
arabic_text text not null
juz_number integer
page_number integer
hizb_number numeric
rub_number numeric
is_source_locked boolean default true
created_at timestamptz default now()
updated_at timestamptz default now()
unique(surah_number, ayah_number)
```

---

### 9.6 segments

Stores segment-level breakdowns for translation and review.

Required fields:

```sql
id uuid primary key default gen_random_uuid()
surah_id uuid references surahs(id)
ayah_id uuid references ayahs(id)
segment_number integer not null
segment_label text
arabic_segment_text text not null
sort_order integer not null
status text default 'not_started'
assigned_to uuid references profiles(id)
due_date date
priority text default 'medium'
created_at timestamptz default now()
updated_at timestamptz default now()
```

Allowed segment statuses:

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

Allowed priorities:

```text
low
medium
high
urgent
```

---

### 9.7 translation_versions

Stores every translation version.

This is one of the most important tables.

Required fields:

```sql
id uuid primary key default gen_random_uuid()
segment_id uuid references segments(id)
version_number integer not null
source_type text not null
created_by uuid references profiles(id)
haitian_creole_text text not null
translator_notes text
change_reason text
ai_confidence numeric
is_current boolean default false
created_at timestamptz default now()
```

Allowed source types:

```text
ai_generated
human_edit
imported
restored
system_generated
```

Rules:

- Never overwrite old rows.
- Every meaningful change creates a new row.
- Only one row per segment should have `is_current = true`.
- Version numbers increment by segment.

---

### 9.8 translation_current

Optional performance table for current translation state.

Required fields:

```sql
id uuid primary key default gen_random_uuid()
segment_id uuid references segments(id) unique
current_version_id uuid references translation_versions(id)
current_text text not null
status text not null
updated_by uuid references profiles(id)
updated_at timestamptz default now()
```

This table improves dashboard and review queue performance.

---

### 9.9 review_comments

Stores comments on segments, versions, or discussions.

Required fields:

```sql
id uuid primary key default gen_random_uuid()
segment_id uuid references segments(id)
version_id uuid references translation_versions(id)
author_id uuid references profiles(id)
comment_type text default 'general'
comment_text text not null
visibility text default 'internal'
created_at timestamptz default now()
updated_at timestamptz default now()
```

Allowed comment types:

```text
general
review_note
scholarly_note
language_note
needs_discussion
approval_note
```

Allowed visibility:

```text
internal
reviewer_only
public_note
```

---

### 9.10 approvals

Stores approval records.

Required fields:

```sql
id uuid primary key default gen_random_uuid()
segment_id uuid references segments(id)
version_id uuid references translation_versions(id)
approved_by uuid references profiles(id)
approval_level text not null
approval_status text not null
approval_note text
approved_at timestamptz default now()
```

Allowed approval levels:

```text
initial_review
scholarly_review
editorial_review
final_lock
publication_ready
```

Allowed approval statuses:

```text
approved
rejected
needs_revision
revoked
```

---

### 9.11 glossary_terms

Stores terminology standards.

Required fields:

```sql
id uuid primary key default gen_random_uuid()
arabic_term text not null
transliteration text
root text
literal_meaning text
haitian_creole_standard text not null
alternative_terms text[]
category text
status text default 'pending_review'
notes text
usage_guidance text
approved_by uuid references profiles(id)
approved_at timestamptz
created_by uuid references profiles(id)
created_at timestamptz default now()
updated_at timestamptz default now()
```

Allowed statuses:

```text
pending_review
approved
needs_update
deprecated
hidden
```

Recommended categories:

```text
core_beliefs
names_of_allah
worship
key_concepts
people_and_prophets
afterlife
legal_terms
other
```

---

### 9.12 glossary_usage

Tracks where glossary terms appear.

Required fields:

```sql
id uuid primary key default gen_random_uuid()
glossary_term_id uuid references glossary_terms(id)
segment_id uuid references segments(id)
detected_text text
used_translation text
is_consistent boolean
flagged_by text
created_at timestamptz default now()
```

Allowed flagged_by:

```text
system
ai
reviewer
admin
```

---

### 9.13 ai_suggestions

Stores AI-generated suggestions.

Required fields:

```sql
id uuid primary key default gen_random_uuid()
segment_id uuid references segments(id)
suggestion_type text not null
provider text
model text
prompt_version text
input_payload jsonb
output_payload jsonb
suggested_text text
confidence numeric
status text default 'drafted'
created_by uuid references profiles(id)
created_at timestamptz default now()
```

Allowed suggestion types:

```text
translation_draft
translation_review
alternative_wording
glossary_check
meaning_check
readability_check
theological_warning
```

Allowed statuses:

```text
drafted
sent_to_review
accepted
rejected
archived
```

---

### 9.14 discussion_notes

Stores phone-call decisions, review notes, and decision logs.

Required fields:

```sql
id uuid primary key default gen_random_uuid()
title text not null
summary text
decision text
discussion_type text not null
status text default 'informational'
participants uuid[]
created_by uuid references profiles(id)
created_at timestamptz default now()
updated_at timestamptz default now()
```

Allowed discussion types:

```text
translation_review
terminology_standard
editorial_note
language_preference
clarification
methodology
general
```

Allowed statuses:

```text
informational
pending_decision
decision_made
superseded
```

---

### 9.15 discussion_links

Links discussion notes to project objects.

Required fields:

```sql
id uuid primary key default gen_random_uuid()
discussion_id uuid references discussion_notes(id)
object_type text not null
object_id uuid not null
created_at timestamptz default now()
```

Allowed object types:

```text
surah
ayah
segment
translation_version
glossary_term
milestone
```

---

### 9.16 calendar_events

Stores review meetings, reminders, and scheduled review sessions.

Required fields:

```sql
id uuid primary key default gen_random_uuid()
title text not null
description text
event_type text not null
start_time timestamptz not null
end_time timestamptz
related_surah_id uuid references surahs(id)
related_segment_id uuid references segments(id)
assigned_to uuid references profiles(id)
status text default 'scheduled'
created_by uuid references profiles(id)
created_at timestamptz default now()
updated_at timestamptz default now()
```

Allowed event types:

```text
review_session
milestone
discussion
deadline
reminder
team_meeting
```

Allowed statuses:

```text
scheduled
completed
missed
cancelled
rescheduled
```

---

### 9.17 milestones

Stores project milestones.

Required fields:

```sql
id uuid primary key default gen_random_uuid()
title text not null
description text
target_date date
completion_percentage numeric default 0
status text default 'not_started'
owner_id uuid references profiles(id)
created_by uuid references profiles(id)
created_at timestamptz default now()
updated_at timestamptz default now()
```

Allowed statuses:

```text
not_started
on_track
at_risk
completed
delayed
cancelled
```

---

### 9.18 exports

Stores export records.

Required fields:

```sql
id uuid primary key default gen_random_uuid()
export_type text not null
export_format text not null
scope_type text not null
scope_payload jsonb
file_path text
file_size_bytes bigint
status text default 'pending'
created_by uuid references profiles(id)
created_at timestamptz default now()
completed_at timestamptz
```

Allowed export types:

```text
approved_content
surah_summary
glossary
review_report
project_backup
all_project_data
```

Allowed export formats:

```text
pdf
docx
xlsx
csv
json
zip
markdown
html
```

Allowed statuses:

```text
pending
processing
completed
failed
expired
```

---

### 9.19 audit_logs

Stores system audit logs.

Required fields:

```sql
id uuid primary key default gen_random_uuid()
actor_id uuid references profiles(id)
action text not null
object_type text not null
object_id uuid
old_value jsonb
new_value jsonb
metadata jsonb
ip_address text
user_agent text
created_at timestamptz default now()
```

Examples of actions:

```text
created_translation_version
approved_segment
rejected_segment
locked_segment
unlocked_segment
generated_ai_draft
updated_glossary_term
created_discussion_note
exported_content
updated_user_role
changed_setting
```

---

### 9.20 settings

Stores platform settings.

Required fields:

```sql
id uuid primary key default gen_random_uuid()
key text unique not null
value jsonb
description text
updated_by uuid references profiles(id)
updated_at timestamptz default now()
```

Recommended settings:

```text
platform_name
default_language
timezone
approval_required_levels
ai_provider
ai_model
export_defaults
source_text_locked
public_reader_enabled
```

---

### 9.21 attachments

Stores metadata for uploaded files.

Required fields:

```sql
id uuid primary key default gen_random_uuid()
file_name text not null
file_path text not null
mime_type text
file_size_bytes bigint
uploaded_by uuid references profiles(id)
related_object_type text
related_object_id uuid
created_at timestamptz default now()
```

---

## 10. Database Relationships

### 10.1 Core Qur’an Structure

```text
surahs
  ↓
ayahs
  ↓
segments
  ↓
translation_versions
  ↓
approvals
```

### 10.2 Review Structure

```text
segments
  ↓
translation_versions
  ↓
review_comments
  ↓
approvals
```

### 10.3 Glossary Structure

```text
glossary_terms
  ↓
glossary_usage
  ↓
segments
```

### 10.4 Discussion Structure

```text
discussion_notes
  ↓
discussion_links
  ↓
surah / ayah / segment / glossary_term / version
```

---

## 11. Row Level Security Requirements

Enable RLS on all sensitive tables.

Tables that must have RLS:

```text
profiles
user_roles
surahs
ayahs
segments
translation_versions
translation_current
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

General RLS rules:

- Authenticated users can read data allowed by their role.
- Only admins can manage users, settings, and audit logs.
- Reviewers can read assigned items and update review-related fields.
- Viewers can only read approved/final content.
- AI API routes should perform privileged operations server-side only.

---

## 12. API Requirements

Use Next.js API routes or server actions.

### 12.1 AI API Routes

Required routes:

```text
POST /api/ai/generate-translation
POST /api/ai/review-translation
POST /api/ai/check-consistency
POST /api/ai/suggest-glossary
POST /api/ai/regenerate-segment
```

### 12.2 Translation API Routes

Required routes:

```text
POST /api/translations/save-version
POST /api/translations/approve
POST /api/translations/needs-revision
POST /api/translations/reject
POST /api/translations/restore-version
POST /api/translations/lock
POST /api/translations/unlock
GET  /api/translations/[segmentId]/versions
```

### 12.3 Export API Routes

Required routes:

```text
POST /api/exports/create
GET  /api/exports
GET  /api/exports/[exportId]/download
```

### 12.4 Glossary API Routes

Required routes:

```text
POST /api/glossary/create
POST /api/glossary/update
POST /api/glossary/approve
POST /api/glossary/flag
GET  /api/glossary/search
```

### 12.5 Discussion API Routes

Required routes:

```text
POST /api/discussions/create
POST /api/discussions/update
POST /api/discussions/resolve
GET  /api/discussions
```

---

## 13. AI Integration Requirements

### 13.1 Supported Providers

The system should be designed so the AI provider can be swapped.

Supported initial providers:

```text
OpenAI
OpenRouter
Anthropic via API or OpenRouter
```

### 13.2 AI Provider Abstraction

Create a provider abstraction:

```text
lib/ai/provider.ts
lib/ai/openai.ts
lib/ai/openrouter.ts
lib/ai/prompts.ts
lib/ai/schemas.ts
```

The rest of the app should call an internal AI service, not provider APIs directly.

### 13.3 AI Draft Generation Input

AI draft generation should accept:

```json
{
  "surah_number": 1,
  "ayah_number": 1,
  "segment_id": "uuid",
  "arabic_text": "بسم الله الرحمن الرحيم",
  "glossary_terms": [],
  "translation_style": "clear_haitian_creole",
  "include_alternatives": true,
  "include_translator_notes": true,
  "include_theological_warnings": true
}
```

### 13.4 AI Draft Generation Output

AI output should be structured JSON:

```json
{
  "draft_translation": "Nan non Allah...",
  "alternative_wordings": [
    "..."
  ],
  "translator_notes": [
    "..."
  ],
  "theological_warnings": [
    "..."
  ],
  "glossary_flags": [
    {
      "term": "Allah",
      "guidance": "Do not replace with generic term unless methodology allows."
    }
  ],
  "confidence": 0.92
}
```

### 13.5 AI Rules

AI must not:

- Approve final translations
- Lock segments
- Publish content
- Override reviewer edits
- Rewrite approved content automatically
- Change Arabic source text

AI may:

- Generate draft text
- Suggest alternatives
- Flag consistency issues
- Suggest glossary entries
- Review uploaded translations
- Highlight possible omissions or additions

---

## 14. Prompt Management Requirements

AI prompts must be versioned.

Prompt files should live in:

```text
lib/ai/prompts/
```

Recommended prompt files:

```text
translation-draft-v1.md
translation-review-v1.md
glossary-check-v1.md
meaning-check-v1.md
readability-check-v1.md
theological-warning-v1.md
```

Each AI output should store:

```text
provider
model
prompt_version
input_payload
output_payload
```

This allows traceability.

---

## 15. Diff and Versioning Requirements

### 15.1 Versioning Rule

Every time a translation is saved as a meaningful edit, create a new `translation_versions` record.

Do not overwrite previous versions.

### 15.2 Diff Viewer

The system must support:

- Unified diff
- Inline diff
- Added text highlighting
- Removed text strikeout
- Changed sections summary
- Compare any two versions
- Restore previous version

### 15.3 Recommended Diff Library

Use a JavaScript diff library such as:

```text
diff
jsdiff
```

The library must support word-level comparison.

### 15.4 Restore Version Behavior

When restoring an older version:

1. Do not delete current version.
2. Create a new version with `source_type = restored`.
3. Link or reference restored version in metadata.
4. Update `translation_current`.
5. Add audit log.

---

## 16. Export Requirements

### 16.1 Export Formats

Required formats:

```text
PDF
DOCX
CSV
JSON
ZIP
```

Recommended later formats:

```text
Markdown
HTML
XLSX
```

### 16.2 PDF Generation

Possible libraries:

```text
react-pdf
puppeteer
pdf-lib
```

For MVP, use whichever works reliably with Arabic and Haitian Creole text.

Important: PDF generation must support Arabic RTL text rendering correctly.

### 16.3 DOCX Generation

Possible library:

```text
docx
```

DOCX exports should include:

- Surah metadata
- Arabic text
- Haitian Creole approved translation
- Footnotes if selected
- Approval metadata if selected

### 16.4 CSV/JSON Exports

CSV/JSON exports should support:

- Surah number
- Ayah number
- Segment number
- Arabic text
- Haitian Creole translation
- Status
- Reviewer
- Approved date
- Notes

### 16.5 Export Scope Options

The export system must support:

```text
All approved content
Selected surahs
Selected ayah range
Date range
Glossary only
Review reports
Project backup
```

### 16.6 Export Audit

Every export must create an audit log with:

```text
who exported
when exported
what scope
what format
file path
file size
```

---

## 17. File Storage Requirements

Use Supabase Storage.

Required storage buckets:

```text
exports
imports
attachments
backups
```

Bucket access:

- `exports`: Admin/reviewer download depending on permissions
- `imports`: Admin only
- `attachments`: Role-based access
- `backups`: Admin only

---

## 18. Import Requirements

### 18.1 MVP Import Support

Support CSV import for existing translations.

Required CSV fields:

```text
surah_number
ayah_number
segment_number
haitian_creole_translation
notes
```

### 18.2 Future Import Support

Future support may include:

```text
DOCX
TXT
Markdown
Google Docs copy/paste
PDF extraction
```

### 18.3 Import Validation

Before importing, validate:

- Surah exists
- Ayah exists
- Segment exists or can be created
- Translation text is not empty
- Duplicate rows are flagged
- Import preview is shown before commit

### 18.4 Import Behavior

Imported translations should create `translation_versions` records with:

```text
source_type = imported
created_by = current_user
change_reason = "Imported translation"
```

---

## 19. Dashboard Data Requirements

The dashboard must compute:

```text
total_surahs
completed_surahs
in_progress_surahs
not_started_surahs
awaiting_review_segments
needs_revision_segments
approved_segments
total_segments
overall_completion_percentage
recent_activity
review_queue_snapshot
milestone_progress
```

Dashboard queries should be efficient and avoid excessive client-side computation.

Use:

- SQL views
- RPC functions
- Materialized views if needed later

---

## 20. Status System Requirements

### 20.1 Segment Statuses

Allowed statuses:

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

### 20.2 Surah Statuses

Surah status should be derived from segment statuses when possible.

Allowed statuses:

```text
not_started
ai_drafted
in_review
needs_revision
approved
final_locked
published
```

### 20.3 Status Transition Rules

```text
not_started → ai_drafted
ai_drafted → awaiting_review
awaiting_review → in_review
in_review → needs_revision
in_review → needs_discussion
in_review → approved
approved → approved_pending_lock
approved_pending_lock → final_locked
final_locked → published
```

Admin-only transitions:

```text
final_locked → in_review
published → in_review
```

Those transitions require unlock reason and audit log.

---

## 21. UI Component Requirements

### 21.1 Shared Layout Components

Required components:

```text
AppShell
Sidebar
TopHeader
MobileBottomNav
PageHeader
KpiCard
StatusBadge
ProgressBar
DataTable
SearchInput
FilterDropdown
ActionMenu
ConfirmDialog
ToastNotification
```

### 21.2 Translation Components

Required components:

```text
ArabicTextBlock
HaitianCreoleTextArea
AIDraftCard
ReviewerTranslationEditor
ReviewActionButtons
VersionTimeline
DiffViewer
ApprovalStamp
GlossaryGuidancePanel
CommentThread
```

### 21.3 Export Components

Required components:

```text
ExportTypeCard
ExportFormatSelector
ExportScopeSelector
ExportOptionsChecklist
RecentExportsList
ExportGuidelinesCard
```

---

## 22. Design System Requirements

### 22.1 Visual Style

The app must follow:

```text
Option 1 — Enterprise Blue Command Center
```

Visual identity:

- Deep Haitian blue sidebar
- White workspace
- Subtle red accents
- Gold for approved/final states
- Professional cards
- Clean tables
- Rounded corners
- Soft shadows
- Strong readability

### 22.2 Color Tokens

Recommended Tailwind tokens:

```text
primary-blue: #00209F
deep-navy: #001B5E
haitian-red: #D21034
approval-green: #15803D
warning-orange: #D97706
gold: #D4AF37
background: #F7F9FC
card: #FFFFFF
text-primary: #0F172A
text-secondary: #475569
border: #E2E8F0
```

### 22.3 Status Colors

| Status | Color |
|---|---|
| Not Started | Gray |
| AI Drafted | Blue |
| Awaiting Review | Orange |
| In Review | Blue |
| Needs Revision | Red |
| Needs Discussion | Purple |
| Approved | Green |
| Final Locked | Gold |
| Published | Deep Blue / Gold |

### 22.4 Typography

Use clean modern typography for Latin text.

Recommended:

```text
Inter
Geist
System UI
```

Arabic text should use a readable Arabic font.

Recommended:

```text
Amiri
Noto Naskh Arabic
Scheherazade New
```

Important:

- Arabic should render RTL.
- Arabic text should be larger than normal body text.
- Translation text should be easy to read on long review sessions.

---

## 23. Mobile Requirements

### 23.1 Mobile Reviewer View

The mobile reviewer view must prioritize:

1. Current ayah/segment
2. Arabic text
3. AI draft
4. Final translation editor
5. Comments
6. Request revision / approve buttons
7. Autosave indicator

### 23.2 Mobile Navigation

Use mobile bottom navigation:

```text
Dashboard
Surahs
Review Queue
History
More
```

### 23.3 Mobile UI Rules

- Avoid dense tables on mobile.
- Convert tables to cards.
- Large buttons.
- Sticky approve/revision actions where appropriate.
- Maintain readable Arabic text.
- Avoid horizontal scrolling unless unavoidable.

---

## 24. Accessibility Requirements

The platform should follow basic accessibility best practices:

- Keyboard navigability
- Clear focus states
- Sufficient color contrast
- Labels for form fields
- ARIA labels for icon buttons
- Avoid relying on color alone for status
- Text size controls in reader view
- Dark/light theme support preferred

---

## 25. Audit Logging Requirements

Every critical action must log to `audit_logs`.

Required audited actions:

```text
login
user_role_changed
ai_draft_generated
translation_version_created
translation_approved
translation_rejected
translation_marked_needs_revision
segment_locked
segment_unlocked
surah_locked
surah_unlocked
glossary_term_created
glossary_term_updated
glossary_term_approved
discussion_created
decision_made
export_created
settings_updated
backup_created
```

Audit log must include:

- Actor
- Action
- Object type
- Object ID
- Old value
- New value
- Timestamp
- Metadata

---

## 26. Security Requirements

### 26.1 Secrets

Never expose secret keys in the browser.

Required environment variables:

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
OPENAI_API_KEY
OPENROUTER_API_KEY
ANTHROPIC_API_KEY
EXPORT_SIGNING_SECRET
```

Only `NEXT_PUBLIC_*` variables may be exposed client-side.

### 26.2 Server-Side Operations

The following must run server-side:

- AI API calls
- Export generation
- Admin operations
- Role changes
- Locked content changes
- Database migrations
- Service role actions

### 26.3 Input Validation

All API inputs must be validated.

Recommended validation library:

```text
zod
```

Validation required for:

- Translation edits
- AI generation requests
- Glossary terms
- Discussion notes
- Export requests
- Admin settings
- User role changes

### 26.4 Rate Limiting

AI endpoints should have basic rate limits to prevent accidental runaway usage.

At minimum:

- Per-user AI generation limits
- Per-minute request limits
- Admin override setting

### 26.5 Content Protection

Sensitive internal notes should not appear in public or viewer-facing exports unless explicitly selected.

---

## 27. Backup and Recovery Requirements

### 27.1 Database Backups

Use Supabase backups plus manual export capability.

Admin should be able to create:

```text
Project backup ZIP
Full database JSON export
Approved translation export
Glossary export
```

### 27.2 Backup Schedule

Recommended:

```text
Daily automatic backup
Manual backup before major imports
Manual backup before bulk AI operations
Manual backup before publication export
```

### 27.3 Restore

Full restore may be out of MVP scope, but the data model should support restoration.

At minimum, project backup exports should include:

- Surahs
- Ayahs
- Segments
- Translation versions
- Approvals
- Glossary
- Discussions
- Audit logs
- Exports metadata

---

## 28. Performance Requirements

The platform should remain fast with:

- 114 surahs
- 6,000+ ayahs
- Segment-level records
- Multiple versions per segment
- Thousands of comments and audit logs

### 28.1 Indexes

Add indexes for:

```sql
surahs(surah_number)
ayahs(surah_number, ayah_number)
segments(surah_id)
segments(status)
segments(assigned_to)
translation_versions(segment_id)
translation_versions(is_current)
translation_current(segment_id)
approvals(segment_id)
glossary_terms(arabic_term)
glossary_terms(status)
discussion_notes(status)
calendar_events(start_time)
audit_logs(actor_id)
audit_logs(object_type, object_id)
```

### 28.2 Pagination

Use pagination for:

- Surah table
- Review queue
- Version history
- Glossary
- Discussion notes
- Audit logs
- Exports

### 28.3 Caching

Cache or memoize dashboard totals if performance becomes an issue.

---

## 29. Error Handling Requirements

The system must handle:

- AI API failure
- Supabase connection errors
- Export generation failure
- Invalid import file
- Permission denied
- Session expired
- Locked content edit attempt
- Duplicate glossary term
- Missing source ayah/segment

Errors should be shown in user-friendly language.

Example:

```text
This segment is locked. Ask an admin to unlock it before editing.
```

Not:

```text
403 mutation failed
```

---

## 30. Notification Requirements

MVP notifications may be in-app only.

Notification triggers:

- Segment assigned for review
- Segment marked needs revision
- Segment approved
- Glossary term needs approval
- Discussion decision pending
- Milestone due soon
- Export completed
- AI draft generation completed

Future notification channels:

```text
Email
SMS
WhatsApp
Push notification
```

---

## 31. Testing Requirements

### 31.1 Unit Tests

Test:

- Status transitions
- Permission checks
- Diff generation
- AI response parsing
- Export payload creation
- Import validation
- Glossary consistency checks

Recommended:

```text
Vitest
Jest
```

### 31.2 Component Tests

Test key UI components:

- Review editor
- Diff viewer
- Glossary table
- Export form
- Mobile reviewer view

Recommended:

```text
React Testing Library
```

### 31.3 End-to-End Tests

Test core workflows:

1. Admin generates AI draft.
2. Reviewer edits translation.
3. Reviewer approves segment.
4. Version history shows change.
5. Approved surah reader displays final text.
6. Admin exports approved surah.
7. Locked segment cannot be edited.

Recommended:

```text
Playwright
```

---

## 32. Seed Data Requirements

Initial seed data should include:

### 32.1 Roles

```text
admin
reviewer
translator
viewer
```

### 32.2 Sample Users

```text
Admin User
Imam Reviewer
Translator
Viewer
```

### 32.3 Qur’an Data

Seed at minimum:

```text
Surah Al-Fatihah
Surah Al-Baqarah sample ayahs
Surah Al-Ikhlas
Surah An-Nas
```

For full build:

```text
All 114 surahs
All ayahs
Initial segment records
```

### 32.4 Sample Glossary Terms

```text
Allah
Rabb
Ar-Rahman
Ar-Rahim
Iman
Kufr
Taqwa
Salah
Jannah
Jahannam
```

---

## 33. Environment Setup Requirements

### 33.1 Required Accounts

The project requires:

```text
GitHub account
Vercel account
Supabase account
OpenAI/OpenRouter account
```

### 33.2 Local Development

Required commands should be documented:

```bash
npm install
npm run dev
npm run build
npm run lint
npm run test
```

### 33.3 Environment File

Provide `.env.example`:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENAI_API_KEY=
OPENROUTER_API_KEY=
ANTHROPIC_API_KEY=
EXPORT_SIGNING_SECRET=
```

---

## 34. Deployment Requirements

### 34.1 Hosting

Deploy frontend and API routes on Vercel.

### 34.2 Database

Use Supabase hosted Postgres.

### 34.3 Deployment Environments

Recommended:

```text
local
preview
production
```

### 34.4 CI/CD

GitHub → Vercel deployment.

On pull request:

- Build check
- Lint check
- TypeScript check
- Tests if configured

---

## 35. Documentation Requirements

The repo must include:

```text
README.md
SETUP.md
DATABASE_SCHEMA.md
AI_PROMPTS.md
DEPLOYMENT.md
SECURITY.md
EXPORTS.md
USER_ROLES.md
```

The docs folder must include:

```text
01_BUSINESS_REQUIREMENTS.md
02_FUNCTIONAL_REQUIREMENTS.md
03_TECHNICAL_REQUIREMENTS.md
```

---

## 36. Build Phasing

### Phase 1 — Static UI Implementation

Build approved UI screens with mock data:

- Dashboard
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

### Phase 2 — Supabase Setup

Implement:

- Auth
- Database schema
- RLS
- Seed data
- Basic CRUD

### Phase 3 — Review Workflow

Implement:

- Translation version creation
- Reviewer editing
- Comments
- Approvals
- Status transitions
- Diff viewer
- Approved reader

### Phase 4 — AI Integration

Implement:

- Draft generation
- Regeneration
- AI review
- Glossary consistency checks
- Theological warning notes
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
- Backups
- Lock/unlock flow

---

## 37. Non-Negotiable Technical Requirements

The following must not be compromised:

1. Arabic source text must be protected from casual editing.
2. AI cannot approve final translation.
3. Every meaningful translation edit must create a version record.
4. Approved/final locked segments must not be edited without unlock and audit log.
5. Sensitive API keys must never be exposed client-side.
6. Role-based permissions must protect edit, approval, export, and admin actions.
7. Diff view must show what changed between versions.
8. Exports must only include approved content unless explicitly configured otherwise.
9. The platform must support mobile reviewer workflow.
10. The system must preserve auditability and traceability.

---

## 38. MVP Acceptance Criteria

The MVP is complete when:

1. User can log in.
2. User can view dashboard.
3. User can browse surahs.
4. User can open a surah review workspace.
5. Arabic text displays correctly.
6. AI draft or sample draft displays.
7. Reviewer can edit Haitian Creole final translation.
8. Saving creates a new translation version.
9. Reviewer can approve or mark needs revision.
10. Version history shows previous and current versions.
11. Diff view shows added/removed text.
12. Approved reader shows final approved translation.
13. Glossary page allows viewing and managing core terms.
14. Discussion notes can be created and linked.
15. Calendar milestones can be viewed.
16. Exports page allows at least PDF or CSV export.
17. Admin page shows settings and user/role structure.
18. Mobile reviewer view is usable.
19. Basic RLS/permission model works.
20. Audit logs capture key actions.

---

## 39. Future Enhancements

Future versions may add:

- Public website reader
- Community correction submission
- Multi-reviewer approval workflow
- Audio recitation
- Haitian Creole audio narration
- Advanced tafsir references
- AI semantic consistency checking
- Translation memory
- Full manuscript publishing
- Print-ready formatting
- Offline reviewer mode
- WhatsApp review notifications
- Mobile app wrapper
- Public API for approved translation

---

## 40. Final Technical Direction

Build this as a secure internal production workflow platform.

The system must function as:

```text
A Qur’an meanings translation review operating system
```

not a simple content website.

The core technical backbone is:

```text
Arabic source → segment → AI draft → human edit → version history → approval → final lock → export
```

All code, data structures, permissions, and UI flows must protect that chain.

The technical goal is not just to make the app work.

The goal is to preserve accuracy, accountability, review discipline, and long-term maintainability for a sacred translation effort.
