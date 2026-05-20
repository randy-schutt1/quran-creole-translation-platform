// types/database.ts
//
// Hand-authored TypeScript types matching the Supabase schema in
// supabase/migrations/0001_init.sql.
//
// Once a Supabase project is connected, regenerate this file with:
//
//     npx supabase gen types typescript \
//       --project-id <ref> > types/database.ts
//
// Until then, this file is the source of truth for the data layer.
// Keep it in sync if you change the schema.

// =========================================================================
// String-literal unions for CHECK-constrained columns
// =========================================================================

export type RoleName = "admin" | "reviewer" | "translator" | "viewer";

export type RevelationPlace = "Meccan" | "Medinan";

export type SurahStatus =
  | "not_started"
  | "ai_drafted"
  | "in_review"
  | "needs_revision"
  | "approved"
  | "final_locked"
  | "published";

export type SegmentStatus =
  | "not_started"
  | "ai_drafted"
  | "awaiting_review"
  | "in_review"
  | "needs_revision"
  | "needs_discussion"
  | "approved"
  | "approved_pending_lock"
  | "final_locked"
  | "published";

export type Priority = "low" | "medium" | "high" | "urgent";

export type TranslationSourceType =
  | "ai_generated"
  | "human_edit"
  | "imported"
  | "restored"
  | "system_generated";

export type CommentType =
  | "general"
  | "review_note"
  | "scholarly_note"
  | "language_note"
  | "needs_discussion"
  | "approval_note";

export type CommentVisibility = "internal" | "reviewer_only" | "public_note";

export type ApprovalLevel =
  | "initial_review"
  | "scholarly_review"
  | "editorial_review"
  | "final_lock"
  | "publication_ready";

export type ApprovalStatus = "approved" | "rejected" | "needs_revision" | "revoked";

export type GlossaryCategory =
  | "core_beliefs"
  | "names_of_allah"
  | "worship"
  | "key_concepts"
  | "people_and_prophets"
  | "afterlife"
  | "legal_terms"
  | "other";

export type GlossaryStatus =
  | "pending_review"
  | "approved"
  | "needs_update"
  | "deprecated"
  | "hidden";

export type GlossaryFlaggedBy = "system" | "ai" | "reviewer" | "admin";

export type AISuggestionType =
  | "translation_draft"
  | "translation_review"
  | "alternative_wording"
  | "glossary_check"
  | "meaning_check"
  | "readability_check"
  | "theological_warning";

export type AISuggestionStatus =
  | "drafted"
  | "sent_to_review"
  | "accepted"
  | "rejected"
  | "archived";

export type DiscussionType =
  | "translation_review"
  | "terminology_standard"
  | "editorial_note"
  | "language_preference"
  | "clarification"
  | "methodology"
  | "general";

export type DiscussionStatus =
  | "informational"
  | "pending_decision"
  | "decision_made"
  | "superseded";

export type DiscussionLinkObjectType =
  | "surah"
  | "ayah"
  | "segment"
  | "translation_version"
  | "glossary_term"
  | "milestone";

export type CalendarEventType =
  | "review_session"
  | "milestone"
  | "discussion"
  | "deadline"
  | "reminder"
  | "team_meeting";

export type CalendarEventStatus =
  | "scheduled"
  | "completed"
  | "missed"
  | "cancelled"
  | "rescheduled";

export type MilestoneStatus =
  | "not_started"
  | "on_track"
  | "at_risk"
  | "completed"
  | "delayed"
  | "cancelled";

export type ExportType =
  | "approved_content"
  | "surah_summary"
  | "glossary"
  | "review_report"
  | "project_backup"
  | "all_project_data";

export type ExportFormat =
  | "pdf"
  | "docx"
  | "xlsx"
  | "csv"
  | "json"
  | "zip"
  | "markdown"
  | "html";

export type ExportStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed"
  | "expired";

// =========================================================================
// Row types — one interface per table.
// Naming matches Supabase-generated style: <Table> as `Row`, plus `Insert` and `Update`.
// =========================================================================

type ISODateString = string;
type ISODate = string;
type UUID = string;

export interface Profile {
  id: UUID;
  display_name: string;
  email: string;
  avatar_url: string | null;
  default_role: string | null;
  is_active: boolean;
  created_at: ISODateString;
  updated_at: ISODateString;
}

export interface Role {
  id: UUID;
  name: RoleName | string; // db is `text unique`; narrow to RoleName at app boundaries.
  description: string | null;
  created_at: ISODateString;
}

export interface UserRole {
  id: UUID;
  user_id: UUID;
  role_id: UUID;
  created_at: ISODateString;
  created_by: UUID | null;
}

export interface Surah {
  id: UUID;
  surah_number: number;
  name_arabic: string;
  name_english: string;
  name_transliteration: string;
  revelation_place: RevelationPlace | null;
  ayah_count: number;
  juz_start: number | null;
  juz_end: number | null;
  status: SurahStatus;
  completion_percentage: number;
  created_at: ISODateString;
  updated_at: ISODateString;
}

