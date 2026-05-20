// lib/db/activity.ts
import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServerClient } from "@/lib/supabase/server";
import {
  recentActivity as mockActivity,
  queueSnapshot as mockQueue,
  type Activity,
} from "@/lib/mock/activity";

export type { Activity };

export async function getRecentActivity(): Promise<Activity[]> {
  if (!SUPABASE_ENABLED) return mockActivity;
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("audit_logs")
    .select("id, action, object_type, created_at, metadata, actor_id")
    .order("created_at", { ascending: false })
    .limit(20);
  if (error || !data || data.length === 0) {
    if (error) console.warn("[db.getRecentActivity] supabase error — falling back to mock", error.message);
    return mockActivity;
  }
  // Real audit→Activity mapping needs profiles join + action→type mapping.
  // Deferred until audit writes are routed; mock keeps the dashboard alive.
  return mockActivity;
}

export async function getQueueSnapshot() {
  return mockQueue;
}
