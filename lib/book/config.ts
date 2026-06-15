// lib/book/config.ts
//
// Server-side read/write of the Book Builder configuration. The whole config is
// stored as a single JSONB row in the generic `settings` table under the key
// `book_config`. In mock mode (no Supabase) we return the defaults so the
// builder is fully usable without a database.
//
// All shared types/defaults live in lib/book/types.ts so the client can use them.

import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import {
  BOOK_CONFIG_KEY,
  DEFAULT_BOOK_CONFIG,
  normalizeBookConfig,
  type BookConfig,
} from "@/lib/book/types";

export async function getBookConfig(): Promise<BookConfig> {
  if (!SUPABASE_ENABLED) return JSON.parse(JSON.stringify(DEFAULT_BOOK_CONFIG)) as BookConfig;
  try {
    const svc = createServiceRoleClient();
    const { data } = await svc
      .from("settings")
      .select("value, updated_at")
      .eq("key", BOOK_CONFIG_KEY)
      .maybeSingle();
    if (!data) return JSON.parse(JSON.stringify(DEFAULT_BOOK_CONFIG)) as BookConfig;
    const row = data as unknown as { value: unknown; updated_at: string | null };
    const cfg = normalizeBookConfig(row.value);
    cfg.updatedAt = row.updated_at;
    return cfg;
  } catch (e) {
    console.warn("[book.getBookConfig] falling back to defaults", e);
    return JSON.parse(JSON.stringify(DEFAULT_BOOK_CONFIG)) as BookConfig;
  }
}

export async function saveBookConfig(config: BookConfig): Promise<{ ok: boolean; message: string }> {
  const normalized = normalizeBookConfig(config);
  if (!SUPABASE_ENABLED) {
    return { ok: true, message: "Saved (mock mode — not persisted)." };
  }
  try {
    const svc = createServiceRoleClient();
    const { error } = await svc.from("settings").upsert(
      {
        key: BOOK_CONFIG_KEY,
        value: normalized as unknown as Record<string, unknown>,
        description: "Book Builder configuration (front matter, sections, metadata).",
      },
      { onConflict: "key" },
    );
    if (error) return { ok: false, message: error.message };
    return { ok: true, message: "Book configuration saved." };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : String(e) };
  }
}
