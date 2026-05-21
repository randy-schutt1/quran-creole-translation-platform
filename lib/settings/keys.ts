export const EDITABLE_SETTING_KEYS = [
  "platform_name",
  "default_language",
  "timezone",
  "ai_provider",
  "ai_model",
  "ai_model_candidates",
  "ai_temperature",
  "public_reader_enabled",
] as const;

export type EditableSettingKey = (typeof EDITABLE_SETTING_KEYS)[number];

export interface SettingRow {
  key: EditableSettingKey;
  value: string;
  description: string;
}

export const SETTING_DEFAULTS: Record<EditableSettingKey, string> = {
  platform_name: "Haitian Creole Qur'an Meanings Translation Platform",
  default_language: "ht",
  timezone: "America/Port-au-Prince",
  ai_provider: "openrouter",
  ai_model: "openai/gpt-4o",
  ai_model_candidates: "openai/gpt-4o, anthropic/claude-sonnet-4.5, google/gemini-2.5-pro",
  ai_temperature: "0.3",
  public_reader_enabled: "false",
};

export const SETTING_DESCRIPTIONS: Record<EditableSettingKey, string> = {
  platform_name: "Displayed in the header, exports, and emails.",
  default_language: "Primary translation language (ISO code).",
  timezone: "Default timezone for dates shown in the UI.",
  ai_provider: "AI provider for draft generation: openrouter or vercel_ai_gateway.",
  ai_model: "Default model for AI drafts. For OpenRouter, use provider/model format.",
  ai_model_candidates: "Comma-separated model ids shown in the AI Drafts model selector.",
  ai_temperature: "AI draft sampling temperature from 0 to 2. Lower is more conservative.",
  public_reader_enabled: "Expose /approved publicly (true/false).",
};