export interface Ayah {
  id: UUID;
  surah_id: UUID;
  surah_number: number;
  ayah_number: number;
  arabic_text: string;
  juz_number: number | null;
  page_number: number | null;
  hizb_number: number | null;
  rub_number: number | null;
  is_source_locked: boolean;
  created_at: ISODateString;
  updated_at: ISODateString;
}

export interface Segment {
  id: UUID;
  surah_id: UUID;
  ayah_id: UUID;
  segment_number: number;
  segment_label: string | null;
  arabic_segment_text: string;
  sort_order: number;
  status: SegmentStatus;
  assigned_to: UUID | null;
  due_date: ISODate | null;
  priority: Priority;
  created_at: ISODateString;
  updated_at: ISODateString;
}

export interface TranslationVersion {
  id: UUID;
  segment_id: UUID;
  version_number: number;
  source_type: TranslationSourceType;
  created_by: UUID | null;
  haitian_creole_text: string;
  translator_notes: string | null;
  change_reason: string | null;
  ai_confidence: number | null;
  is_current: boolean;
  created_at: ISODateString;
}

export interface TranslationCurrent {
  id: UUID;
  segment_id: UUID;
  current_version_id: UUID;
  current_text: string;
  status: SegmentStatus;
  updated_by: UUID | null;
  updated_at: ISODateString;
}

export interface ReviewComment {
  id: UUID;
  segment_id: UUID | null;
  version_id: UUID | null;
  author_id: UUID | null;
  comment_type: CommentType;
  comment_text: string;
  visibility: CommentVisibility;
  created_at: ISODateString;
  updated_at: ISODateString;
}

export interface Approval {
  id: UUID;
  segment_id: UUID;
  version_id: UUID;
  approved_by: UUID | null;
  approval_level: ApprovalLevel;
  approval_status: ApprovalStatus;
  approval_note: string | null;
  approved_at: ISODateString;
}

export interface GlossaryTerm {
  id: UUID;
  arabic_term: string;
  transliteration: string | null;
  root: string | null;
  literal_meaning: string | null;
  haitian_creole_standard: string;
  alternative_terms: string[] | null;
  category: GlossaryCategory | null;
  status: GlossaryStatus;
  notes: string | null;
  usage_guidance: string | null;
  approved_by: UUID | null;
  approved_at: ISODateString | null;
  created_by: UUID | null;
  created_at: ISODateString;
  updated_at: ISODateString;
}

export interface GlossaryUsage {
  id: UUID;
  glossary_term_id: UUID;
  segment_id: UUID;
  detected_text: string | null;
  used_translation: string | null;
  is_consistent: boolean | null;
  flagged_by: GlossaryFlaggedBy | null;
  created_at: ISODateString;
}

export interface AISuggestion {
  id: UUID;
  segment_id: UUID;
  suggestion_type: AISuggestionType;
  provider: string | null;
  model: string | null;
  prompt_version: string | null;
  input_payload: unknown | null;
  output_payload: unknown | null;
  suggested_text: string | null;
  confidence: number | null;
  status: AISuggestionStatus;
  created_by: UUID | null;
  created_at: ISODateString;
}

export interface DiscussionNote {
  id: UUID;
  title: string;
  summary: string | null;
  decision: string | null;
  discussion_type: DiscussionType;
  status: DiscussionStatus;
  participants: UUID[] | null;
  created_by: UUID | null;
  created_at: ISODateString;
  updated_at: ISODateString;
}

export interface DiscussionLink {
  id: UUID;
  discussion_id: UUID;
  object_type: DiscussionLinkObjectType;
  object_id: UUID;
  created_at: ISODateString;
}

export interface CalendarEvent {
  id: UUID;
  title: string;
  description: string | null;
  event_type: CalendarEventType;
  start_time: ISODateString;
  end_time: ISODateString | null;
  related_surah_id: UUID | null;
  related_segment_id: UUID | null;
  assigned_to: UUID | null;
  status: CalendarEventStatus;
  created_by: UUID | null;
  created_at: ISODateString;
  updated_at: ISODateString;
}

export interface Milestone {
  id: UUID;
  title: string;
  description: string | null;
  target_date: ISODate | null;
  completion_percentage: number;
  status: MilestoneStatus;
  owner_id: UUID | null;
  created_by: UUID | null;
  created_at: ISODateString;
  updated_at: ISODateString;
}

export interface Export {
  id: UUID;
  export_type: ExportType;
  export_format: ExportFormat;
  scope_type: string;
  scope_payload: unknown | null;
  file_path: string | null;
  file_size_bytes: number | null;
  status: ExportStatus;
  created_by: UUID | null;
  created_at: ISODateString;
  completed_at: ISODateString | null;
}

export interface AuditLog {
  id: UUID;
  actor_id: UUID | null;
  action: string;
  object_type: string;
  object_id: UUID | null;
  old_value: unknown | null;
  new_value: unknown | null;
  metadata: unknown | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: ISODateString;
}

