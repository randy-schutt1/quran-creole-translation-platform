import "server-only";
import { TRANSLATION_DRAFT_PROMPT_VERSION } from "@/lib/ai/prompts";

export interface OpenRouterMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface OpenRouterGenerateInput {
  model: string;
  messages: OpenRouterMessage[];
  temperature: number;
  maxTokens?: number;
}

export interface OpenRouterGenerateOutput {
  text: string;
  response: unknown;
  provider: "openrouter";
  model: string;
  promptVersion: string;
  confidence: number;
}

interface OpenRouterResponse {
  choices?: Array<{
    message?: {
      content?: string | Array<{ type?: string; text?: string }>;
    };
  }>;
  model?: string;
  usage?: unknown;
  error?: { message?: string };
}

function readContent(content: string | Array<{ type?: string; text?: string }> | undefined): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (part?.type === "text" || "text" in (part ?? {}) ? part.text ?? "" : ""))
      .join("")
      .trim();
  }
  return "";
}

export async function generateWithOpenRouter(
  input: OpenRouterGenerateInput,
): Promise<OpenRouterGenerateOutput> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is missing. Add it to .env.local or your deployment secrets.");
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_URL;
  const appTitle =
    process.env.NEXT_PUBLIC_APP_NAME ?? "Haitian Creole Qur'an Meanings Translation Review Platform";

  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
    "X-OpenRouter-Title": appTitle,
  };
  if (siteUrl) {
    headers["HTTP-Referer"] = siteUrl.startsWith("http") ? siteUrl : `https://${siteUrl}`;
  }

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: input.model,
      messages: input.messages,
      temperature: input.temperature,
      max_tokens: input.maxTokens ?? 1200,
    }),
  });

  const payload = (await response.json().catch(() => null)) as OpenRouterResponse | null;
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? `OpenRouter request failed with HTTP ${response.status}.`);
  }

  const text = readContent(payload?.choices?.[0]?.message?.content).trim();
  if (!text) throw new Error("OpenRouter returned an empty response.");

  return {
    text,
    response: payload,
    provider: "openrouter",
    model: payload?.model ?? input.model,
    promptVersion: TRANSLATION_DRAFT_PROMPT_VERSION,
    confidence: 0.85,
  };
}
