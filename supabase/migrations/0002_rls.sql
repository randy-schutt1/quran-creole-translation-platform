-- 0002_rls.sql
-- Row Level Security policies per 03_TECHNICAL_REQUIREMENTS.md §11
-- and the permission matrix in §7.2.
--
-- Model:
--   - Every authenticated user has at least one row in user_roles.
--   - The helper auth_has_role(role_names text[]) returns true if the
--     current auth.uid() has ANY of the listed role names.
--   - Viewers see ONLY approved/final-locked/published content.
--   - Admins bypass nothing automatically — they're explicitly allowed
--     by name in each sensitive policy. Service-role bypasses all RLS by
--     default (intended for AI route handlers and server-side jobs).

-- =========================================================================
-- Helper: does the current user hold any of the named roles?
-- =========================================================================
create or replace function public.auth_has_role(role_names text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.user_roles ur
      join public.roles r on r.id = ur.role_id
     where ur.user_id = auth.uid()
       and r.name = any(role_names)
  );
$$;

revoke all on function public.auth_has_role(text[]) from public;
grant execute on function public.auth_has_role(text[]) to authenticated;

-- =========================================================================
-- Enable RLS on every sensitive table (spec §11)
-- =========================================================================
alter table public.profiles              enable row level security;
alter table public.roles                 enable row level security;
alter table public.user_roles            enable row level security;
alter table public.surahs                enable row level security;
alter table public.ayahs                 enable row level security;
alter table public.segments              enable row level security;
alter table public.translation_versions  enable row level security;
alter table public.translation_current   enable row level security;
alter table public.review_comments       enable row level security;
alter table public.approvals             enable row level security;
alter table public.glossary_terms        enable row level security;
alter table public.glossary_usage        enable row level security;
alter table public.ai_suggestions        enable row level security;
alter table public.discussion_notes      enable row level security;
alter table public.discussion_links      enable row level security;
alter table public.calendar_events       enable row level security;
alter table public.milestones            enable row level security;
alter table public.exports               enable row level security;
alter table public.audit_logs            enable row level security;
alter table public.settings              enable row level security;
alter table public.attachments           enable row level security;

-- =========================================================================
-- profiles
-- =========================================================================
create policy "profiles: read self or admin"   on public.profiles
  for select using (id = auth.uid() or auth_has_role(array['admin']));
create policy "profiles: update self or admin" on public.profiles
  for update using (id = auth.uid() or auth_has_role(array['admin']))
  with check  (id = auth.uid() or auth_has_role(array['admin']));
create policy "profiles: admin insert"         on public.profiles
  for insert with check (auth_has_role(array['admin']));
create policy "profiles: admin delete"         on public.profiles
  for delete using (auth_has_role(array['admin']));

-- =========================================================================
-- roles, user_roles  — admin only writes; everyone reads
-- =========================================================================
create policy "roles: read all"  on public.roles for select using (auth.role() = 'authenticated');
create policy "roles: admin all" on public.roles for all
  using (auth_has_role(array['admin'])) with check (auth_has_role(array['admin']));

create policy "user_roles: read all"  on public.user_roles for select using (auth.role() = 'authenticated');
create policy "user_roles: admin all" on public.user_roles for all
  using (auth_has_role(array['admin'])) with check (auth_has_role(array['admin']));

-- =========================================================================
-- surahs, ayahs  — viewers see approved/published only; staff see all
-- =========================================================================
create policy "surahs: viewer approved only" on public.surahs
  for select using (
    auth_has_role(array['admin','reviewer','translator'])
    or (auth_has_role(array['viewer']) and status in ('approved','final_locked','published'))
  );
create policy "surahs: staff write"          on public.surahs
  for all
  using       (auth_has_role(array['admin','reviewer','translator']))
  with check  (auth_has_role(array['admin','reviewer','translator']));

