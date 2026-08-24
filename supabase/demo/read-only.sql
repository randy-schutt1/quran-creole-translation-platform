-- Demo read-only lockdown.
--
-- RUN THIS ONLY ON THE DEMO SUPABASE PROJECT. It is deliberately NOT safe to
-- run against the real one: it strips write access from every client role in
-- the schema, permanently, for existing and future tables.
--
-- This is the deepest of the three read-only layers. The app also wraps its
-- Supabase clients (see the demo/read-only module) and shows a banner, but
-- those are in-process; this one holds even if someone talks to the REST API
-- directly with the anon key printed in the page source.
--
-- Reads are untouched: SELECT stays granted, and existing RLS SELECT policies
-- still decide which rows a visitor sees.

do $$
declare
  target_schema text := 'quran_ht';
begin
  -- 1. Existing tables and views.
  execute format(
    'revoke insert, update, delete, truncate on all tables in schema %I from anon, authenticated',
    target_schema
  );

  -- 2. Sequences — no nextval means no smuggled inserts.
  execute format(
    'revoke usage, update on all sequences in schema %I from anon, authenticated',
    target_schema
  );

  -- 3. Functions. A security-definer function is the classic way a write
  --    sneaks past table grants, so nothing in the schema stays callable
  --    except what is re-granted by hand below.
  execute format(
    'revoke execute on all functions in schema %I from anon, authenticated',
    target_schema
  );

  -- 4. Anything created later inherits the same lockdown.
  execute format(
    'alter default privileges in schema %I revoke insert, update, delete on tables from anon, authenticated',
    target_schema
  );
  execute format(
    'alter default privileges in schema %I revoke execute on functions from anon, authenticated',
    target_schema
  );
end
$$;

-- Re-grant execute on read-only helper functions here, one at a time, if the
-- app needs them. Each line should be justified — a function that only reads:
--
--   grant execute on function quran_ht.some_read_only_helper(uuid) to anon, authenticated;

-- Verify: this should return zero rows on a correctly locked-down demo.
--
--   select table_name, privilege_type
--   from information_schema.role_table_grants
--   where table_schema = 'quran_ht'
--     and grantee in ('anon', 'authenticated')
--     and privilege_type in ('INSERT', 'UPDATE', 'DELETE');

-- IMPORTANT, and specific to this app: the data layer reads through the
-- service-role client, which bypasses RLS and every grant above. These
-- revokes therefore protect the REST API against the anon key in the page
-- source, but they cannot restrain the app itself.
--
-- The in-process wrapper on createServiceRoleClient() (lib/demo/read-only.ts)
-- is what stops the app from writing. Do not treat this file as sufficient on
-- its own, and do not put the real project's service-role key on the demo
-- deployment.
