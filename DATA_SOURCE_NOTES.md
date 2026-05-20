# DATA_SOURCE_NOTES

**Project:** Haitian Creole Qur’an Meanings Translation Review Platform  
**Purpose:** Document the source, handling, verification status, and governance rules for Qur’an source data, translation data, glossary data, and imported reviewer materials.  
**Status:** Initial Draft  
**Rule:** This file must be updated whenever source text, translation imports, glossary standards, segmentation methodology, or reference materials change.

---

## 1. Why This File Exists

This project involves the Arabic Qur’an and a Haitian Creole translation of its meanings.

Because of the sacred nature of the work, the project must document:

- Where the Arabic Qur’an source text comes from
- Whether the Arabic source text has been verified
- Who approved the source text for use
- How surahs, ayahs, and segments are structured
- Where existing Haitian Creole translations come from
- How AI-generated drafts are labeled
- Which reference materials are being used
- What content is approved, draft, imported, or AI-generated

The goal is to prevent confusion later about what source was used, who approved it, and whether the content is final.

---

## 2. Core Source Governance Principle

The Arabic Qur’an source text must be treated as protected source data.

The Haitian Creole text must be treated as a translation of the meanings, not as a replacement for the Arabic Qur’an.

AI-generated text must be treated as a draft or suggestion only.

Human-reviewed and approved text must be clearly distinguished from:

- AI-generated drafts
- Imported drafts
- Unreviewed translations
- Reviewer notes
- Glossary suggestions
- Internal discussion notes

---

## 3. Arabic Qur’an Source Text

### 3.1 Source Status

**Current Status:** To be finalized before production use.

The project may use an Arabic Qur’an source file or dataset during development, but before real publication or final approval, the source must be verified.

### 3.2 Required Arabic Source Fields

The Arabic source dataset should include:

```text
surah_number
surah_name_arabic
surah_name_transliteration
surah_name_english
ayah_number
arabic_text
juz_number, if available
page_number, if available
```

Optional fields:

```text
revelation_place
hizb_number
rub_number
sajdah_marker
uthmani_text
simple_text
```

### 3.3 Arabic Source Verification Checklist

Before using Arabic source text for production:

```text
[ ] Source provider identified
[ ] Source license/usage terms checked
[ ] Text format identified: Uthmani / simple / imla’i
[ ] Surah count verified: 114
[ ] Ayah count verified
[ ] Random sample checked manually
[ ] Surah Al-Fatihah checked manually
[ ] Surah Al-Ikhlas checked manually
[ ] Surah Al-Falaq checked manually
[ ] Surah An-Nas checked manually
[ ] Arabic rendering tested in UI
[ ] Reviewer/imam notified of source
[ ] Source approved for project use
```

### 3.4 Arabic Source Locking Rule

Once imported and approved:

- Arabic source text should be locked by default.
- Regular users must not edit Arabic source text.
- Reviewers must not edit Arabic source text.
- Only an admin may initiate a source correction workflow.
- Any source correction must create an audit log.
- Any source correction must include a reason and reference.

---

## 4. Surah and Ayah Structure

### 4.1 Surah Structure

The platform must support all 114 surahs.

Each surah should include:

```text
surah_number
arabic_name
transliterated_name
english_name
ayah_count
status
completion_percentage
```

### 4.2 Ayah Structure

Each ayah should include:

```text
surah_number
ayah_number
arabic_text
related_segments
current_translation_status
```

### 4.3 Segment Structure

Segments are translation/review units.

A segment may be:

- A full ayah
- Part of a long ayah
- A meaning-based unit within an ayah

Segments must always remain linked to the original surah and ayah.

---

## 5. Segmentation Methodology

### 5.1 Segmentation Principle

Segments should be created to support clarity, reviewability, and readability.

The platform may break ayahs into smaller meaning units when needed, especially for long ayahs.

### 5.2 Segmentation Rules

Segments should follow these rules:

- Do not break Arabic text in a way that distorts meaning.
- Keep each segment tied to its ayah.
- Use complete meaning units where possible.
- Avoid overly tiny fragments that make review inefficient.
- Avoid overly large chunks that make review difficult.
- Segment numbering must preserve original order.

