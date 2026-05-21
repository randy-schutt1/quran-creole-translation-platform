// lib/db/milestones.ts
import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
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
  const supabase = createServiceRoleClient();
  const { data, error } = await supabase
    .from("calendar_events")
    .select("id, title, event_type, start_time, status")
    .order("start_time");
  if (error) {
    console.warn("[db.getCalendarEvents] supabase error — falling back to mock", error.message);
    return mockEvents;
  }
  if (!data) return [];
  type CERow = { id: string; title: string; event_type: string; start_time: string };
  return (data as unknown as CERow[]).map((e, i) => {
    const d = new Date(e.start_time);
    return {
      id: i + 1,
      dbId: e.id,
      date: d.getDate(),
      year: d.getFullYear(),
      month: d.getMonth(),
      title: e.title,
      kind: (e.event_type === "team_meeting" ? "discussion" : e.event_type) as CalendarEvent["kind"],
    };
  });
}

export async function getCalendarTotals(): Promise<CalendarTotals> {
  if (!SUPABASE_ENABLED) return mockTotals;
  const supabase = createServiceRoleClient();
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const monthEnd = new Date(monthStart);
  monthEnd.setMonth(monthEnd.getMonth() + 1);

  const [{ data: events }, { data: ms }] = await Promise.all([
    supabase
      .from("calendar_events")
      .select("id")
      .gte("start_time", monthStart.toISOString())
      .lt("start_time", monthEnd.toISOString()),
    supabase.from("milestones").select("status"),
  ]);

  const milestoneRows = (ms ?? []) as unknown as { status: string }[];
  const upcoming = milestoneRows.filter((m) =>
    ["not_started", "on_track", "at_risk"].includes(m.status),
  ).length;
  const onTrackCount = milestoneRows.filter((m) => m.status === "on_track" || m.status === "completed").length;
  const atRisk = milestoneRows.filter((m) => m.status === "at_risk" || m.status === "delayed").length;
  const total = milestoneRows.length || 1;

  return {
    upcomingMilestones: upcoming || mockTotals.upcomingMilestones,
    thisMonthEvents: (events ?? []).length || mockTotals.thisMonthEvents,
    onTrack: Math.round((onTrackCount / total) * 100),
    atRisk,
  };
}

export async function getMilestones() {
  if (!SUPABASE_ENABLED) return mockMilestones;
  const supabase = createServiceRoleClient();
  const { data, error } = await supabase
    .from("milestones")
    .select("id, title, target_date, completion_percentage, status")
    .order("target_date", { ascending: true, nullsFirst: false });
  if (error) return mockMilestones;
  if (!data) return [];
  type MRow = {
    id: string;
    title: string;
    target_date: string | null;
    completion_percentage: number | string | null;
    status: string;
  };
  const iconMap: Record<string, "edit" | "review" | "book" | "trophy"> = {
    not_started: "edit",
    on_track: "edit",
    at_risk: "review",
    delayed: "review",
    completed: "trophy",
    cancelled: "book",
  };
  const statusMap: Record<string, "in_progress" | "pending"> = {
    on_track: "in_progress",
    at_risk: "pending",
    delayed: "pending",
    not_started: "pending",
    completed: "in_progress",
    cancelled: "pending",
  };
  return (data as unknown as MRow[]).map((m, i) => ({
    id: i + 1,
    dbId: m.id,
    label: m.title,
    date: m.target_date
      ? new Date(m.target_date + "T00:00:00Z").toLocaleDateString("en-US", {
          month: "short",
          day: "2-digit",
          year: "numeric",
        })
      : "—",
    progress: Math.round(Number(m.completion_percentage ?? 0)),
    status: statusMap[m.status] ?? "pending",
    icon: iconMap[m.status] ?? "edit",
  }));
}
