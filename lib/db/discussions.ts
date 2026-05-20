// lib/db/discussions.ts
import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServerClient } from "@/lib/supabase/server";
import {
  discussions as mockDiscussions,
  discussionTotals as mockTotals,
  type Discussion,
} from "@/lib/mock/discussions";

export type { Discussion };
export type DiscussionTotals = typeof mockTotals;

export async function getDiscussions(): Promise<Discussion[]> {
  if (!SUPABASE_ENABLED) return mockDiscussions;
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("discussion_notes")
    .select("id, title, summary, discussion_type, status, participants, updated_at")
    .order("updated_at", { ascending: false })
    .limit(50);
  if (error || !data || data.length === 0) {
    if (error) console.warn("[db.getDiscussions] supabase error — falling back to mock", error.message);
    return mockDiscussions;
  }
  // Falls back to mock shape — discussion_notes lacks the surah/preview/impact fields
  // the UI table uses. Mapping deferred until those join queries are wired.
  return mockDiscussions;
}

export async function getDiscussionTotals(): Promise<DiscussionTotals> {
  if (!SUPABASE_ENABLED) return mockTotals;
  return mockTotals;
}
