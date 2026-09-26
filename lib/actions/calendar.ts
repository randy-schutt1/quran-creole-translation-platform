"use server";

// lib/actions/calendar.ts
//
// Create calendar events and milestones.

import { revalidatePath } from "next/cache";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { recordAudit } from "@/lib/audit";
import { hasRole } from "@/lib/auth/roles";

const CALENDAR_FORBIDDEN = "Forbidden: managing the calendar isn't available for your role.";

export type CalendarEventTypeKey =
  | "review_session"
  | "milestone"
  | "discussion"
  | "deadline"
  | "reminder"
  | "team_meeting";

export interface CreateCalendarEventInput {
  title: string;
  description?: string;
  eventType: CalendarEventTypeKey;
  startTime: string; // ISO datetime
  endTime?: string;
}

export type MilestoneStatusKey =
  | "not_started"
  | "on_track"
  | "at_risk"
  | "completed"
  | "delayed"
  | "cancelled";

export interface CreateMilestoneInput {
  title: string;
  description?: string;
  targetDate?: string; // YYYY-MM-DD
  status: MilestoneStatusKey;
  completionPercentage?: number;
}

export interface CalendarResult {
  ok: boolean;
  message: string;
  id?: string;
}

export async function createCalendarEvent(
  input: CreateCalendarEventInput,
): Promise<CalendarResult> {
  if (!(await hasRole("admin", "reviewer"))) {
    return { ok: false, message: CALENDAR_FORBIDDEN };
  }
  if (!input.title?.trim()) return { ok: false, message: "Title is required." };
  if (!input.startTime) return { ok: false, message: "Start time is required." };

  if (!SUPABASE_ENABLED) {
    await recordAudit({
      actorId: null,
      action: "calendar_event_created_mock",
      objectType: "calendar_event",
      metadata: { ...input, note: "mock-mode" },
    });
    return { ok: true, message: "Created (mock mode)." };
  }

  let svc;
  try {
    svc = createServiceRoleClient();
  } catch (e) {
    return {
      ok: false,
      message: `SUPABASE_SERVICE_ROLE_KEY missing. ${e instanceof Error ? e.message : ""}`.trim(),
    };
  }

  const { data, error } = await svc
    .from("calendar_events")
    .insert({
      title: input.title.trim(),
      description: input.description?.trim() || null,
      event_type: input.eventType,
      start_time: input.startTime,
      end_time: input.endTime || null,
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false, message: `Insert failed: ${error?.message}` };
  const id = (data as { id: string }).id;

  await recordAudit({
    actorId: null,
    action: "calendar_event_created",
    objectType: "calendar_event",
    objectId: id,
    metadata: { title: input.title, eventType: input.eventType, startTime: input.startTime },
  });

  revalidatePath("/calendar");
  revalidatePath("/dashboard");
  return { ok: true, message: "Event created.", id };
}

export async function createMilestone(
  input: CreateMilestoneInput,
): Promise<CalendarResult> {
  if (!(await hasRole("admin", "reviewer"))) {
    return { ok: false, message: CALENDAR_FORBIDDEN };
  }
  if (!input.title?.trim()) return { ok: false, message: "Title is required." };

  if (!SUPABASE_ENABLED) {
    await recordAudit({
      actorId: null,
      action: "milestone_created_mock",
      objectType: "milestone",
      metadata: { ...input, note: "mock-mode" },
    });
    return { ok: true, message: "Created (mock mode)." };
  }

  let svc;
  try {
    svc = createServiceRoleClient();
  } catch (e) {
    return {
      ok: false,
      message: `SUPABASE_SERVICE_ROLE_KEY missing. ${e instanceof Error ? e.message : ""}`.trim(),
    };
  }

  const { data, error } = await svc
    .from("milestones")
    .insert({
      title: input.title.trim(),
      description: input.description?.trim() || null,
      target_date: input.targetDate || null,
      status: input.status,
      completion_percentage: input.completionPercentage ?? 0,
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false, message: `Insert failed: ${error?.message}` };
  const id = (data as { id: string }).id;

  await recordAudit({
    actorId: null,
    action: "milestone_created",
    objectType: "milestone",
    objectId: id,
    metadata: { title: input.title, targetDate: input.targetDate, status: input.status },
  });

  revalidatePath("/calendar");
  revalidatePath("/dashboard");
  return { ok: true, message: "Milestone created.", id };
}
