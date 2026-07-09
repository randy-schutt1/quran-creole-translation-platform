-- 0007_fix_set_current_is_current_flag.sql
--
-- The live set_current_translation_version() function had drifted from 0006:
-- it upserted translation_current and updated segments.status but NO LONGER set
-- translation_versions.is_current. Because promoteAIDraftToReview() ("Accept &
-- Approve" on an AI draft) relied solely on the RPC to set the flag, accepting
-- an AI draft left is_current unset — so an already-approved ayah showed as
-- "reverted" in the per-ayah workbench (which reads is_current) while the reader
-- (which reads translation_current) still showed its text. See log.md 2026-07-09.
--
-- This re-creates the function to match 0006 (the flag demote/promote restored).
-- Idempotent; safe to re-run.

create or replace function quran_ht.set_current_translation_version(
  p_segment_id uuid,
  p_version_id uuid,
  p_status text default 'in_review',
  p_updated_by uuid default null
)
returns void
language plpgsql
security definer
set search_path = quran_ht, public
as $$
declare
  v_text text;
begin
  select haitian_creole_text
    into v_text
    from quran_ht.translation_versions
   where id = p_version_id
     and segment_id = p_segment_id;

  if v_text is null then
    raise exception 'translation version % does not belong to segment %', p_version_id, p_segment_id;
  end if;

  update quran_ht.translation_versions
     set is_current = false
   where segment_id = p_segment_id
     and is_current = true
     and id <> p_version_id;

  update quran_ht.translation_versions
     set is_current = true
   where id = p_version_id;

  insert into quran_ht.translation_current (
    segment_id,
    current_version_id,
    current_text,
    status,
    updated_by,
    updated_at
  )
  values (
    p_segment_id,
    p_version_id,
    v_text,
    p_status,
    p_updated_by,
    now()
  )
  on conflict (segment_id) do update
    set current_version_id = excluded.current_version_id,
        current_text = excluded.current_text,
        status = excluded.status,
        updated_by = excluded.updated_by,
        updated_at = now();

  update quran_ht.segments
     set status = p_status
   where id = p_segment_id;
end;
$$;

revoke all on function quran_ht.set_current_translation_version(uuid, uuid, text, uuid) from public;
grant execute on function quran_ht.set_current_translation_version(uuid, uuid, text, uuid)
  to authenticated, service_role;
