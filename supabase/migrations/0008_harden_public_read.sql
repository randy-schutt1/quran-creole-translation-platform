-- 0008_harden_public_read.sql
--
-- Closes an unauthenticated read hole found in the 2026-07-09 audit:
--
--   0002_rls.sql granted `select ... to anon` on every table in quran_ht AND
--   gave translation_current a `for select using (true)` policy. The anon key
--   is NEXT_PUBLIC_* (shipped in the JS bundle; /login and /_next/static are
--   served without the password gate), so anyone could call PostgREST directly
--   and dump every current_text — the entire pre-publication corpus —
--   bypassing the shared-password gate entirely.
--
-- The app itself never reads as anon (all reads go through the service-role
-- client), and "viewer" users are authenticated, so revoking anon costs
-- nothing functionally.
--
-- NOTE while you're here: log.md 2026-07-09 found the DEPLOYED
-- set_current_translation_version() had drifted from migration 0006 (it no
-- longer set is_current). If you haven't already, re-run 0007 to restore it,
-- and verify with:
--   select pg_get_functiondef('quran_ht.set_current_translation_version(uuid,uuid,text,uuid)'::regprocedure);
--
-- Idempotent; safe to re-run.

-- 1) translation_current: replace the world-readable policy with the same
--    role-gated shape every other content table uses.
drop policy if exists "tc: read" on quran_ht.translation_current;
create policy "tc: read" on quran_ht.translation_current
  for select using (
    quran_ht.auth_has_role(array['admin','reviewer','translator'])
    or (
      quran_ht.auth_has_role(array['viewer'])
      and exists (
        select 1
          from quran_ht.segments seg
          join quran_ht.surahs   s on s.id = seg.surah_id
         where seg.id = translation_current.segment_id
           and s.status in ('approved','final_locked','published')
      )
    )
  );

-- 2) Belt and suspenders: anon needs no table access at all in this schema.
--    (RLS already blocks anon on every other table because auth_has_role()
--    is false without auth.uid(), but the table-level grant is still wider
--    than needed.)
revoke select on all tables in schema quran_ht from anon;
alter default privileges in schema quran_ht revoke select on tables from anon;
