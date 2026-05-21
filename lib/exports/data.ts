import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";

export type ExportType =
  | "approved_content"
  | "glossary"
  | "surah_summary"
  | "review_report"
  | "all_project_data";

export interface AyahRow {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  arabic: string;
  creole: string;
  status: string;
}

export interface GlossaryRow {
  arabic: string;
  transliteration: string;
  creole: string;
  category: string;
  status: string;
  notes: string;
}

export interface SurahSummaryRow {
  surahNumber: number;
  surahName: string;
  ayahCount: number;
  status: string;
  completionPercentage: number;
}

export interface ReviewReportRow {
  surahNumber: number;
  ayahNumber: number;
  status: string;
  updatedAt: string;
}

export interface ExportBundle {
  type: ExportType;
  generatedAt: string;
  approvedContent?: AyahRow[];
  glossary?: GlossaryRow[];
  surahSummary?: SurahSummaryRow[];
  reviewReport?: ReviewReportRow[];
  all?: {
    surahs: SurahSummaryRow[];
    glossary: GlossaryRow[];
    approvedContent: AyahRow[];
  };
}

const APPROVED_STATUSES = ["approved", "final_locked", "published"];

export async function buildExportBundle(type: ExportType): Promise<ExportBundle> {
  const generatedAt = new Date().toISOString();
  if (!SUPABASE_ENABLED) {
    return { type, generatedAt };
  }
  const svc = createServiceRoleClient();

  if (type === "glossary") {
    const { data } = await svc
      .from("glossary_terms")
      .select("arabic_term, transliteration, haitian_creole_standard, category, status, notes")
      .order("arabic_term");
    const rows = (data ?? []) as unknown as {
      arabic_term: string;
      transliteration: string | null;
      haitian_creole_standard: string;
      category: string | null;
      status: string;
      notes: string | null;
    }[];
    return {
      type,
      generatedAt,
      glossary: rows.map((g) => ({
        arabic: g.arabic_term,
        transliteration: g.transliteration ?? "",
        creole: g.haitian_creole_standard,
        category: g.category ?? "",
        status: g.status,
        notes: g.notes ?? "",
      })),
    };
  }

  if (type === "surah_summary") {
    const { data } = await svc
      .from("surahs")
      .select("surah_number, name_english, ayah_count, status, completion_percentage")
      .order("surah_number");
    const rows = (data ?? []) as unknown as {
      surah_number: number;
      name_english: string;
      ayah_count: number;
      status: string;
      completion_percentage: number | string;
    }[];
    return {
      type,
      generatedAt,
      surahSummary: rows.map((s) => ({
        surahNumber: s.surah_number,
        surahName: s.name_english,
        ayahCount: s.ayah_count,
        status: s.status,
        completionPercentage: Number(s.completion_percentage),
      })),
    };
  }

  if (type === "review_report") {
    const { data } = await svc
      .from("segments")
      .select(`status, updated_at, ayahs ( surah_number, ayah_number )`)
      .order("updated_at", { ascending: false })
      .limit(500);
    const rows = (data ?? []) as unknown as {
      status: string;
      updated_at: string;
      ayahs: { surah_number: number; ayah_number: number } | null;
    }[];
    return {
      type,
      generatedAt,
      reviewReport: rows.map((r) => ({
        surahNumber: r.ayahs?.surah_number ?? 0,
        ayahNumber: r.ayahs?.ayah_number ?? 0,
        status: r.status,
        updatedAt: r.updated_at,
      })),
    };
  }

  const approvedContent = await fetchApprovedContent(svc);

  if (type === "approved_content") {
    return { type, generatedAt, approvedContent };
  }

  // all_project_data
  const [glossaryB, surahB] = await Promise.all([
    buildExportBundle("glossary"),
    buildExportBundle("surah_summary"),
  ]);
  return {
    type,
    generatedAt,
    all: {
      surahs: surahB.surahSummary ?? [],
      glossary: glossaryB.glossary ?? [],
      approvedContent,
    },
  };
}

async function fetchApprovedContent(svc: ReturnType<typeof createServiceRoleClient>): Promise<AyahRow[]> {
  const { data } = await svc
    .from("segments")
    .select(`
      status,
      ayahs ( surah_number, ayah_number, arabic_text, surahs ( name_english ) ),
      translation_current ( current_text )
    `)
    .in("status", APPROVED_STATUSES)
    .order("status");
  const rows = (data ?? []) as unknown as {
    status: string;
    ayahs: {
      surah_number: number;
      ayah_number: number;
      arabic_text: string;
      surahs: { name_english: string } | null;
    } | null;
    translation_current: { current_text: string } | null;
  }[];
  return rows
    .filter((r) => r.ayahs)
    .map((r) => ({
      surahNumber: r.ayahs!.surah_number,
      surahName: r.ayahs!.surahs?.name_english ?? `Surah ${r.ayahs!.surah_number}`,
      ayahNumber: r.ayahs!.ayah_number,
      arabic: r.ayahs!.arabic_text,
      creole: r.translation_current?.current_text ?? "",
      status: r.status,
    }))
    .sort((a, b) =>
      a.surahNumber === b.surahNumber
        ? a.ayahNumber - b.ayahNumber
        : a.surahNumber - b.surahNumber,
    );
}
