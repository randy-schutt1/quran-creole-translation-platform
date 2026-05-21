"use server";

// lib/actions/ai.ts
//
// AI draft generation via the Vercel AI Gateway (AI SDK v6).
// The gateway lets us use a plain `"openai/gpt-4o"` provider/model string
// and routes through Vercel's gateway for observability + model fallbacks.

import { revalidatePath } from "next/cache";
import { generateText } from "ai";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { recordAudit } from "@/lib/audit";
import type { AISuggestionType } from "@/types/database";

interface RequestDraftInput {
  surahNumber: number;
  ayahNumber: number;
  suggestionType?: AISuggestionType;
}

export interface AIDraftResult {
  ok: boolean;
  message: string;
  suggestedText?: string;
  confidence?: number;
}

const MODEL = process.env.AI_MODEL ?? "openai/gpt-4o";

const PROMPT_TEMPLATE = (arabic: string) => `You are translating the meanings of the Qur'an into clear, scholarly Haitian Creole (Kreyòl Ayisyen).

Translate the following Arabic ayah into Haitian Creole. Aim for:
- Accuracy of meaning (mâ'na), not literal word-by-word
- Clear, natural Haitian Creole that a literate Haitian Muslim can read aloud
- Respectful, scholarly tone — no slang
- Keep proper names (Allah, Allah's attributes like Ar-Rahman, prophet names) transliterated, not translated
- If a key Islamic term has no obvious Creole equivalent, transliterate and add a brief parenthetical gloss

Arabic ayah:
${arabic}

Respond with ONLY the Haitian Creole translation. No commentary, no English, no quotes.`;

export async function requestAIDraft(input: RequestDraftInput): Promise<AIDraftResult> {
  const { surahNumber, ayahNumber } = input;
  if (!surahNumber || !ayahNumber) {
    return { ok: false, message: "Surah and ayah numbers are required." };
  }

  if (!SUPABASE_ENABLED) {
    return { ok: false, message: "Database not configured." };
  }

  let svc;
  try {
    svc = createServiceRoleClient();
  } catch (err) {
    return { ok: false, message: `Server config error: ${err instanceof Error ? err.message : ""}`.trim() };
  }

  // 1) Fetch the Arabic source for the ayah.
  const { data: ayahRow, error: ayahErr } = await svc
    .from("ayahs")
    .select("id, surah_id, arabic_text")
    .eq("surah_number", surahNumber)
    .eq("ayah_number", ayahNumber)
    .maybeSingle();
  if (ayahErr) return { ok: false, message: `Ayah lookup failed: ${ayahErr.message}` };
  if (!ayahRow) {
    return { ok: false, message: `Ayah ${surahNumber}:${ayahNumber} not found.` };
  }
  const ayah = ayahRow as { id: string; surah_id: string; arabic_text: string };

  // 2) Call the AI Gateway. The AI SDK reads AI_GATEWAY_API_KEY when running
  //    outside Vercel; on Vercel it uses the platform's OIDC binding.
  let suggestedText: string;
  try {
    const result = await generateText({
      model: MODEL,
      prompt: PROMPT_TEMPLATE(ayah.arabic_text),
      // Modest creativity; we want consistency for sacred text.
      temperature: 0.3,
    });
    suggestedText = (result.text ?? "").trim();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, message: `AI Gateway error: ${msg}` };
  }

  if (!suggestedText) {
    return { ok: false, message: "AI returned an empty response." };
  }

  // 3) Find or create the default segment for this ayah.
  let segmentId: string;
  const { data: existing } = await svc
    .from("segments")
    .select("id")
    .eq("ayah_id", ayah.id)
    .eq("segment_number", 1)
    .maybeSingle();
  if (existing) {
    segmentId = (existing as { id: string }).id;
  } else {
    const { data: newSeg, error: segErr } = await svc
      .from("segments")
      .insert({
        surah_id: ayah.surah_id,
        ayah_id: ayah.id,
        segment_number: 1,
        arabic_segment_text: ayah.arabic_text,
        sort_order: 1,
        status: "ai_drafted",
      })
      .select("id")
      .single();
    if (segErr || !newSeg) {
      return { ok: false, message: `Segment create failed: ${segErr?.message}` };
    }
    segmentId = (newSeg as { id: string }).id;
  }

  // 4) Record the ai_suggestions row.
  const { data: sug } = await svc
    .from("ai_suggestions")
    .insert({
      segment_id: segmentId,
      suggestion_type: input.suggestionType ?? "translation_draft",
      provider: "vercel-ai-gateway",
      model: MODEL,
      prompt_version: "v1",
      input_payload: { arabic: ayah.arabic_text },
      output_payload: { text: suggestedText },
      suggested_text: suggestedText,
      confidence: 0.85,
      status: "drafted",
    })
    .select("id")
    .single();
  const suggestionId = sug ? (sug as { id: string }).id : null;

  // 5) Create a translation_versions row tagged as ai_generated.
  const { data: maxRow } = await svc
    .from("translation_versions")
    .select("version_number")
    .eq("segment_id", segmentId)
    .order("version_number", { ascending: false })
    .limit(1)
    .maybeSingle();
  const versionNumber = ((maxRow as { version_number: number } | null)?.version_number ?? 0) + 1;

  await svc.from("translation_versions").insert({
    segment_id: segmentId,
    version_number: versionNumber,
    source_type: "ai_generated",
    haitian_creole_text: suggestedText,
    change_reason: `AI draft via ${MODEL}`,
    ai_confidence: 0.85,
    is_current: false,
  });

  await recordAudit({
    actorId: null,
    action: "generated_ai_draft",
    objectType: "segment",
    objectId: segmentId,
    metadata: {
      surah: surahNumber,
      ayah: ayahNumber,
      suggestionId,
      versionNumber,
      model: MODEL,
      length: suggestedText.length,
    },
  });

  revalidatePath("/ai-drafts");
  revalidatePath("/dashboard");

  return {
    ok: true,
    message: `Draft generated (v${versionNumber}).`,
    suggestedText,
    confidence: 0.85,
  };
}