### 5.3 Copyright Caution

Do not copy another published translation’s proprietary segmentation exactly unless permission is granted.

If segmentation is inspired by readability models such as “clear meaning units,” create an original segmentation approach.

### 5.4 Segment Review Status

Each segment may have its own status:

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

---

## 6. Haitian Creole Translation Sources

### 6.1 Existing Imam/Reviewer Translations

The imam/reviewer may already have translated some surahs or ayahs.

These may be imported into the platform.

Accepted import formats:

```text
CSV
TXT
DOCX
Manual copy/paste
Markdown
```

PDF import may be supported later, but it should not be the first import method unless necessary.

### 6.2 Required Import Fields

Preferred CSV/import structure:

```text
surah_number
ayah_number
segment_number
haitian_creole_translation
notes
source_label
```

Example source labels:

```text
imam_existing_translation
human_draft
ai_generated_draft
edited_review_version
approved_translation
```

### 6.3 Imported Translation Rule

Imported translation text must not overwrite existing approved text.

Imported text should create a new translation version with:

```text
source_type = imported
created_by = importing_user
change_reason = Imported existing translation
approval_status = not_approved
```

Unless explicitly confirmed and approved by a reviewer, imported text remains unapproved.

---

## 7. AI-Generated Translation Data

### 7.1 AI Source Labeling

All AI-generated output must be clearly labeled.

AI output should be stored as:

```text
source_type = ai_generated
approval_status = not_approved
```

### 7.2 AI Output Metadata

Every AI suggestion should store:

```text
provider
model
prompt_version
input_payload
output_payload
created_by
created_at
confidence_score, if available
```

### 7.3 AI Draft Warning

AI drafts must not be displayed as final translations.

The UI should clearly indicate:

```text
AI Draft — Requires Human Review
```

### 7.4 AI Governance Rule

AI may suggest.

A qualified human reviewer approves.

---

## 8. Approved Translation Data

### 8.1 Approved Translation Definition

A translation segment is approved only when:

- A human reviewer approves it
- The approved text is linked to a specific translation version
- The approval record includes reviewer identity and timestamp

### 8.2 Final Locked Definition

A segment or surah is final locked only when:

- It has been approved
- It has been intentionally locked
- It is protected from casual editing
- Future changes require unlock reason and reapproval

### 8.3 Publication-Ready Definition

A surah is publication-ready only when:

```text
[ ] All segments are approved
[ ] No segment is marked needs revision
[ ] No segment is marked needs discussion
[ ] Glossary issues are resolved
[ ] Final reader view has been checked
[ ] Export preview has been checked
[ ] Reviewer/imam approval is recorded
[ ] Admin final lock is completed
```

---

## 9. Glossary and Terminology Data

### 9.1 Glossary Purpose

The glossary controls important Arabic terms and their Haitian Creole rendering.

It helps prevent inconsistent translation of key terms.

### 9.2 Glossary Source Categories

Glossary terms may come from:

```text
Arabic Qur’an terms
Reviewer/imam decisions
AI suggestions
Translation discussions
Existing Haitian Creole usage
Scholarly reference review
```

### 9.3 Required Glossary Fields

```text
arabic_term
transliteration
literal_meaning
haitian_creole_standard
alternative_terms
category
status
notes
usage_guidance
approved_by
approved_at
```

### 9.4 Glossary Statuses

```text
pending_review
approved
needs_update
deprecated
hidden
```

### 9.5 Glossary Approval Rule

AI may suggest glossary terms, but a human reviewer/admin must approve terminology standards.

---

## 10. Reference Materials

### 10.1 Reference Material Purpose

Reference materials may be used to support translation understanding, not to blindly copy.

Potential reference types:

```text
Arabic Qur’an source
English translations for comparison
Tafsir references
Arabic dictionaries
Haitian Creole dictionaries
Reviewer notes
Scholarly discussions
```

### 10.2 Reference Use Rule

Reference materials should be used carefully.

Do not copy copyrighted translations or commentary into final outputs unless permitted.

