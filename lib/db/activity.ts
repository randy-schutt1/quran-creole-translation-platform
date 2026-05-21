// lib/db/activity.ts
import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import {
  recentActivity as mockActivity,
  queueSnapshot as mockQueue,
  type Activity,
} from "@/lib/mock/activity";

export type { Activity };

// Maps audit_logs.action → UI Activity.type tone bucket.
const ACTION_TO_TYPE: Record<string, Activity["type"]> = {
  imam_import:                    "edited",
  imam_import_mock:               "edited",
  approved_segment:               "approved",
  rejected_segment:               "needs_revision",
  needs_revision_marked:          "needs_revision",
  locked_segment:                 "approved",
  unlocked_segment:               "edited",
  created_translation_version:    "version",
  restored_translation_version:   "version",
  generated_ai_draft:             "ai",
  exported_content:               "edited",
};

function relativeTime(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.round(ms / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 14) return `${d}d ago`;
  return new Date(iso).toLocaleDateString();
}

function summarize(action: string, metadata: Record<string, unknown> | null): { surah: string; detail: string } {
  const surahNum = (metadata as { surah?: number; surahNumber?: number })?.surah ?? (metadata as { surah?: number; surahNumber?: number })?.surahNumber;
  const ayahNum = (metadata as { ayah?: number; ayahNumber?: number })?.ayah ?? (metadata as { ayah?: number; ayahNumber?: number })?.ayahNumber;
  const ref = surahNum && ayahNum ? `Surah ${surahNum}:${ayahNum}` : "Translation";
  switch (action) {
    case "imam_import":
    case "imam_import_mock":
      return { surah: ref, detail: "Imam imported a translation" };
    case "approved_segment":
      return { surah: ref, detail: "Approved by reviewer" };
    case "rejected_segment":
      return { surah: ref, detail: "Rejected — needs revision" };
    case "needs_revision_marked":
      return { surah: ref, detail: "Marked Needs Revision" };
    case "locked_segment":
      return { surah: ref, detail: "Final-locked by admin" };
    case "unlocked_segment":
      return { surah: ref, detail: "Unlocked by admin" };
    case "created_translation_version":
      return { surah: ref, detail: "New translation version saved" };
    case "restored_translation_version":
      return { surah: ref, detail: "Older version restored" };
    case "generated_ai_draft":
      return { surah: ref, detail: "AI draft generated" };
    case "exported_content":
      return { surah: "Project", detail: "Export requested" };
    default:
      return { surah: ref, detail: action };
  }
}

export async function getRecentActivity(): Promise<Activity[]> {
  if (!SUPABASE_ENABLED) return mockActivity;
  let svc;
  try { svc = createServiceRoleClient(); } catch { return mockActivity; }

  const { data, error } = await svc
    .from("audit_logs")
    .select("id, action, metadata, created_at")
    .order("created_at", { ascending: false })
    .limit(10);
  if (error || !data || data.length === 0) {
    // No real activity yet — return empty so the UI shows the empty state
    // rather than fake data. (Callers can still fall back if they prefer.)
    return [];
  }

  type Row = { id: string; action: string; metadata: Record<string, unknown> | null; created_at: string };
  return (data as unknown as Row[]).map((r, i) => {
    const { surah, detail } = summarize(r.action, r.metadata);
    return {
      id: i + 1,
      type: ACTION_TO_TYPE[r.action] ?? "edited",
      surah,
      detail,
      by:
        ((r.metadata as { actor_label?: string; actor?: string } | null)?.actor_label) ??
        ((r.metadata as { actor?: string } | null)?.actor) ??
        "System",
      time: relativeTime(r.created_at),
    };
  });
}

export async function getQueueSnapshot() {
  if (!SUPABASE_ENABLED) return mockQueue;
  let svc;
  try { svc = createServiceRoleClient(); } catch { return mockQueue; }

  // Most-recently-touched segments in any review state — shows the imam +
  // reviewers what they should look at next.
  const { data } = await svc
    .from("segments")
    .select(`
      id, segment_number, status, updated_at,
      ayahs!inner ( surah_number, ayah_number ),
      surahs!inner ( name_transliteration )
    `)
    .in("status", ["awaiting_review", "in_review", "needs_revision", "needs_discussion", "approved_pending_lock"])
    .order("updated_at", { ascending: false })
    .limit(5);
  if (!data || data.length === 0) {
    // No queue activity yet — show what the imam imported recently instead so
    // the dashboard never feels dead.
    const { data: imports } = await svc
      .from("translation_versions")
      .select(`
        id, created_at,
        segments!inner ( segment_number, ayahs!inner ( surah_number, ayah_number ), surahs!inner ( name_transliteration ) )
      `)
      .eq("source_type", "imported")
      .order("created_at", { ascending: false })
      .limit(5);
    type ImpRow = {
      id: string;
      created_at: string;
      segments: {
        segment_number: number;
        ayahs: { surah_number: number; ayah_number: number };
        surahs: { name_transliteration: string };
      };
    };
    const importRows = (imports as unknown as ImpRow[]) ?? [];
    if (importRows.length === 0) return [];
    return importRows.map((r, i) => ({
      id: i + 1,
      label: `${r.segments.surahs.name_transliteration} ${r.segments.ayahs.surah_number}:${r.segments.ayahs.ayah_number} — Segment ${r.segments.segment_number}`,
      status: "in_review" as const,
    }));
  }
  type Row = {
    id: string;
    segment_number: number;
    status: string;
    ayahs: { surah_number: number; ayah_number: number };
    surahs: { name_transliteration: string };
  };
  return (data as unknown as Row[]).map((r, i) => ({
    id: i + 1,
    label: `${r.surahs.name_transliteration} ${r.ayahs.surah_number}:${r.ayahs.ayah_number} — Segment ${r.segment_number}`,
    status: r.status as (typeof mockQueue)[number]["status"],
  }));
}
