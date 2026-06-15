// lib/db/review.ts
//
// Review-queue data. Pulls segments awaiting review and joins surah/ayah
// metadata for display. Falls back to mock when Supabase isn't configured.

import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import type { Status } from "@/components/shared/status-badge";

export interface ReviewQueueRow {
  id: string | number;
  priority: "High" | "Medium" | "Low";
  surah: string;
  segment: string;
  preview: string;
  status: Status;
  lastUpdated: string;
  /** Surah number for deep-linking to the workspace; 0 when mock. */
  surahNumber: number;
  /** Ayah number for deep-linking to the exact ayah; 0 when unknown. */
  ayahNumber: number;
}

// Mock review queue — distilled from the rows historically defined in
// app/(app)/review-queue/page.tsx.
const mockQueue: ReviewQueueRow[] = [
  { id: 1, priority: "High",   surah: "Al-Baqarah 2:24",   segment: "segment 2", preview: "Si nou pa kapab fè li, e nou pap janm kapab fè li ...", status: "needs_revision",   lastUpdated: "32m ago", surahNumber: 2, ayahNumber: 24 },
  { id: 2, priority: "High",   surah: "Al-A'raf 7:54",     segment: "segment 1", preview: "Senyè nou, se Allah ki te kreye syèl la ak tè a ...",  status: "needs_revision",   lastUpdated: "1h ago",  surahNumber: 7, ayahNumber: 54 },
  { id: 3, priority: "Medium", surah: "An-Nisa 4:1",       segment: "segment 1", preview: "O lèzòm, gen krent pou Senyè nou an ki te kreye nou ...", status: "awaiting_review", lastUpdated: "2h ago",  surahNumber: 4, ayahNumber: 1 },
  { id: 4, priority: "Medium", surah: "Al-Fatihah 1:7",    segment: "segment 1", preview: "Chemen moun Ou te ba yo gras Ou ...",                  status: "in_review",        lastUpdated: "yesterday", surahNumber: 1, ayahNumber: 7 },
  { id: 5, priority: "Low",    surah: "Yusuf 12:3",        segment: "segment 1", preview: "Nou rakonte pi bèl istwa a ak revelasyon sa a ...",      status: "in_review",        lastUpdated: "2d ago",  surahNumber: 12, ayahNumber: 3 },
  { id: 6, priority: "Low",    surah: "Al-Baqarah 2:62",   segment: "segment 1", preview: "Sa yo ki kwè, ak Jwif yo, ak Kretyen yo, ak Sabeyen yo ...", status: "needs_discussion", lastUpdated: "2d ago", surahNumber: 2, ayahNumber: 62 },
];

const priorityMap = { low: "Low", medium: "Medium", high: "High", urgent: "High" } as const;

export async function getReviewQueue(): Promise<ReviewQueueRow[]> {
  if (!SUPABASE_ENABLED) return mockQueue;
  const supabase = createServiceRoleClient();
  // No fixed cap: Supabase limits a single request to ~1000 rows, so we page
  // through with .range() until we've fetched every matching segment. The
  // queue can legitimately hold thousands of ayahs (e.g. all of Juz Amma).
  const PAGE = 1000;
  const collected: unknown[] = [];
  let error: { message: string } | null = null;
  for (let from = 0; ; from += PAGE) {
    const { data, error: pageError } = await supabase
      .from("segments")
      .select(`
        id, segment_number, status, priority, updated_at,
        ayahs ( ayah_number, surah_number ),
        surahs ( name_transliteration ),
        translation_current ( current_text )
      `)
      .in("status", ["awaiting_review", "in_review", "needs_revision", "needs_discussion"])
      .order("priority", { ascending: false })
      .order("updated_at", { ascending: true })
      .order("id", { ascending: true }) // stable tiebreaker across pages
      .range(from, from + PAGE - 1);
    if (pageError) {
      error = pageError;
      break;
    }
    collected.push(...(data ?? []));
    if (!data || data.length < PAGE) break;
  }
  const data = collected;
  if (error || data.length === 0) {
    if (error) console.warn("[db.getReviewQueue] supabase error — falling back to mock", error.message);
    return mockQueue;
  }
  type Row = {
    id: string;
    segment_number: number;
    status: Status;
    priority: keyof typeof priorityMap;
    updated_at: string;
    ayahs: { ayah_number: number; surah_number: number } | null;
    surahs: { name_transliteration: string } | null;
    translation_current: { current_text: string } | null;
  };
  return (data as unknown as Row[]).map((r) => ({
    id: r.id,
    priority: priorityMap[r.priority] ?? "Medium",
    surah: `${r.surahs?.name_transliteration ?? "—"} ${r.ayahs?.surah_number ?? "?"}:${r.ayahs?.ayah_number ?? "?"}`,
    segment: `segment ${r.segment_number}`,
    preview: r.translation_current?.current_text?.slice(0, 120) ?? "—",
    status: r.status,
    lastUpdated: r.updated_at?.slice(0, 10) ?? "—",
    surahNumber: r.ayahs?.surah_number ?? 0,
    ayahNumber: r.ayahs?.ayah_number ?? 0,
  }));
}
