"use server";

// lib/actions/discussions.ts
//
// Create a new discussion_notes row.

import { revalidatePath } from "next/cache";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { recordAudit } from "@/lib/audit";
import { hasRole } from "@/lib/auth/roles";

export type DiscussionTypeKey =
  | "translation_review"
  | "terminology_standard"
  | "editorial_note"
  | "language_preference"
  | "clarification"
  | "methodology"
  | "general";

export type DiscussionStatusKey =
  | "informational"
  | "pending_decision"
  | "decision_made"
  | "superseded";

export interface CreateDiscussionInput {
  title: string;
  summary?: string;
  decision?: string;
  type: DiscussionTypeKey;
  status: DiscussionStatusKey;
}

export interface DiscussionActionResult {
  ok: boolean;
  message: string;
  id?: string;
}

export async function createDiscussion(
  input: CreateDiscussionInput,
): Promise<DiscussionActionResult> {
  // Comment surface: reviewers, translators, admins AND comment-only
  // volunteers may add a discussion note. (Every authenticated gate role has
  // at least "commenter".)
  if (!(await hasRole("admin", "reviewer", "translator", "commenter"))) {
    return { ok: false, message: "Forbidden: sign in to add a discussion note." };
  }
  if (!input.title?.trim()) return { ok: false, message: "Title is required." };

  if (!SUPABASE_ENABLED) {
    await recordAudit({
      actorId: null,
      action: "discussion_created_mock",
      objectType: "discussion",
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
    .from("discussion_notes")
    .insert({
      title: input.title.trim(),
      summary: input.summary?.trim() || null,
      decision: input.decision?.trim() || null,
      discussion_type: input.type,
      status: input.status,
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false, message: `Insert failed: ${error?.message}` };
  const id = (data as { id: string }).id;

  await recordAudit({
    actorId: null,
    action: "discussion_created",
    objectType: "discussion",
    objectId: id,
    metadata: { title: input.title, type: input.type, status: input.status },
  });

  revalidatePath("/discussion-notes");
  return { ok: true, message: "Discussion created.", id };
}
