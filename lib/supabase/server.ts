// lib/supabase/server.ts
//
// Server-side Supabase clients for use in Server Components, Route Handlers,
// and Server Actions. Two clients:
//
//   - createServerClient()         — anon, with the user's auth cookies. RLS applies.
//   - createServiceRoleClient()    — service role, bypasses RLS. Server-only routes.

import "server-only";
import { cookies } from "next/headers";
import { createServerClient as createSsrServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_SCHEMA, SUPABASE_URL } from "./config";
import { guardWrites } from "@/lib/demo/read-only";

// We intentionally don't pass <Database> to the clients here. Supabase-js v2's
// `RejectExcessProperties` insert typing is more brittle than our hand-authored
// Database type can satisfy, and we don't yet have a real schema to validate
// against. Read-side type safety is provided by explicit casts in lib/db/*.
// Once `supabase gen types` runs against a live project, restore the generics.

/**
 * Authenticated server client. Reads + refreshes the auth cookies set by the
 * SSR middleware. Use this in Server Components and Server Actions when you
 * want RLS to apply (i.e. the current user's permissions).
 */
export async function createServerClient() {
  const cookieStore = await cookies();
  const client = createSsrServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    db: { schema: SUPABASE_SCHEMA },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // setAll can fail in Server Components — that's fine; middleware
          // handles cookie refresh for those request paths.
        }
      },
    },
  });

  return guardWrites(client);
}

/**
 * Service-role client. Bypasses RLS. Use ONLY in:
 *   - Route Handlers that need to write audit_logs
 *   - AI generation routes that write ai_suggestions before the user sees them
 *   - Import / restoration scripts
 *
 * Never expose the service-role key to the client. This module is `server-only`
 * to enforce that at build time.
 */
export function createServiceRoleClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (!SUPABASE_URL || !serviceKey) {
    throw new Error(
      "Supabase service-role client called but NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing.",
    );
  }
  const client = createClient(SUPABASE_URL, serviceKey, {
    db: { schema: SUPABASE_SCHEMA },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // The data layer reads through this client precisely because it bypasses
  // RLS, which means the demo project's SQL grants cannot restrain it. In
  // demo mode the wrapper is the only thing standing between a visitor and
  // the text, so it is applied here above all.
  return guardWrites(client);
}
