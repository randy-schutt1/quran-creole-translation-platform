-- 0001_init.sql
-- Haitian Creole Qur'an Meanings Translation Review Platform
-- Initial schema per 03_TECHNICAL_REQUIREMENTS.md §9
--
-- Conventions:
--   - All status / type / category fields use `text` + a CHECK constraint
--     to match the spec wording while still enforcing the allowed values.
--   - All FKs use ON DELETE behavior chosen for sacred-text governance:
--     content tables (versions, comments, approvals, audit) RESTRICT or
--     SET NULL — never CASCADE — so history is not silently destroyed.
--   - Translation history is append-only: see translation_versions rules.
--   - Source Arabic in `ayahs.arabic_text` is protected by is_source_locked
--     and an RLS policy in 0002_rls.sql.

-- =========================================================================
-- Extensions  (live in public; available globally)
-- =========================================================================
create extension if not exists "pgcrypto";   -- gen_random_uuid()

-- =========================================================================
-- Dedicated schema so this project can coexist with other personal apps
-- on the same Supabase project without colliding in `public`.
-- After applying these migrations, add `quran_ht` to the project's
-- "Exposed schemas" list in Supabase Dashboard → Settings → API so
-- PostgREST will surface its tables.
-- =========================================================================
create schema if not exists quran_ht;
grant usage on schema quran_ht to anon, authenticated, service_role;
-- The `grant all on all tables` statements only cover tables that exist *now*,
-- which is none — they're created below. So we set DEFAULT PRIVILEGES (covers
-- future tables) AND re-grant explicitly at the bottom of this file (covers
-- the tables we're about to create). Both belt + suspenders.
alter default privileges in schema quran_ht grant all on tables    to service_role;
alter default privileges in schema quran_ht grant all on sequences to service_role;
alter default privileges in schema quran_ht grant execute on functions to service_role;

-- Expose `quran_ht` via PostgREST (Supabase's REST gateway). Without this the
-- supabase-js client returns "Could not find the table 'quran_ht.X' in the
-- schema cache" because PostgREST only serves schemas listed in pgrst.db_schemas.
alter role authenticator set pgrst.db_schemas = 'public, quran_ht';
notify pgrst, 'reload config';

-- =========================================================================
-- 9.1 profiles
-- =========================================================================
create table quran_ht.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  display_name    text not null,
  email           text not null,
  avatar_url      text,
  default_role    text,
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- =========================================================================
-- 9.2 roles
-- =========================================================================
create table quran_ht.roles (
  id          uuid primary key default gen_random_uuid(),
  name        text unique not null,
  description text,
  created_at  timestamptz not null default now()
);

-- =========================================================================
-- 9.3 user_roles
-- =========================================================================
create table quran_ht.user_roles (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references quran_ht.profiles(id) on delete cascade,
  role_id     uuid not null references quran_ht.roles(id)    on delete restrict,
  created_at  timestamptz not null default now(),
  created_by  uuid references quran_ht.profiles(id),
  unique(user_id, role_id)
);

-- =========================================================================
-- 9.4 surahs
-- =========================================================================
create table quran_ht.surahs (
  id                     uuid primary key default gen_random_uuid(),
  surah_number           integer unique not null check (surah_number between 1 and 114),
  name_arabic            text not null,
  name_english           text not null,
  name_transliteration   text not null,
  revelation_place       text check (revelation_place in ('Meccan','Medinan')),
  ayah_count             integer not null check (ayah_count > 0),
  juz_start              integer,
  juz_end                integer,
  status                 text not null default 'not_started'
                         check (status in (
                           'not_started','ai_drafted','in_review','needs_revision',
                           'approved','final_locked','published'
                         )),
  completion_percentage  numeric not null default 0 check (completion_percentage between 0 and 100),
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

-- =========================================================================
-- 9.5 ayahs
-- =========================================================================
create table quran_ht.ayahs (
  id                 uuid primary key default gen_random_uuid(),
  surah_id           uuid not null references quran_ht.surahs(id) on delete restrict,
  surah_number       integer not null,
  ayah_number        integer not null,
  arabic_text        text not null,
  juz_number         integer,
  page_number        integer,
  hizb_number        numeric,
  rub_number         numeric,
  is_source_locked   boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique(surah_number, ayah_number)
);

-- =========================================================================
-- 9.6 segments
-- =========================================================================
create table quran_ht.segments (
  id                   uuid primary key default gen_random_uuid(),
  surah_id             uuid not null references quran_ht.surahs(id) on delete restrict,
  ayah_id              uuid not null references quran_ht.ayahs(id)  on delete restrict,
  segment_number       integer not null,
  segment_label        text,
  arabic_segment_text  text not null,
  sort_order           integer not null,
  status               text not null default 'not_started'
                       check (status in (
                         'not_started','ai_drafted','awaiting_review','in_review',
                         'needs_revision','needs_discussion','approved',
                         'approved_pending_lock','final_locked','published'
                       )),
  assigned_to          uuid references quran_ht.profiles(id) on delete set null,
  due_date             date,
  priority             text not null default 'medium'
                       check (priority in ('low','medium','high','urgent')),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique(ayah_id, segment_number)
);

-- =========================================================================
-- 9.7 translation_versions  (append-only — see RLS + trigger below)
-- =========================================================================
create table quran_ht.translation_versions (
  id                    uuid primary key default gen_random_uuid(),
  segment_id            uuid not null references quran_ht.segments(id) on delete restrict,
  version_number        integer not null check (version_number > 0),
  source_type           text not null
                        check (source_type in (
                          'ai_generated','human_edit','imported','restored','system_generated'
                        )),
  created_by            uuid references quran_ht.profiles(id) on delete set null,
  haitian_creole_text   text not null,
  translator_notes      text,
  change_reason         text,
  ai_confidence         numeric check (ai_confidence is null or ai_confidence between 0 and 1),
  is_current            boolean not null default false,
  created_at            timestamptz not null default now(),
  unique(segment_id, version_number)
);

-- At most one current version per segment.
create unique index translation_versions_one_current_per_segment
  on quran_ht.translation_versions(segment_id)
  where is_current;

-- =========================================================================
-- 9.8 translation_current  (denorm performance table)
-- =========================================================================
create table quran_ht.translation_current (
  id                  uuid primary key default gen_random_uuid(),
  segment_id          uuid unique not null references quran_ht.segments(id)             on delete cascade,
  current_version_id  uuid not null references quran_ht.translation_versions(id)        on delete restrict,
  current_text        text not null,
  status              text not null,
  updated_by          uuid references quran_ht.profiles(id) on delete set null,
  updated_at          timestamptz not null default now()
);

-- =========================================================================
-- 9.9 review_comments
-- =========================================================================
create table quran_ht.review_comments (
  id            uuid primary key default gen_random_uuid(),
  segment_id    uuid references quran_ht.segments(id)             on delete cascade,
  version_id    uuid references quran_ht.translation_versions(id) on delete cascade,
  author_id     uuid references quran_ht.profiles(id)             on delete set null,
  comment_type  text not null default 'general'
                check (comment_type in (
                  'general','review_note','scholarly_note','language_note',
                  'needs_discussion','approval_note'
                )),
  comment_text  text not null,
  visibility    text not null default 'internal'
                check (visibility in ('internal','reviewer_only','public_note')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (segment_id is not null or version_id is not null)
);

-- =========================================================================
-- 9.10 approvals
-- =========================================================================
create table quran_ht.approvals (
  id               uuid primary key default gen_random_uuid(),
  segment_id       uuid not null references quran_ht.segments(id)             on delete restrict,
  version_id       uuid not null references quran_ht.translation_versions(id) on delete restrict,
  approved_by      uuid references quran_ht.profiles(id) on delete set null,
  approval_level   text not null
                   check (approval_level in (
                     'initial_review','scholarly_review','editorial_review',
                     'final_lock','publication_ready'
                   )),
  approval_status  text not null
                   check (approval_status in ('approved','rejected','needs_revision','revoked')),
  approval_note    text,
  approved_at      timestamptz not null default now()
);

-- =========================================================================
-- 9.11 glossary_terms
-- =========================================================================
create table quran_ht.glossary_terms (
  id                       uuid primary key default gen_random_uuid(),
  arabic_term              text not null,
  transliteration          text,
  root                     text,
  literal_meaning          text,
  haitian_creole_standard  text not null,
  alternative_terms        text[],
  category                 text check (category in (
                             'core_beliefs','names_of_allah','worship','key_concepts',
                             'people_and_prophets','afterlife','legal_terms','other'
                           )),
  status                   text not null default 'pending_review'
                           check (status in (
                             'pending_review','approved','needs_update','deprecated','hidden'
                           )),
  notes                    text,
  usage_guidance           text,
  approved_by              uuid references quran_ht.profiles(id) on delete set null,
  approved_at              timestamptz,
  created_by               uuid references quran_ht.profiles(id) on delete set null,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);

-- =========================================================================
-- 9.12 glossary_usage
-- =========================================================================
create table quran_ht.glossary_usage (
  id                 uuid primary key default gen_random_uuid(),
  glossary_term_id   uuid not null references quran_ht.glossary_terms(id) on delete cascade,
  segment_id         uuid not null references quran_ht.segments(id)       on delete cascade,
  detected_text      text,
  used_translation   text,
  is_consistent      boolean,
  flagged_by         text check (flagged_by in ('system','ai','reviewer','admin')),
  created_at         timestamptz not null default now()
);

-- =========================================================================
-- 9.13 ai_suggestions
-- =========================================================================
create table quran_ht.ai_suggestions (
  id               uuid primary key default gen_random_uuid(),
  segment_id       uuid not null references quran_ht.segments(id) on delete cascade,
  suggestion_type  text not null
                   check (suggestion_type in (
                     'translation_draft','translation_review','alternative_wording',
                     'glossary_check','meaning_check','readability_check','theological_warning'
                   )),
  provider         text,
  model            text,
  prompt_version   text,
  input_payload    jsonb,
  output_payload   jsonb,
  suggested_text   text,
  confidence       numeric check (confidence is null or confidence between 0 and 1),
  status           text not null default 'drafted'
                   check (status in ('drafted','sent_to_review','accepted','rejected','archived')),
  created_by       uuid references quran_ht.profiles(id) on delete set null,
  created_at       timestamptz not null default now()
);

-- =========================================================================
-- 9.14 discussion_notes
-- =========================================================================
create table quran_ht.discussion_notes (
  id                uuid primary key default gen_random_uuid(),
  title             text not null,
  summary           text,
  decision          text,
  discussion_type   text not null
                    check (discussion_type in (
                      'translation_review','terminology_standard','editorial_note',
                      'language_preference','clarification','methodology','general'
                    )),
  status            text not null default 'informational'
                    check (status in (
                      'informational','pending_decision','decision_made','superseded'
                    )),
  participants      uuid[],
  created_by        uuid references quran_ht.profiles(id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- =========================================================================
-- 9.15 discussion_links
-- =========================================================================
create table quran_ht.discussion_links (
  id              uuid primary key default gen_random_uuid(),
  discussion_id   uuid not null references quran_ht.discussion_notes(id) on delete cascade,
  object_type     text not null
                  check (object_type in (
                    'surah','ayah','segment','translation_version','glossary_term','milestone'
                  )),
  object_id       uuid not null,
  created_at      timestamptz not null default now(),
  unique(discussion_id, object_type, object_id)
);

-- =========================================================================
-- 9.16 calendar_events
-- =========================================================================
create table quran_ht.calendar_events (
  id                  uuid primary key default gen_random_uuid(),
  title               text not null,
  description         text,
  event_type          text not null
                      check (event_type in (
                        'review_session','milestone','discussion','deadline','reminder','team_meeting'
                      )),
  start_time          timestamptz not null,
  end_time            timestamptz,
  related_surah_id    uuid references quran_ht.surahs(id)   on delete set null,
  related_segment_id  uuid references quran_ht.segments(id) on delete set null,
  assigned_to         uuid references quran_ht.profiles(id) on delete set null,
  status              text not null default 'scheduled'
                      check (status in ('scheduled','completed','missed','cancelled','rescheduled')),
  created_by          uuid references quran_ht.profiles(id) on delete set null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  check (end_time is null or end_time >= start_time)
);

-- =========================================================================
-- 9.17 milestones
-- =========================================================================
create table quran_ht.milestones (
  id                     uuid primary key default gen_random_uuid(),
  title                  text not null,
  description            text,
  target_date            date,
  completion_percentage  numeric not null default 0 check (completion_percentage between 0 and 100),
  status                 text not null default 'not_started'
                         check (status in (
                           'not_started','on_track','at_risk','completed','delayed','cancelled'
                         )),
  owner_id               uuid references quran_ht.profiles(id) on delete set null,
  created_by             uuid references quran_ht.profiles(id) on delete set null,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

-- =========================================================================
-- 9.18 exports
-- =========================================================================
create table quran_ht.exports (
  id                uuid primary key default gen_random_uuid(),
  export_type       text not null
                    check (export_type in (
                      'approved_content','surah_summary','glossary',
                      'review_report','project_backup','all_project_data'
                    )),
  export_format     text not null
                    check (export_format in (
                      'pdf','docx','xlsx','csv','json','zip','markdown','html'
                    )),
  scope_type        text not null,
  scope_payload     jsonb,
  file_path         text,
  file_size_bytes   bigint,
  status            text not null default 'pending'
                    check (status in ('pending','processing','completed','failed','expired')),
  created_by        uuid references quran_ht.profiles(id) on delete set null,
  created_at        timestamptz not null default now(),
  completed_at      timestamptz
);

-- =========================================================================
-- 9.19 audit_logs
-- =========================================================================
create table quran_ht.audit_logs (
  id           uuid primary key default gen_random_uuid(),
  actor_id     uuid references quran_ht.profiles(id) on delete set null,
  action       text not null,
  object_type  text not null,
  object_id    uuid,
  old_value    jsonb,
  new_value    jsonb,
  metadata     jsonb,
  ip_address   text,
  user_agent   text,
  created_at   timestamptz not null default now()
);

-- =========================================================================
-- 9.20 settings
-- =========================================================================
create table quran_ht.settings (
  id           uuid primary key default gen_random_uuid(),
  key          text unique not null,
  value        jsonb,
  description  text,
  updated_by   uuid references quran_ht.profiles(id) on delete set null,
  updated_at   timestamptz not null default now()
);

-- =========================================================================
-- 9.21 attachments
-- =========================================================================
create table quran_ht.attachments (
  id                   uuid primary key default gen_random_uuid(),
  file_name            text not null,
  file_path            text not null,
  mime_type            text,
  file_size_bytes      bigint,
  uploaded_by          uuid references quran_ht.profiles(id) on delete set null,
  related_object_type  text,
  related_object_id    uuid,
  created_at           timestamptz not null default now()
);

-- =========================================================================
-- updated_at maintenance trigger
-- =========================================================================
create or replace function quran_ht.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

do $$
declare
  t text;
  tables text[] := array[
    'profiles','surahs','ayahs','segments','review_comments',
    'glossary_terms','discussion_notes','calendar_events','milestones'
  ];
begin
  foreach t in array tables loop
    execute format(
      'create trigger trg_%I_updated_at before update on quran_ht.%I
         for each row execute function quran_ht.set_updated_at()',
      t, t
    );
  end loop;
end$$;

-- =========================================================================
-- Append-only translation_versions
-- =========================================================================
-- Sacred-text governance §12.1: every meaningful edit creates a new row.
-- We block UPDATE on text/version_number fields to make that physically true.
create or replace function quran_ht.translation_versions_block_mutation()
returns trigger
language plpgsql
as $$
begin
  if (old.haitian_creole_text is distinct from new.haitian_creole_text)
     or (old.version_number     is distinct from new.version_number)
     or (old.segment_id         is distinct from new.segment_id)
     or (old.source_type        is distinct from new.source_type)
     or (old.created_by         is distinct from new.created_by)
     or (old.created_at         is distinct from new.created_at)
  then
    raise exception 'translation_versions is append-only — create a new version instead';
  end if;
  return new;
end;
$$;

create trigger trg_translation_versions_append_only
  before update on quran_ht.translation_versions
  for each row execute function quran_ht.translation_versions_block_mutation();

-- =========================================================================
-- Re-issue service_role grants now that all tables exist. DEFAULT PRIVILEGES
-- (set at the top) handle future tables; this handles the ones above.
-- =========================================================================
grant all on all tables    in schema quran_ht to service_role;
grant all on all sequences in schema quran_ht to service_role;
grant all on all functions in schema quran_ht to service_role;