### 10.3 Reference Tracking

When a reference materially affects a translation decision, record it in:

```text
Discussion Notes / Decision Log
Glossary notes
Reviewer comments
Translation version notes
```

---

## 11. Copyright and Licensing Notes

### 11.1 Arabic Source

Before publication, confirm that the Arabic source text is permissible for the intended use.

### 11.2 Translation References

Do not copy proprietary translations, footnotes, or segmentation without permission.

### 11.3 Generated Haitian Creole Text

AI-generated text must be reviewed and edited by a human. The final translation should reflect human review, not unverified machine output.

### 11.4 Public Release

Before any public release:

```text
[ ] Arabic source license checked
[ ] Translation methodology documented
[ ] Review process documented
[ ] Final approval recorded
[ ] Exported text reviewed
[ ] Public correction pathway planned
```

---

## 12. Development Mock Data

During Phase 1 static UI development, mock data may be used.

Mock data rules:

- Clearly label mock data.
- Do not present mock translations as final.
- Avoid fabricating religious claims.
- Use short safe placeholders when needed.
- Do not invent full Qur’an translations as real content.

Recommended mock labels:

```text
Sample Arabic Text
Sample AI Draft
Sample Reviewer Translation
Mock Approval
Demo Status
```

---

## 13. Production Data Readiness Checklist

Before moving from mock data to production data:

```text
[ ] Arabic Qur’an source selected
[ ] Arabic source license/usage checked
[ ] Arabic source imported
[ ] Arabic source verified
[ ] Surah/ayah counts validated
[ ] Segment strategy approved
[ ] Reviewer/imam understands review workflow
[ ] Existing Haitian Creole translations prepared for import
[ ] Glossary seed terms prepared
[ ] AI prompts reviewed
[ ] Data backup procedure established
[ ] Audit logging enabled
```

---

## 14. Current Known Data Sources

Update this section as sources are selected.

### Arabic Qur’an Source

```text
Source Name:
Source URL or File:
Text Type:
License/Usage:
Verified By:
Verification Date:
Status:
Notes:
```

### Existing Haitian Creole Translation Material

```text
Source Name:
Provided By:
Format:
Surahs/Ayahs Covered:
Imported:
Reviewed:
Status:
Notes:
```

### Glossary Sources

```text
Source Name:
Type:
Provided By:
Status:
Notes:
```

### Reference Materials

```text
Source Name:
Type:
Usage:
License/Notes:
Status:
```

---

## 15. Current Data Assumptions

As of initial project setup:

- The platform will eventually contain all 114 surahs.
- Arabic text should be imported from a verified source before production use.
- Surahs may be reviewed gradually.
- Some Haitian Creole translations may already exist and should be imported carefully.
- AI output is draft-only.
- Human approval is required for final translation status.
- Version history must preserve all meaningful changes.
- Glossary decisions should be documented and approved.

---

## 16. Open Data Questions

These questions must be answered before production release:

1. What exact Arabic Qur’an source will be used?
2. What text style will be used: Uthmani, simple Arabic, or both?
3. Who verifies the Arabic source after import?
4. What segmentation method will be approved?
5. Which Haitian Creole register/dialect will be used?
6. Which key Arabic terms will remain untranslated?
7. Which terms will receive footnotes?
8. Which reference translations are allowed for comparison?
9. What is the final review standard before publication?
10. Will a second reviewer be added before public release?

---

## 17. Update Protocol

Update this file whenever:

- A source dataset is selected
- Arabic Qur’an text is imported
- Arabic source text is corrected
- Existing Haitian Creole translations are imported
- Glossary methodology changes
- Translation methodology changes
- Reference materials are added
- Publication source decisions are made
- Copyright/licensing decisions are clarified

Every major data-source decision should also be recorded in:

```text
DECISION_LOG.md
```

Every meaningful data-source change should also be recorded in:

```text
CHANGELOG.md
```

---

## 18. Final Note

This file protects the integrity of the project.

A translation platform can only be trusted if its sources, review process, and final approvals are clear.

Do not allow the project to drift into undocumented source use, unverified text, or unclear approval status.
