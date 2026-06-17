// lib/db/settings.ts
//
// Server-side readers for global app settings stored in the `settings` table.
// Mirrors the lightweight single-key lookup used by lib/db/bismillah.ts.

import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";

function toBool(raw: unknown): boolean {
  if (typeof raw === "boolean") return raw;
  if (typeof raw === "string") return raw === "true";
  return false;
}

export interface ReferenceSettings {
  fr: boolean;
  en: boolean;
}

/**
 * Whether each reference translation (French / English) is shown by default
 * across the reader, ayah workspace, and book builder. Stored in Supabase so
 * the choice persists across reloads and devices (not in localStorage). Both
 * default to false.
 */
export async function getReferenceSettings(): Promise<ReferenceSettings> {
  if (!SUPABASE_ENABLED) return { fr: false, en: false };
  try {
    const svc = createServiceRoleClient();
    const { data } = await svc
      .from("settings")
      .select("key, value")
      .in("key", ["french_reference_enabled", "english_reference_enabled"]);
    const byKey = new Map(
      ((data ?? []) as { key: string; value: unknown }[]).map((r) => [r.key, r.value]),
    );
    return {
      fr: toBool(byKey.get("french_reference_enabled")),
      en: toBool(byKey.get("english_reference_enabled")),
    };
  } catch {
    return { fr: false, en: false };
  }
}
