"use server";

// lib/actions/discussions.ts
//
// Create a new discussion_notes row.

import { revalidatePath } from "next/cache";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { recordAudit } from "@/lib/audit";
import { getSession } from "@/lib/auth/roles";
import { getActorLabel } from "@/lib/auth/actor";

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

// Any authenticated role — including read-only `viewer` volunteers — may
// open a discussion note. This is the deliberate exception to the write
// guards: discussion notes ARE the commenting surface, so viewers can add
// them (but still cannot touch translations, approvals, glossary, etc.).
const COMMENT_ROLES = ["admin", "reviewer", "translator", "viewer"] as const;

export async function createDiscussion(
  input: CreateDiscussionInput,
): Promise<DiscussionActionResult> {
  if (!input.title?.trim()) return { ok: false, message: "Title is required." };

  const session = await getSession();
  const mayComment =
    session.isMockMode ||
    session.roles.some((r) => (COMMENT_ROLES as readonly string[]).includes(r));
  if (!mayComment) {
    await recordAudit({
      actorId: null,
      action: "discussion_create_denied",
      objectType: "discussion",
      metadata: { reason: "not_authenticated" },
    });
    return { ok: false, message: "You must be signed in to add a comment." };
  }
  const authorLabel = await getActorLabel();

  if (!SUPABASE_ENABLED) {
    await recordAudit({
      actorId: session.userId,
      action: "discussion_created_mock",
      objectType: "discussion",
      metadata: { ...input, note: "mock-mode", author: authorLabel },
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
      // Attribute the comment to the signed-in author when we have a real
      // Supabase user id (volunteers). Shared-gate reviewers have no user id,
      // so created_by stays null and attribution falls back to the audit log.
      created_by: session.userId,
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false, message: `Insert failed: ${error?.message}` };
  const id = (data as { id: string }).id;

  await recordAudit({
    actorId: session.userId,
    action: "discussion_created",
    objectType: "discussion",
    objectId: id,
    metadata: { title: input.title, type: input.type, status: input.status, author: authorLabel },
  });

  revalidatePath("/discussion-notes");
  return { ok: true, message: "Discussion created.", id };
}
