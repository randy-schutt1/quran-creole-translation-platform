-- 0004_indexes.sql
-- Performance indexes for common query patterns.
-- Only includes indexes not already created implicitly by UNIQUE constraints
-- or PRIMARY KEYs.

-- =========================================================================
-- Foreign-key indexes (Postgres does NOT auto-index FKs)
-- =========================================================================
create index idx_user_roles_user_id              on public.user_roles(user_id);
create index idx_user_roles_role_id              on public.user_roles(role_id);

create index idx_ayahs_surah_id                  on public.ayahs(surah_id);
create index idx_segments_surah_id               on public.segments(surah_id);
create index idx_segments_ayah_id                on public.segments(ayah_id);
create index idx_segments_assigned_to            on public.segments(assigned_to);

create index idx_tv_segment_id                   on public.translation_versions(segment_id);
create index idx_tv_created_by                   on public.translation_versions(created_by);

create index idx_tc_current_version_id           on public.translation_current(current_version_id);

create index idx_rc_segment_id                   on public.review_comments(segment_id);
create index idx_rc_version_id                   on public.review_comments(version_id);
create index idx_rc_author_id                    on public.review_comments(author_id);

create index idx_app_segment_id                  on public.approvals(segment_id);
create index idx_app_version_id                  on public.approvals(version_id);
create index idx_app_approved_by                 on public.approvals(approved_by);

create index idx_glossary_terms_category         on public.glossary_terms(category);
create index idx_glossary_usage_term_id          on public.glossary_usage(glossary_term_id);
create index idx_glossary_usage_segment_id       on public.glossary_usage(segment_id);

create index idx_ai_segment_id                   on public.ai_suggestions(segment_id);
create index idx_ai_created_by                   on public.ai_suggestions(created_by);

create index idx_dl_discussion_id                on public.discussion_links(discussion_id);
create index idx_dl_object                       on public.discussion_links(object_type, object_id);

create index idx_ce_start_time                   on public.calendar_events(start_time);
create index idx_ce_related_surah_id             on public.calendar_events(related_surah_id);
create index idx_ce_related_segment_id           on public.calendar_events(related_segment_id);
create index idx_ce_assigned_to                  on public.calendar_events(assigned_to);

create index idx_milestones_target_date          on public.milestones(target_date);
create index idx_milestones_owner_id             on public.milestones(owner_id);

create index idx_exports_created_by              on public.exports(created_by);

create index idx_audit_actor_id                  on public.audit_logs(actor_id);
create index idx_audit_object                    on public.audit_logs(object_type, object_id);
create index idx_audit_created_at                on public.audit_logs(created_at desc);

create index idx_att_uploaded_by                 on public.attachments(uploaded_by);
create index idx_att_related                     on public.attachments(related_object_type, related_object_id);

-- =========================================================================
-- Filter / sort indexes for the workspace queries
-- =========================================================================
create index idx_surahs_status                   on public.surahs(status);
create index idx_segments_status                 on public.segments(status);
create index idx_segments_priority_status        on public.segments(priority, status);
create index idx_segments_due_date               on public.segments(due_date) where due_date is not null;

create index idx_glossary_terms_status           on public.glossary_terms(status);
create index idx_discussion_notes_status         on public.discussion_notes(status);
create index idx_calendar_events_status          on public.calendar_events(status);
create index idx_milestones_status               on public.milestones(status);
create index idx_exports_status                  on public.exports(status);

-- Trigram search prep (Phase 4)
create extension if not exists "pg_trgm";

create index idx_ayahs_arabic_trgm
  on public.ayahs using gin (arabic_text gin_trgm_ops);