export interface Setting {
  id: UUID;
  key: string;
  value: unknown | null;
  description: string | null;
  updated_by: UUID | null;
  updated_at: ISODateString;
}

export interface Attachment {
  id: UUID;
  file_name: string;
  file_path: string;
  mime_type: string | null;
  file_size_bytes: number | null;
  uploaded_by: UUID | null;
  related_object_type: string | null;
  related_object_id: UUID | null;
  created_at: ISODateString;
}

// =========================================================================
// Database<T> aggregate shape — compatible with Supabase JS typing pattern.
// Until `supabase gen types` runs, app code can import the Row types directly
// or use Database["public"]["Tables"]["surahs"]["Row"].
// =========================================================================

export interface Database {
  public: {
    Tables: {
      profiles:              { Row: Profile;             Insert: Partial<Profile>             & Pick<Profile, "id" | "display_name" | "email">;  Update: Partial<Profile> };
      roles:                 { Row: Role;                Insert: Pick<Role, "name"> & Partial<Role>;                                                Update: Partial<Role> };
      user_roles:            { Row: UserRole;            Insert: Pick<UserRole, "user_id" | "role_id"> & Partial<UserRole>;                          Update: Partial<UserRole> };
      surahs:                { Row: Surah;               Insert: Partial<Surah>               & Pick<Surah, "surah_number" | "name_arabic" | "name_english" | "name_transliteration" | "ayah_count">; Update: Partial<Surah> };
      ayahs:                 { Row: Ayah;                Insert: Partial<Ayah>                & Pick<Ayah, "surah_id" | "surah_number" | "ayah_number" | "arabic_text">; Update: Partial<Ayah> };
      segments:              { Row: Segment;             Insert: Partial<Segment>             & Pick<Segment, "surah_id" | "ayah_id" | "segment_number" | "arabic_segment_text" | "sort_order">; Update: Partial<Segment> };
      translation_versions:  { Row: TranslationVersion;  Insert: Partial<TranslationVersion>  & Pick<TranslationVersion, "segment_id" | "version_number" | "source_type" | "haitian_creole_text">; Update: Partial<TranslationVersion> };
      translation_current:   { Row: TranslationCurrent;  Insert: Partial<TranslationCurrent>  & Pick<TranslationCurrent, "segment_id" | "current_version_id" | "current_text" | "status">;        Update: Partial<TranslationCurrent> };
      review_comments:       { Row: ReviewComment;       Insert: Partial<ReviewComment>       & Pick<ReviewComment, "comment_text">;                                                              Update: Partial<ReviewComment> };
      approvals:             { Row: Approval;            Insert: Partial<Approval>            & Pick<Approval, "segment_id" | "version_id" | "approval_level" | "approval_status">;               Update: Partial<Approval> };
      glossary_terms:        { Row: GlossaryTerm;        Insert: Partial<GlossaryTerm>        & Pick<GlossaryTerm, "arabic_term" | "haitian_creole_standard">;                                    Update: Partial<GlossaryTerm> };
      glossary_usage:        { Row: GlossaryUsage;       Insert: Partial<GlossaryUsage>       & Pick<GlossaryUsage, "glossary_term_id" | "segment_id">;                                           Update: Partial<GlossaryUsage> };
      ai_suggestions:        { Row: AISuggestion;        Insert: Partial<AISuggestion>        & Pick<AISuggestion, "segment_id" | "suggestion_type">;                                             Update: Partial<AISuggestion> };
      discussion_notes:      { Row: DiscussionNote;      Insert: Partial<DiscussionNote>      & Pick<DiscussionNote, "title" | "discussion_type">;                                                Update: Partial<DiscussionNote> };
      discussion_links:      { Row: DiscussionLink;      Insert: Partial<DiscussionLink>      & Pick<DiscussionLink, "discussion_id" | "object_type" | "object_id">;                              Update: Partial<DiscussionLink> };
      calendar_events:       { Row: CalendarEvent;       Insert: Partial<CalendarEvent>       & Pick<CalendarEvent, "title" | "event_type" | "start_time">;                                      Update: Partial<CalendarEvent> };
      milestones:            { Row: Milestone;           Insert: Partial<Milestone>           & Pick<Milestone, "title">;                                                                         Update: Partial<Milestone> };
      exports:               { Row: Export;              Insert: Partial<Export>              & Pick<Export, "export_type" | "export_format" | "scope_type">;                                    Update: Partial<Export> };
      audit_logs:            { Row: AuditLog;            Insert: Partial<AuditLog>            & Pick<AuditLog, "action" | "object_type">;                                                         Update: Partial<AuditLog> };
      settings:              { Row: Setting;             Insert: Partial<Setting>             & Pick<Setting, "key">;                                                                             Update: Partial<Setting> };
      attachments:           { Row: Attachment;          Insert: Partial<Attachment>          & Pick<Attachment, "file_name" | "file_path">;                                                      Update: Partial<Attachment> };
    };
    Views: Record<string, never>;
    Functions: {
      auth_has_role: { Args: { role_names: string[] }; Returns: boolean };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