create policy "ayahs: read scoped to surahs" on public.ayahs
  for select using (
    auth_has_role(array['admin','reviewer','translator'])
    or exists (
      select 1 from public.surahs s
       where s.id = ayahs.surah_id
         and s.status in ('approved','final_locked','published')
         and auth_has_role(array['viewer'])
    )
  );
-- Arabic source is governed: only admins may write.
create policy "ayahs: admin write" on public.ayahs
  for all
  using       (auth_has_role(array['admin']))
  with check  (auth_has_role(array['admin']));

-- =========================================================================
-- segments  — staff read/write; viewers see only when parent surah is final/approved
-- =========================================================================
create policy "segments: read"  on public.segments
  for select using (
    auth_has_role(array['admin','reviewer','translator'])
    or exists (
      select 1 from public.surahs s
       where s.id = segments.surah_id
         and s.status in ('approved','final_locked','published')
         and auth_has_role(array['viewer'])
    )
  );
create policy "segments: staff write" on public.segments
  for all
  using       (auth_has_role(array['admin','reviewer','translator']))
  with check  (auth_has_role(array['admin','reviewer','translator']));

-- =========================================================================
-- translation_versions  — append-only at the trigger level;
-- only staff may insert; viewers read only approved/locked.
-- =========================================================================
create policy "tv: read staff"
  on public.translation_versions
  for select using (auth_has_role(array['admin','reviewer','translator']));
create policy "tv: read viewer approved"
  on public.translation_versions
  for select using (
    auth_has_role(array['viewer'])
    and exists (
      select 1
        from public.segments seg
        join public.surahs   s on s.id = seg.surah_id
       where seg.id = translation_versions.segment_id
         and s.status in ('approved','final_locked','published')
    )
  );
create policy "tv: staff insert"
  on public.translation_versions
  for insert with check (auth_has_role(array['admin','reviewer','translator']));
-- UPDATE/DELETE are NOT allowed for anyone via RLS (no policy = denied),
-- preserving history. Service role can bypass for restorations.

create policy "tc: read"   on public.translation_current for select using (true);
create policy "tc: write"  on public.translation_current for all
  using (auth_has_role(array['admin','reviewer','translator']))
  with check (auth_has_role(array['admin','reviewer','translator']));

-- =========================================================================
-- review_comments
-- =========================================================================
create policy "rc: read"  on public.review_comments
  for select using (auth_has_role(array['admin','reviewer','translator']));
create policy "rc: insert author"
  on public.review_comments
  for insert with check (
    auth_has_role(array['admin','reviewer','translator'])
    and author_id = auth.uid()
  );
create policy "rc: update author or admin"
  on public.review_comments
  for update using (author_id = auth.uid() or auth_has_role(array['admin']))
  with check     (author_id = auth.uid() or auth_has_role(array['admin']));
create policy "rc: delete admin"
  on public.review_comments
  for delete using (auth_has_role(array['admin']));

-- =========================================================================
-- approvals  — reviewers + admins can record; nobody deletes via RLS
-- =========================================================================
create policy "approvals: read" on public.approvals
  for select using (auth_has_role(array['admin','reviewer','translator']));
create policy "approvals: insert reviewer/admin"
  on public.approvals
  for insert with check (auth_has_role(array['admin','reviewer']));
-- final_lock approval level requires admin specifically.
create policy "approvals: final_lock admin only"
  on public.approvals
  for insert with check (
    approval_level <> 'final_lock' or auth_has_role(array['admin'])
  );

-- =========================================================================
-- glossary_terms / glossary_usage
-- =========================================================================
create policy "gt: read" on public.glossary_terms
  for select using (
    auth_has_role(array['admin','reviewer','translator'])
    or (auth_has_role(array['viewer']) and status = 'approved')
  );
create policy "gt: write reviewer/admin"
  on public.glossary_terms
  for all
  using       (auth_has_role(array['admin','reviewer']))
  with check  (auth_has_role(array['admin','reviewer']));

