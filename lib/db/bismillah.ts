// lib/db/bismillah.ts
//
// The canonical Bismillah is fixed across the entire mushaf:
//
//   بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
//
// It precedes every surah except At-Tawbah (9). In Al-Fatihah (1) the
// Bismillah IS ayah 1, so it's rendered as part of ayah 1 itself and we
// do not show a separate header card there. Everywhere else (surahs 2-8
// and 10-114) we render a small header above ayah 1.

import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";

/** Standard Uthmani-script bismillah. */
export const BISMILLAH_ARABIC = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";

/**
 * True if the given surah has a bismillah header rendered above ayah 1.
 *   - Surah 1 (Al-Fatihah): bismillah IS ayah 1 → no separate header
 *   - Surah 9 (At-Tawbah): no bismillah at all
 *   - Everyone else (2-8, 10-114): header above ayah 1
 */
export function surahHasBismillahHeader(surahNumber: number): boolean {
  return surahNumber !== 1 && surahNumber !== 9;
}

/**
 * Look up the locked Haitian Creole translation of the bismillah. Returns
 * empty string if the admin hasn't set one yet — UI should render a
 * placeholder ("(Translation not yet set — admin should fill this in)").
 */
export async function getBismillahTranslation(): Promise<string> {
  if (!SUPABASE_ENABLED) return "";
  try {
    const svc = createServiceRoleClient();
    const { data } = await svc
      .from("settings")
      .select("value")
      .eq("key", "bismillah_translation_ht")
      .maybeSingle();
    const raw = (data as { value: unknown } | null)?.value;
    if (typeof raw === "string") return raw;
    if (raw == null) return "";
    return String(raw);
  } catch {
    return "";
  }
}
