-- 0004_indexes.sql
-- Performance indexes for common query patterns.
-- Only includes indexes not already created implicitly by UNIQUE constraints
-- or PRIMARY KEYs.

-- =========================================================================
-- Foreign-key indexes (Postgres does NOT auto-index FKs)
-- =========================================================================
create index idx_user_roles_user_id              on quran_ht.user_roles(user_id);
create index idx_user_roles_role_id              on quran_ht.user_roles(role_id);

create index idx_ayahs_surah_id                  on quran_ht.ayahs(surah_id);
create index idx_segments_surah_id               on quran_ht.segments(surah_id);
create index idx_segments_ayah_id                on quran_ht.segments(ayah_id);
create index idx_segments_assigned_to            on quran_ht.segments(assigned_to);

create index idx_tv_segment_id                   on quran_ht.translation_versions(segment_id);
create index idx_tv_created_by                   on quran_ht.translation_versions(created_by);

create index idx_tc_current_version_id           on quran_ht.translation_current(current_version_id);

create index idx_rc_segment_id                   on quran_ht.review_comments(segment_id);
create index idx_rc_version_id                   on quran_ht.review_comments(version_id);
create index idx_rc_author_id                    on quran_ht.review_comments(author_id);

create index idx_app_segment_id                  on quran_ht.approvals(segment_id);
create index idx_app_version_id                  on quran_ht.approvals(version_id);
create index idx_app_approved_by                 on quran_ht.approvals(approved_by);

create index idx_glossary_terms_category         on quran_ht.glossary_terms(category);
create index idx_glossary_usage_term_id          on quran_ht.glossary_usage(glossary_term_id);
create index idx_glossary_usage_segment_id       on quran_ht.glossary_usage(segment_id);

create index idx_ai_segment_id                   on quran_ht.ai_suggestions(segment_id);
create index idx_ai_created_by                   on quran_ht.ai_suggestions(created_by);

create index idx_dl_discussion_id                on quran_ht.discussion_links(discussion_id);
create index idx_dl_object                       on quran_ht.discussion_links(object_type, object_id);

create index idx_ce_start_time                   on quran_ht.calendar_events(start_time);
create index idx_ce_related_surah_id             on quran_ht.calendar_events(related_surah_id);
create index idx_ce_related_segment_id           on quran_ht.calendar_events(related_segment_id);
create index idx_ce_assigned_to                  on quran_ht.calendar_events(assigned_to);

create index idx_milestones_target_date          on quran_ht.milestones(target_date);
create index idx_milestones_owner_id             on quran_ht.milestones(owner_id);

create index idx_exports_created_by              on quran_ht.exports(created_by);

create index idx_audit_actor_id                  on quran_ht.audit_logs(actor_id);
create index idx_audit_object                    on quran_ht.audit_logs(object_type, object_id);
create index idx_audit_created_at                on quran_ht.audit_logs(created_at desc);

create index idx_att_uploaded_by                 on quran_ht.attachments(uploaded_by);
create index idx_att_related                     on quran_ht.attachments(related_object_type, related_object_id);

-- =========================================================================
-- Filter / sort indexes for the workspace queries
-- =========================================================================
create index idx_surahs_status                   on quran_ht.surahs(status);
create index idx_segments_status                 on quran_ht.segments(status);
create index idx_segments_priority_status        on quran_ht.segments(priority, status);
create index idx_segments_due_date               on quran_ht.segments(due_date) where due_date is not null;

create index idx_glossary_terms_status           on quran_ht.glossary_terms(status);
create index idx_discussion_notes_status         on quran_ht.discussion_notes(status);
create index idx_calendar_events_status          on quran_ht.calendar_events(status);
create index idx_milestones_status               on quran_ht.milestones(status);
create index idx_exports_status                  on quran_ht.exports(status);

-- Trigram search prep (Phase 4)
create extension if not exists "pg_trgm";

create index idx_ayahs_arabic_trgm
  on quran_ht.ayahs using gin (arabic_text gin_trgm_ops);