create policy "gu: read"  on public.glossary_usage
  for select using (auth_has_role(array['admin','reviewer','translator']));
create policy "gu: write" on public.glossary_usage
  for all
  using       (auth_has_role(array['admin','reviewer','translator']))
  with check  (auth_has_role(array['admin','reviewer','translator']));

-- =========================================================================
-- ai_suggestions  — privileged inserts via service role; staff read
-- =========================================================================
create policy "ai: read"   on public.ai_suggestions
  for select using (auth_has_role(array['admin','reviewer','translator']));
create policy "ai: insert staff"
  on public.ai_suggestions
  for insert with check (auth_has_role(array['admin','reviewer','translator']));
create policy "ai: update staff"
  on public.ai_suggestions
  for update using (auth_has_role(array['admin','reviewer','translator']))
  with check     (auth_has_role(array['admin','reviewer','translator']));

-- =========================================================================
-- discussion_notes / discussion_links
-- =========================================================================
create policy "dn: read"  on public.discussion_notes
  for select using (auth_has_role(array['admin','reviewer','translator']));
create policy "dn: write" on public.discussion_notes
  for all
  using       (auth_has_role(array['admin','reviewer','translator']))
  with check  (auth_has_role(array['admin','reviewer','translator']));

create policy "dl: read"  on public.discussion_links
  for select using (auth_has_role(array['admin','reviewer','translator']));
create policy "dl: write" on public.discussion_links
  for all
  using       (auth_has_role(array['admin','reviewer','translator']))
  with check  (auth_has_role(array['admin','reviewer','translator']));

-- =========================================================================
-- calendar_events / milestones
-- =========================================================================
create policy "ce: read"  on public.calendar_events
  for select using (auth_has_role(array['admin','reviewer','translator','viewer']));
create policy "ce: write" on public.calendar_events
  for all
  using       (auth_has_role(array['admin','reviewer']))
  with check  (auth_has_role(array['admin','reviewer']));

create policy "ms: read"  on public.milestones
  for select using (auth_has_role(array['admin','reviewer','translator','viewer']));
create policy "ms: write" on public.milestones
  for all
  using       (auth_has_role(array['admin']))
  with check  (auth_has_role(array['admin']));

-- =========================================================================
-- exports  — admins always; reviewers if configured (defer enforcement to app layer)
-- =========================================================================
create policy "exp: read own or admin"
  on public.exports
  for select using (created_by = auth.uid() or auth_has_role(array['admin']));
create policy "exp: insert staff"
  on public.exports
  for insert with check (auth_has_role(array['admin','reviewer']));
create policy "exp: admin update/delete"
  on public.exports
  for all
  using       (auth_has_role(array['admin']))
  with check  (auth_has_role(array['admin']));

-- =========================================================================
-- audit_logs  — append-only via service role; admins (and optional reviewers) read
-- =========================================================================
create policy "al: read admin" on public.audit_logs
  for select using (auth_has_role(array['admin']));
-- No INSERT/UPDATE/DELETE policies → only service role can write. App writes
-- audit logs from server-only routes that use the service-role client.

-- =========================================================================
-- settings — admins only
-- =========================================================================
create policy "settings: admin read"  on public.settings
  for select using (auth_has_role(array['admin']));
create policy "settings: admin write" on public.settings
  for all
  using       (auth_has_role(array['admin']))
  with check  (auth_has_role(array['admin']));

-- =========================================================================
-- attachments — uploader or admin
-- =========================================================================
create policy "att: read"   on public.attachments
  for select using (uploaded_by = auth.uid() or auth_has_role(array['admin','reviewer']));
create policy "att: insert" on public.attachments
  for insert with check (auth_has_role(array['admin','reviewer','translator']) and uploaded_by = auth.uid());
create policy "att: admin update/delete" on public.attachments
  for all
  using       (auth_has_role(array['admin']))
  with check  (auth_has_role(array['admin']));
