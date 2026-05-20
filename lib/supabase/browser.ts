// lib/supabase/browser.ts
//
// Browser Supabase client for use in Client Components.
// Uses the anon key — RLS applies based on the user's session cookies.

"use client";

import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_SCHEMA, SUPABASE_URL } from "./config";

export function createBrowserSupabaseClient() {
  return createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    db: { schema: SUPABASE_SCHEMA },
  });
}
