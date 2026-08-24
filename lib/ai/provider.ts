import "server-only";
import { generateText } from "ai";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { SETTING_DEFAULTS } from "@/lib/settings/keys";
import {
  buildTranslationDraftMessages,
  TRANSLATION_DRAFT_PROMPT_VERSION,
} from "@/lib/ai/prompts";
import { generateWithOpenRouter } from "@/lib/ai/openrouter";
import { assertNotDemo } from "@/lib/demo/mode";

export type AIProviderKey = "openrouter" | "vercel_ai_gateway";

export interface AITextGenerationConfig {
  provider: AIProviderKey;
  model: string;
  temperature: number;
}

export interface GenerateTranslationDraftInput {
  arabic: string;
  modelOverride?: string;
  temperatureOverride?: number;
}

export interface GenerateTranslationDraftOutput {
  text: string;
  provider: string;
  model: string;
  promptVersion: string;
  inputPayload: Record<string, unknown>;
  outputPayload: Record<string, unknown>;
  confidence: number;
}

function parseProvider(value: string): AIProviderKey {
  return value === "vercel_ai_gateway" ? "vercel_ai_gateway" : "openrouter";
}

/**
 * Best-effort check that an AI provider key is present so the UI can
 * disable Generate / Regenerate buttons up-front instead of letting the
 * imam click into a "OPENROUTER_API_KEY is missing" error.
 *
 * This runs server-side at request time; if all keys are missing we return
 * false so the buttons render disabled with a helpful tooltip.
 */
export async function isAIConfigured(): Promise<boolean> {
  const config = await resolveAITextGenerationConfig();
  if (config.provider === "openrouter") {
    return Boolean(process.env.OPENROUTER_API_KEY);
  }
  // Vercel AI Gateway path: either AI_GATEWAY_API_KEY (explicit gateway) or
  // any direct provider key the SDK can route to.
  return Boolean(
    process.env.AI_GATEWAY_API_KEY ||
      process.env.OPENAI_API_KEY ||
      process.env.ANTHROPIC_API_KEY ||
      process.env.OPENROUTER_API_KEY,
  );
}

function parseTemperature(value: string | undefined): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0.3;
  return Math.max(0, Math.min(2, n));
}

async function readSettingMap(): Promise<Map<string, string>> {
  const values = new Map<string, string>();
  if (!SUPABASE_ENABLED) return values;

  try {
    const svc = createServiceRoleClient();
    const { data } = await svc
      .from("settings")
      .select("key, value")
      .in("key", ["ai_provider", "ai_model", "ai_temperature"]);
    for (const row of (data ?? []) as unknown as { key: string; value: unknown }[]) {
      const value = row.value;
      if (typeof value === "string") values.set(row.key, value);
      else if (value !== null && value !== undefined) values.set(row.key, String(value));
    }
  } catch {
    return values;
  }
  return values;
}

export async function resolveAITextGenerationConfig(
  input: Pick<GenerateTranslationDraftInput, "modelOverride" | "temperatureOverride"> = {},
): Promise<AITextGenerationConfig> {
  const settings = await readSettingMap();
  const provider = parseProvider(
    settings.get("ai_provider") ?? process.env.AI_PROVIDER ?? SETTING_DEFAULTS.ai_provider,
  );
  const model =
    input.modelOverride?.trim() ||
    settings.get("ai_model") ||
    process.env.AI_MODEL ||
    SETTING_DEFAULTS.ai_model;
  const temperature =
    input.temperatureOverride ?? parseTemperature(settings.get("ai_temperature") ?? process.env.AI_TEMPERATURE);

  return { provider, model, temperature };
}

export async function getAIModelCandidates(): Promise<string[]> {
  const defaults = SETTING_DEFAULTS.ai_model_candidates
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  if (!SUPABASE_ENABLED) return defaults;

  try {
    const svc = createServiceRoleClient();
    const { data } = await svc
      .from("settings")
      .select("value")
      .eq("key", "ai_model_candidates")
      .maybeSingle();
    const raw = (data as { value: unknown } | null)?.value;
    const value = typeof raw === "string" ? raw : raw ? String(raw) : "";
    const candidates = value
      .split(",")
      .map((m) => m.trim())
      .filter(Boolean);
    return candidates.length ? candidates : defaults;
  } catch {
    return defaults;
  }
}

export async function generateTranslationDraft(
  input: GenerateTranslationDraftInput,
): Promise<GenerateTranslationDraftOutput> {
  // Every draft generation funnels through here. Refusing costs the visitor
  // nothing — the demo's saved drafts already show what the model produces —
  // and it keeps a public URL from both spending money and generating fresh
  // proposed renderings of the Qur'an on an anonymous visitor's click.
  assertNotDemo("AI draft generation");

  const config = await resolveAITextGenerationConfig(input);
  const messages = buildTranslationDraftMessages(input.arabic);

  if (config.provider === "openrouter") {
    const result = await generateWithOpenRouter({
      model: config.model,
      messages,
      temperature: config.temperature,
    });
    return {
      text: result.text,
      provider: result.provider,
      model: result.model,
      promptVersion: result.promptVersion,
      inputPayload: { arabic: input.arabic, messages, temperature: config.temperature },
      outputPayload: { response: result.response },
      confidence: result.confidence,
    };
  }

  const prompt = messages.map((m) => `${m.role.toUpperCase()}:\n${m.content}`).join("\n\n");
  const result = await generateText({
    model: config.model,
    prompt,
    temperature: config.temperature,
  });
  return {
    text: (result.text ?? "").trim(),
    provider: "vercel-ai-gateway",
    model: config.model,
    promptVersion: TRANSLATION_DRAFT_PROMPT_VERSION,
    inputPayload: { arabic: input.arabic, messages, temperature: config.temperature },
    outputPayload: { text: result.text },
    confidence: 0.85,
  };
}
