// lib/db/import.ts
//
// Reads of recent imam imports for the Import page.

import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";

export interface RecentImport {
  id: string;
  surahNumber: number;
  ayahNumber: number;
  versionNumber: number;
  textPreview: string;
  createdAt: string;
  isCurrent: boolean;
}

export async function getRecentImports(limit = 25): Promise<RecentImport[]> {
  if (!SUPABASE_ENABLED) return [];

  let svc;
  try {
    svc = createServiceRoleClient();
  } catch {
    return [];
  }

  const { data, error } = await svc
    .from("translation_versions")
    .select(`
      id, version_number, haitian_creole_text, is_current, created_at,
      segments!inner ( ayah_id, ayahs!inner ( surah_number, ayah_number ) )
    `)
    .eq("source_type", "imported")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error || !data) return [];

  type Row = {
    id: string;
    version_number: number;
    haitian_creole_text: string;
    is_current: boolean;
    created_at: string;
    segments: { ayahs: { surah_number: number; ayah_number: number } };
  };
  return (data as unknown as Row[]).map((r) => ({
    id: r.id,
    surahNumber: r.segments.ayahs.surah_number,
    ayahNumber: r.segments.ayahs.ayah_number,
    versionNumber: r.version_number,
    textPreview: r.haitian_creole_text.slice(0, 140),
    createdAt: r.created_at,
    isCurrent: r.is_current,
  }));
}

export async function getSurahForImport(surahNumber: number) {
  if (!SUPABASE_ENABLED) return null;
  let svc;
  try { svc = createServiceRoleClient(); } catch { return null; }

  const { data: surah } = await svc
    .from("surahs")
    .select("id, surah_number, name_arabic, name_transliteration, name_english, ayah_count")
    .eq("surah_number", surahNumber)
    .maybeSingle();
  return surah as
    | {
        id: string;
        surah_number: number;
        name_arabic: string;
        name_transliteration: string;
        name_english: string;
        ayah_count: number;
      }
    | null;
}

export async function getAyahForImport(surahNumber: number, ayahNumber: number) {
  if (!SUPABASE_ENABLED) return null;
  let svc;
  try { svc = createServiceRoleClient(); } catch { return null; }

  const { data: ayah } = await svc
    .from("ayahs")
    .select("arabic_text, juz_number, page_number")
    .eq("surah_number", surahNumber)
    .eq("ayah_number", ayahNumber)
    .maybeSingle();
  return ayah as
    | { arabic_text: string; juz_number: number | null; page_number: number | null }
    | null;
}
