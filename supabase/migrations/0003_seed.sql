-- 0003_seed.sql
-- Seed roles (spec §6.3) and default platform settings (spec §9.20).
-- No user accounts are created here — those are created via Supabase Auth.

insert into quran_ht.roles (name, description) values
  ('admin',      'Project admin — manages users, settings, locks, and exports.'),
  ('reviewer',   'Scholarly reviewer — approves translations and discussions.'),
  ('translator', 'Drafts and edits translations; sends to reviewer.'),
  ('viewer',     'Read-only access to approved and final-locked content.')
on conflict (name) do nothing;

insert into quran_ht.settings (key, value, description) values
  ('platform_name',
    to_jsonb('Haitian Creole Qur''an Meanings Translation Review Platform'::text),
    'Display name used in headers and exports.'),
  ('default_language',
    to_jsonb('ht'::text),
    'Primary target language (Haitian Creole ISO 639-1).'),
  ('timezone',
    to_jsonb('America/Port-au-Prince'::text),
    'Default project timezone.'),
  ('approval_required_levels',
    '["initial_review","scholarly_review","final_lock"]'::jsonb,
    'Approval levels required before content may be exported as final.'),
  ('ai_provider',
    to_jsonb('openrouter'::text),
    'Active AI provider key — see lib/ai/providers.ts.'),
  ('ai_model',
    to_jsonb('openai/gpt-4o'::text),
    'Default AI model identifier.'),
  ('ai_model_candidates',
    to_jsonb('openai/gpt-4o, anthropic/claude-sonnet-4.5, google/gemini-2.5-pro'::text),
    'Comma-separated model ids shown in the AI Drafts model selector.'),
  ('ai_temperature',
    to_jsonb('0.3'::text),
    'Default AI draft temperature from 0 to 2.'),
  ('export_defaults',
    '{"format":"pdf","include_glossary":true,"include_versions":false}'::jsonb,
    'Default export options.'),
  ('source_text_locked',
    to_jsonb(true),
    'Whether Arabic source text in ayahs is locked from editing.'),
  ('public_reader_enabled',
    to_jsonb(false),
    'Whether the public-facing reader is enabled (off until launch).')
on conflict (key) do nothing;
