// lib/auth/supabase-auth.ts
//
// Optional real-user auth path via Supabase Auth magic-link. Enabled when
// SUPABASE_AUTH_ENABLED=1 is set; otherwise the app continues to use the
// shared-password gate.
//
// Setup in Supabase Dashboard:
//   1. Authentication → Providers → enable "Email"
//   2. Authentication → URL Configuration → add the production redirect
//      e.g. https://quran-creole-translation-platform.vercel.app/auth/callback
//   3. Authentication → SMTP → set the project's email sender
//   4. Vercel → Project → Environment Variables → SUPABASE_AUTH_ENABLED=1

export const SUPABASE_AUTH_ENABLED =
  (process.env.SUPABASE_AUTH_ENABLED ?? "").trim() === "1";
