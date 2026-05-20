"use server";

// lib/actions/ai.ts
//
// Server action that records an AI translation draft request and the
// resulting ai_suggestions row. The actual provider call lives in
// lib/ai/* (placeholder below); this action is the audited entry point.

import { revalidatePath } from "next/cache";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/roles";
import { recordAudit } from "@/lib/audit";
import type { AISuggestionType } from "@/types/database";

interface RequestDraftInput {
  segmentId: string;
  suggestionType: AISuggestionType;
  promptVersion?: string;
}

/**
 * Requests an AI draft for a segment. Phase 2 wires the audit + DB row only;
 * the actual provider call is a TODO that will live in lib/ai/* (Phase 3).
 */
export async function requestAIDraft(input: RequestDraftInput) {
  const session = await requireRole("admin", "reviewer", "translator");

  // Placeholder: in Phase 3, this will fan out to OpenAI / OpenRouter /
  // Anthropic via the AI Gateway and parse the response into suggested_text
  // + confidence. For now we record the request as a "drafted" suggestion
  // with no content so the audit trail exists.
  const provider = process.env.AI_PROVIDER ?? "openrouter";
  const model = process.env.AI_MODEL ?? "openai/gpt-4o";

  let suggestionId: string | null = null;

  if (SUPABASE_ENABLED) {
    const svc = createServiceRoleClient();
    const { data, error } = await svc
      .from("ai_suggestions")
      .insert({
        segment_id: input.segmentId,
        suggestion_type: input.suggestionType,
        provider,
        model,
        prompt_version: input.promptVersion ?? "v1",
        input_payload: { segmentId: input.segmentId },
        output_payload: null,
        suggested_text: null,
        confidence: null,
        status: "drafted",
        created_by: session.userId,
      })
      .select("id")
      .single();
    if (error || !data) throw new Error(`ai_suggestions insert failed: ${error?.message}`);
    suggestionId = (data as { id: string }).id;
  }

  await recordAudit({
    actorId: session.userId,
    action: "generated_ai_draft",
    objectType: "segment",
    objectId: input.segmentId,
    metadata: { suggestionId, provider, model, type: input.suggestionType },
  });

  revalidatePath("/ai-drafts");
}
