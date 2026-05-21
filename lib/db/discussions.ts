// lib/db/discussions.ts
import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import {
  discussions as mockDiscussions,
  discussionTotals as mockTotals,
  type Discussion,
} from "@/lib/mock/discussions";

export type { Discussion };
export type DiscussionTotals = typeof mockTotals;

const typeMap: Record<string, Discussion["type"]> = {
  translation_review: "Meaning",
  terminology_standard: "Terminology",
  editorial_note: "Style",
  language_preference: "Style",
  clarification: "Meaning",
  methodology: "Theology",
  general: "Style",
};

const statusMap: Record<string, Discussion["status"]> = {
  informational: "open",
  pending_decision: "in_review",
  decision_made: "decided",
  superseded: "closed",
};

export async function getDiscussions(): Promise<Discussion[]> {
  if (!SUPABASE_ENABLED) return mockDiscussions;
  const supabase = createServiceRoleClient();
  const { data, error } = await supabase
    .from("discussion_notes")
    .select("id, title, summary, discussion_type, status, participants, updated_at")
    .order("updated_at", { ascending: false })
    .limit(50);
  if (error || !data || data.length === 0) {
    if (error) console.warn("[db.getDiscussions] supabase error — falling back to mock", error.message);
    return mockDiscussions;
  }
  type DRow = {
    id: string;
    title: string;
    summary: string | null;
    discussion_type: string;
    status: string;
    participants: string[] | null;
    updated_at: string | null;
  };
  return (data as unknown as DRow[]).map((d, i) => ({
    id: i + 1,
    title: d.title,
    surah: "Project-wide",
    type: typeMap[d.discussion_type] ?? "Meaning",
    status: statusMap[d.status] ?? "open",
    participants: d.participants ?? ["Imam Reviewer"],
    decisionImpact: "medium",
    lastActivity: d.updated_at?.slice(0, 10) ?? "—",
    preview: d.summary ?? "",
  }));
}

export async function getDiscussionTotals(): Promise<DiscussionTotals> {
  if (!SUPABASE_ENABLED) return mockTotals;
  const supabase = createServiceRoleClient();
  const { data, error } = await supabase
    .from("discussion_notes")
    .select("status");
  if (error || !data || data.length === 0) return mockTotals;
  const rows = data as unknown as { status: string }[];
  return {
    total: rows.length,
    open: rows.filter((r) => r.status === "informational").length,
    decisionsMade: rows.filter((r) => r.status === "decision_made").length,
    pending: rows.filter((r) => r.status === "pending_decision").length,
    highImpact: 0,
  };
}
