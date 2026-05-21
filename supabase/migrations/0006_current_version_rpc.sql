-- 0006_current_version_rpc.sql
-- Atomic current-version promotion for translation workflow.
--
-- This keeps the append-only `translation_versions` rule intact while making
-- the mutable "which version is current?" pointer a single database operation.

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

insert into quran_ht.settings (key, value, description) values
  ('ai_provider',
    to_jsonb('openrouter'::text),
    'AI provider for draft generation: openrouter or vercel_ai_gateway.'),
  ('ai_model',
    to_jsonb('openai/gpt-4o'::text),
    'Default AI model identifier.'),
  ('ai_model_candidates',
    to_jsonb('openai/gpt-4o, anthropic/claude-sonnet-4.5, google/gemini-2.5-pro'::text),
    'Comma-separated model ids shown in the AI Drafts model selector.'),
  ('ai_temperature',
    to_jsonb('0.3'::text),
    'Default AI draft temperature from 0 to 2.')
on conflict (key) do update
  set description = excluded.description
  where quran_ht.settings.description is distinct from excluded.description;
