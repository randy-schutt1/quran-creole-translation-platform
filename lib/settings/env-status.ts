// lib/settings/env-status.ts
//
// Read-only status of the secret env vars this app cares about. Used by
// the /admin page to render colored "configured / missing" badges so the
// project owner can see at a glance which Vercel env vars need attention.
//
// Values are NEVER returned — only presence and a short masked preview
// ("eyJh…" for JWTs, last 4 chars for shorter keys) so screenshots of
// the admin page can't leak secrets.

import "server-only";

export type EnvVarStatus = {
  key: string;
  label: string;
  group: "supabase" | "ai" | "exports" | "auth";
  required: boolean;
  configured: boolean;
  preview: string | null;
  description: string;
};

/**
 * Keys whose values are passwords or short secrets — for these we never
 * show a preview, only configured/not-configured. JWTs and API keys are
 * long enough that a "last 4" preview is safe and useful for identifying
 * which key is loaded.
 */
const NEVER_PREVIEW = new Set([
  "APP_PASSWORD",
  "ADMIN_PASSWORD",
  "AUTH_COOKIE_SECRET",
]);

function maskValue(key: string, raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed.length === 0) return null;
  if (NEVER_PREVIEW.has(key)) return null;
  // For long secrets (JWTs, API keys) show last 4 only — enough to
  // identify which key is loaded without leaking material that helps an
  // attacker. For very short ones, fall back to a dot mask.
  if (trimmed.length <= 8) return "•".repeat(trimmed.length);
  return `…${trimmed.slice(-4)}`;
}

function status(
  key: string,
  label: string,
  group: EnvVarStatus["group"],
  required: boolean,
  description: string,
): EnvVarStatus {
  const raw = process.env[key];
  const preview = maskValue(key, raw);
  const configured = Boolean(raw && raw.trim().length > 0);
  return {
    key,
    label,
    group,
    required,
    configured,
    preview,
    description,
  };
}

export function readEnvStatus(): EnvVarStatus[] {
  return [
    // Supabase (without these, the app runs in mock mode and nothing
    // the imam types gets persisted).
    status(
      "NEXT_PUBLIC_SUPABASE_URL",
      "Supabase URL",
      "supabase",
      true,
      "Public project URL for the Postgres database the translation lives in.",
    ),
    status(
      "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      "Supabase Anon Key",
      "supabase",
      true,
      "Public anon key used by the browser SSR helper.",
    ),
    status(
      "SUPABASE_SERVICE_ROLE_KEY",
      "Supabase Service Role Key",
      "supabase",
      true,
      "Server-only key that bypasses RLS. Required for imam imports, approvals, and audit writes.",
    ),

    // Authentication / gate.
    status(
      "APP_PASSWORD",
      "Reviewer Password",
      "auth",
      true,
      "Shared password the imam and any reviewer types at login.",
    ),
    status(
      "ADMIN_PASSWORD",
      "Admin Password",
      "auth",
      true,
      "Your personal admin password — unlocks the Admin section and delete operations.",
    ),
    status(
      "AUTH_COOKIE_SECRET",
      "Auth Cookie Secret",
      "auth",
      true,
      "HMAC secret used to sign session cookies. Should be a long random string.",
    ),

    // AI (optional — without these, Generate / Regenerate are disabled
    // but the rest of the app still works).
    status(
      "OPENROUTER_API_KEY",
      "OpenRouter API Key",
      "ai",
      false,
      "Enables the AI Drafts Generate / Regenerate buttons via OpenRouter.",
    ),
    status(
      "AI_GATEWAY_API_KEY",
      "Vercel AI Gateway Key",
      "ai",
      false,
      "Alternative to OpenRouter — Vercel AI Gateway routing through any provider.",
    ),
    status(
      "OPENAI_API_KEY",
      "OpenAI API Key",
      "ai",
      false,
      "Direct OpenAI access (only used if the AI Gateway routes through it).",
    ),
    status(
      "ANTHROPIC_API_KEY",
      "Anthropic API Key",
      "ai",
      false,
      "Direct Anthropic access (only used if the AI Gateway routes through it).",
    ),

    // Exports (Blob is optional — exports still work, this just adds
    // re-download links to the Recent Exports list).
    status(
      "BLOB_READ_WRITE_TOKEN",
      "Vercel Blob Token",
      "exports",
      false,
      "Persists generated exports to Vercel Blob so they're re-downloadable from the Exports page later.",
    ),
  ];
}
