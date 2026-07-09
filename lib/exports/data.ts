import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { fetchAllRows } from "@/lib/db/fetch-all";
import { calculateSurahProgress } from "@/lib/progress";
import type { SegmentStatus, SurahStatus } from "@/types/database";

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
    const [{ data }, { rows: segmentData }] = await Promise.all([
      svc
        .from("surahs")
        .select("id, surah_number, name_english, ayah_count, status")
        .order("surah_number"),
      // Full-corpus segment scan — page past the 1000-row cap (see fetch-all.ts).
      fetchAllRows((from, to) =>
        svc
          .from("segments")
          .select("surah_id, ayah_id, status")
          .order("id")
          .range(from, to),
      ),
    ]);
    const rows = (data ?? []) as unknown as {
      id: string;
      surah_number: number;
      name_english: string;
      ayah_count: number;
      status: SurahStatus;
    }[];
    const segmentsBySurah = new Map<string, Array<{ ayah_id: string; status: SegmentStatus }>>();
    for (const segment of segmentData as unknown as Array<{
      surah_id: string;
      ayah_id: string;
      status: SegmentStatus;
    }>) {
      const list = segmentsBySurah.get(segment.surah_id) ?? [];
      list.push(segment);
      segmentsBySurah.set(segment.surah_id, list);
    }
    return {
      type,
      generatedAt,
      surahSummary: rows.map((s) => {
        const progress = calculateSurahProgress({
          ayahCount: s.ayah_count,
          segmentStatuses: (segmentsBySurah.get(s.id) ?? []).map((segment) => ({
            ayahId: segment.ayah_id,
            status: segment.status,
          })),
          storedStatus: s.status,
        });

        return {
          surahNumber: s.surah_number,
          surahName: s.name_english,
          ayahCount: s.ayah_count,
          status: progress.status,
          completionPercentage: progress.progress,
        };
      }),
    };
  }

  if (type === "review_report") {
    // Audit-log driven: surface real reviewer actions, not just whatever
    // happened to touch segments.updated_at.
    const { data } = await svc
      .from("audit_logs")
      .select("action, object_id, metadata, created_at")
      .in("action", [
        "approved_segment",
        "rejected_segment",
        "needs_revision_marked",
        "locked_segment",
        "unlocked_segment",
        "imam_import",
        "saved_draft",
        "generated_ai_draft",
        "promoted_ai_draft_to_review",
        "created_translation_version",
      ])
      .order("created_at", { ascending: false })
      .limit(500);
    type ARow = {
      action: string;
      object_id: string | null;
      metadata: { surah?: number; ayah?: number; actor_label?: string } | null;
      created_at: string;
    };
    return {
      type,
      generatedAt,
      reviewReport: ((data ?? []) as unknown as ARow[]).map((r) => ({
        surahNumber: r.metadata?.surah ?? 0,
        ayahNumber: r.metadata?.ayah ?? 0,
        status: `${r.action}${r.metadata?.actor_label ? ` (by ${r.metadata.actor_label})` : ""}`,
        updatedAt: r.created_at,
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
  // This feeds the approved-content export (the book of the imam's approved
  // work). It MUST page past the 1000-row cap — an unbounded select would
  // silently drop approved ayat from the export once the corpus grows.
  const { rows: data, error } = await fetchAllRows((from, to) =>
    svc
      .from("segments")
      .select(`
        status,
        ayahs ( surah_number, ayah_number, arabic_text, surahs ( name_english ) ),
        translation_current ( current_text )
      `)
      .in("status", APPROVED_STATUSES)
      .order("id")
      .range(from, to),
  );
  if (error) {
    // Surface the failure instead of exporting a silently partial book.
    throw new Error(`approved content query failed: ${error.message}`);
  }
  const rows = data as unknown as {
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
