// lib/db/surahs.ts
import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServerClient } from "@/lib/supabase/server";
import {
  surahs as mockSurahs,
  totals as mockTotals,
  alFatihah as mockAlFatihah,
  type Surah,
} from "@/lib/mock/surahs";
import type { SurahStatus } from "@/types/database";

export type { Surah };

// Mapping from DB SurahStatus → UI Status union. The UI's Status type is the
// superset of segment statuses; surahs only use a subset.
const surahStatusMap: Record<SurahStatus, Surah["status"]> = {
  not_started: "not_started",
  ai_drafted: "ai_drafted",
  in_review: "in_review",
  needs_revision: "needs_revision",
  approved: "approved",
  final_locked: "final_locked",
  published: "published",
};

export async function getSurahs(): Promise<Surah[]> {
  if (!SUPABASE_ENABLED) return mockSurahs;
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("surahs")
    .select("id, surah_number, name_arabic, name_english, name_transliteration, revelation_place, ayah_count, status, completion_percentage, updated_at")
    .order("surah_number", { ascending: true });
  if (error || !data || data.length === 0) {
    if (error) console.warn("[db.getSurahs] supabase error — falling back to mock", error.message);
    return mockSurahs;
  }
  type SRow = {
    surah_number: number;
    name_arabic: string;
    name_english: string;
    name_transliteration: string;
    revelation_place: string | null;
    ayah_count: number;
    status: SurahStatus;
    completion_percentage: number | string;
    updated_at: string | null;
  };
  return (data as unknown as SRow[]).map((s, i) => ({
    id: i + 1,
    number: s.surah_number,
    arabic: s.name_arabic,
    transliteration: s.name_transliteration,
    english: s.name_english,
    ayahs: s.ayah_count,
    revelation: (s.revelation_place ?? "Meccan") as Surah["revelation"],
    status: surahStatusMap[s.status],
    progress: Number(s.completion_percentage),
    awaiting: 0,
    lastUpdated: s.updated_at?.slice(0, 10) ?? "—",
  }));
}

export async function getSurah(id: string | number): Promise<Surah | undefined> {
  const all = await getSurahs();
  return all.find((s) => String(s.id) === String(id)) ?? all[0];
}

export interface SurahTotals {
  surahs: number;
  approved: number;
  inReview: number;
  awaitingReview: number;
  needsRevision: number;
  aiDrafted: number;
  totalAyahs: number;
  approvedAyahs: number;
}

export async function getSurahTotals(): Promise<SurahTotals> {
  if (!SUPABASE_ENABLED) return mockTotals;
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("surahs")
    .select("status, ayah_count");
  if (error || !data || data.length === 0) {
    if (error) console.warn("[db.getSurahTotals] supabase error — falling back to mock", error.message);
    return mockTotals;
  }
  const rows = data as unknown as { status: SurahStatus; ayah_count: number }[];
  const counts = (s: SurahStatus) => rows.filter((r) => r.status === s).length;
  return {
    surahs: rows.length,
    approved: counts("approved") + counts("final_locked") + counts("published"),
    inReview: counts("in_review"),
    awaitingReview: 0,
    needsRevision: counts("needs_revision"),
    aiDrafted: counts("ai_drafted"),
    totalAyahs: rows.reduce((s, r) => s + r.ayah_count, 0),
    approvedAyahs: rows
      .filter((r) => ["approved", "final_locked", "published"].includes(r.status))
      .reduce((s, r) => s + r.ayah_count, 0),
  };
}

export type AlFatihahPayload = typeof mockAlFatihah;

export async function getAlFatihah(): Promise<AlFatihahPayload> {
  if (!SUPABASE_ENABLED) return mockAlFatihah;
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("ayahs")
    .select("ayah_number, arabic_text")
    .eq("surah_number", 1)
    .order("ayah_number");
  if (error || !data || data.length === 0) return mockAlFatihah;

  type AyahRow = { ayah_number: number; arabic_text: string };
  const rows = data as unknown as AyahRow[];
  // Merge with mock Creole translations (we don't have real translations yet).
  const mockByNum: Record<number, { creole: string; status: Surah["status"] }> = {};
  for (const a of mockAlFatihah.ayahs) {
    mockByNum[a.id] = { creole: a.creole, status: a.status };
  }
  return {
    surah: mockAlFatihah.surah,
    ayahs: rows.map((r) => ({
      id: r.ayah_number,
      arabic: r.arabic_text,
      creole: mockByNum[r.ayah_number]?.creole ?? "",
      status: mockByNum[r.ayah_number]?.status ?? ("ai_drafted" as Surah["status"]),
    })),
  };
}
