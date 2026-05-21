// lib/supabase/config.ts
//
// Single source of truth for "is Supabase configured?" — both server and
// browser code check this. When false, the data layer in lib/db/* falls
// back to mock data so the UI renders without a backend.

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

/**
 * Postgres schema this project's tables live in. The schema is dedicated
 * so this app can share a Supabase project with other personal apps
 * without colliding in `public`. Must also be added to "Exposed Schemas"
 * in Supabase Dashboard → Settings → API.
 */
export const SUPABASE_SCHEMA = "quran_ht" as const;

// The data layer now reads via the service-role client (because the
// shared-password gate doesn't authenticate to Supabase, so RLS would
// block all anon reads). Treat Supabase as enabled only when the
// service-role key is present too.
export const SUPABASE_ENABLED = Boolean(
  SUPABASE_URL && SUPABASE_ANON_KEY && SUPABASE_SERVICE_ROLE_KEY,
);
