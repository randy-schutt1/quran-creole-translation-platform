// lib/db/settings.ts
//
// Server-side readers for global app settings stored in the `settings` table.
// Mirrors the lightweight single-key lookup used by lib/db/bismillah.ts.

import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";

/**
 * Whether the French reference (Hamidullah) is shown by default across the
 * reader, ayah workspace, and book builder. Stored in Supabase so the choice
 * persists across reloads and devices (not in localStorage). Defaults to false.
 */
export async function getFrenchReferenceEnabled(): Promise<boolean> {
  if (!SUPABASE_ENABLED) return false;
  try {
    const svc = createServiceRoleClient();
    const { data } = await svc
      .from("settings")
      .select("value")
      .eq("key", "french_reference_enabled")
      .maybeSingle();
    const raw = (data as { value: unknown } | null)?.value;
    if (typeof raw === "boolean") return raw;
    if (typeof raw === "string") return raw === "true";
    return false;
  } catch {
    return false;
  }
}
