// lib/supabase/config.ts
//
// Single source of truth for "is Supabase configured?" — both server and
// browser code check this. When false, the data layer in lib/db/* falls
// back to mock data so the UI renders without a backend.

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/**
 * Postgres schema this project's tables live in. The schema is dedicated
 * so this app can share a Supabase project with other personal apps
 * without colliding in `public`. Must also be added to "Exposed Schemas"
 * in Supabase Dashboard → Settings → API.
 */
export const SUPABASE_SCHEMA = "quran_ht" as const;

export const SUPABASE_ENABLED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
