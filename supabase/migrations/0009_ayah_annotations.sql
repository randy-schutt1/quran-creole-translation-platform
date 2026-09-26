-- 0009_ayah_annotations.sql
--
-- Reader annotations: per-ayah comments and colored highlights left on the
-- reading view (/read). Powers the "select a word/phrase → pick a color →
-- add a comment" flow (Word-style highlight + margin comment) plus plain
-- whole-ayah comments.
--
-- Written by ANY authenticated gate role, including comment-only volunteers
-- (role "commenter") — this is the one write surface volunteers get besides
-- discussion notes. The app writes/reads via the service-role client (the
-- shared-password gate bypasses RLS), so RLS here is a default-deny backstop.

create table if not exists quran_ht.ayah_annotations (
  id            uuid primary key default gen_random_uuid(),
  surah_number  int  not null check (surah_number between 1 and 114),
  ayah_number   int  not null check (ayah_number >= 1),
  -- which text the highlight/comment is anchored to
  target        text not null default 'creole' check (target in ('creole','arabic')),
  -- character range within the target text. NULL/NULL = whole-ayah comment.
  start_offset  int  check (start_offset >= 0),
  end_offset    int  check (end_offset >= 0),
  -- the exact substring highlighted (kept verbatim so the quote survives even
  -- if the underlying translation text is later re-versioned and offsets drift)
  selected_text text,
  color         text check (color in ('yellow','pink','blue','green','red')),
  comment       text,
  -- free-text author label from the shared-gate actor cookie
  author_label  text,
  status        text not null default 'open' check (status in ('open','resolved')),
  created_by    uuid references quran_ht.profiles(id) on delete set null,
  resolved_by   text,
  resolved_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  -- a row is either a highlight (both offsets set, end>start) or a whole-ayah
  -- comment (both offsets null)
  constraint ayah_annotations_range_ck check (
    (start_offset is null and end_offset is null) or
    (start_offset is not null and end_offset is not null and end_offset > start_offset)
  ),
  -- must carry a comment, a highlight, or both — never an empty row
  constraint ayah_annotations_nonempty_ck check (
    comment is not null or start_offset is not null
  )
);

create index if not exists idx_ayah_annotations_surah_ayah
  on quran_ht.ayah_annotations (surah_number, ayah_number);
create index if not exists idx_ayah_annotations_status
  on quran_ht.ayah_annotations (status);

-- updated_at maintenance (reuses the shared trigger fn from 0001)
drop trigger if exists trg_ayah_annotations_updated_at on quran_ht.ayah_annotations;
create trigger trg_ayah_annotations_updated_at
  before update on quran_ht.ayah_annotations
  for each row execute function quran_ht.set_updated_at();

-- RLS: default-deny backstop. The app uses the service-role client (which
-- bypasses RLS); these policies only matter for the optional Supabase-auth
-- path. Volunteers/commenters may read + create; reviewers/admins may resolve.
alter table quran_ht.ayah_annotations enable row level security;

-- Schema-qualify auth_has_role — it lives in quran_ht, and the SQL editor's
-- default search_path is `public`, so the unqualified name won't resolve.
create policy "aa: read" on quran_ht.ayah_annotations
  for select using (quran_ht.auth_has_role(array['admin','reviewer','translator','commenter']));
create policy "aa: insert" on quran_ht.ayah_annotations
  for insert with check (quran_ht.auth_has_role(array['admin','reviewer','translator','commenter']));
create policy "aa: update" on quran_ht.ayah_annotations
  for update using (quran_ht.auth_has_role(array['admin','reviewer']))
             with check (quran_ht.auth_has_role(array['admin','reviewer']));
create policy "aa: delete" on quran_ht.ayah_annotations
  for delete using (quran_ht.auth_has_role(array['admin']));
