"use server";

// lib/actions/glossary.ts
//
// Add / update glossary terms. Uses the service-role client because RLS
// in this deployment is the shared-password gate, not per-user auth.

import { revalidatePath } from "next/cache";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { recordAudit } from "@/lib/audit";
import { hasRole } from "@/lib/auth/roles";

// Glossary terms are part of translation governance — comment-only
// volunteers are excluded from creating/editing them.
const GLOSSARY_FORBIDDEN = "Forbidden: editing the glossary isn't available for your role.";

export type GlossaryCategoryKey =
  | "core_beliefs"
  | "names_of_allah"
  | "worship"
  | "key_concepts"
  | "people_and_prophets"
  | "afterlife"
  | "legal_terms"
  | "other";

export type GlossaryStatusKey =
  | "pending_review"
  | "approved"
  | "needs_update"
  | "deprecated"
  | "hidden";

export interface GlossaryTermInput {
  arabicTerm: string;
  transliteration?: string;
  haitianCreoleStandard: string;
  category: GlossaryCategoryKey;
  status: GlossaryStatusKey;
  notes?: string;
}

export interface GlossaryActionResult {
  ok: boolean;
  message: string;
  id?: string;
}

function validate(input: GlossaryTermInput): string | null {
  if (!input.arabicTerm?.trim()) return "Arabic term is required.";
  if (!input.haitianCreoleStandard?.trim()) return "Haitian Creole standard is required.";
  return null;
}

export async function addGlossaryTerm(input: GlossaryTermInput): Promise<GlossaryActionResult> {
  if (!(await hasRole("admin", "reviewer", "translator"))) {
    return { ok: false, message: GLOSSARY_FORBIDDEN };
  }
  const err = validate(input);
  if (err) return { ok: false, message: err };

  if (!SUPABASE_ENABLED) {
    await recordAudit({
      actorId: null,
      action: "glossary_add_mock",
      objectType: "glossary_term",
      metadata: { ...input, note: "mock-mode" },
    });
    return { ok: true, message: "Saved (mock mode)." };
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
    .from("glossary_terms")
    .insert({
      arabic_term: input.arabicTerm.trim(),
      transliteration: input.transliteration?.trim() || null,
      haitian_creole_standard: input.haitianCreoleStandard.trim(),
      category: input.category,
      status: input.status,
      notes: input.notes?.trim() || null,
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false, message: `Insert failed: ${error?.message}` };
  const id = (data as { id: string }).id;

  await recordAudit({
    actorId: null,
    action: "glossary_term_added",
    objectType: "glossary_term",
    objectId: id,
    metadata: { arabicTerm: input.arabicTerm, category: input.category, status: input.status },
  });

  revalidatePath("/glossary");
  return { ok: true, message: "Term added.", id };
}

export async function updateGlossaryTerm(
  id: string,
  input: GlossaryTermInput,
): Promise<GlossaryActionResult> {
  if (!(await hasRole("admin", "reviewer", "translator"))) {
    return { ok: false, message: GLOSSARY_FORBIDDEN };
  }
  const err = validate(input);
  if (err) return { ok: false, message: err };
  if (!id) return { ok: false, message: "Term id is required." };

  if (!SUPABASE_ENABLED) {
    await recordAudit({
      actorId: null,
      action: "glossary_update_mock",
      objectType: "glossary_term",
      objectId: id,
      metadata: { ...input, note: "mock-mode" },
    });
    return { ok: true, message: "Saved (mock mode)." };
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

  const { error } = await svc
    .from("glossary_terms")
    .update({
      arabic_term: input.arabicTerm.trim(),
      transliteration: input.transliteration?.trim() || null,
      haitian_creole_standard: input.haitianCreoleStandard.trim(),
      category: input.category,
      status: input.status,
      notes: input.notes?.trim() || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) return { ok: false, message: `Update failed: ${error.message}` };

  await recordAudit({
    actorId: null,
    action: "glossary_term_updated",
    objectType: "glossary_term",
    objectId: id,
    metadata: { arabicTerm: input.arabicTerm, category: input.category, status: input.status },
  });

  revalidatePath("/glossary");
  return { ok: true, message: "Term updated.", id };
}
