// lib/db/milestones.ts
import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServerClient } from "@/lib/supabase/server";
import {
  calendarEvents as mockEvents,
  calendarTotals as mockTotals,
  type CalendarEvent,
} from "@/lib/mock/milestones";
import { milestones as mockMilestones } from "@/lib/mock/activity";

export type { CalendarEvent };
export type CalendarTotals = typeof mockTotals;

export async function getCalendarEvents(): Promise<CalendarEvent[]> {
  if (!SUPABASE_ENABLED) return mockEvents;
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("calendar_events")
    .select("id, title, event_type, start_time, status")
    .order("start_time");
  if (error || !data || data.length === 0) {
    if (error) console.warn("[db.getCalendarEvents] supabase error — falling back to mock", error.message);
    return mockEvents;
  }
  type CERow = { title: string; event_type: string; start_time: string };
  return (data as unknown as CERow[]).map((e, i) => ({
    id: i + 1,
    date: new Date(e.start_time).getDate(),
    title: e.title,
    kind: (e.event_type === "team_meeting" ? "discussion" : e.event_type) as CalendarEvent["kind"],
  }));
}

export async function getCalendarTotals(): Promise<CalendarTotals> {
  if (!SUPABASE_ENABLED) return mockTotals;
  return mockTotals;
}

export async function getMilestones() {
  // Real impl: select from public.milestones, derive icon/status. Falls back to
  // mock for now.
  return mockMilestones;
}
