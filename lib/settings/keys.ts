export const EDITABLE_SETTING_KEYS = [
  "platform_name",
  "default_language",
  "timezone",
  "ai_provider",
  "ai_model",
  "ai_model_candidates",
  "ai_temperature",
  "bismillah_translation_ht",
  "public_reader_enabled",
  "french_reference_enabled",
  "english_reference_enabled",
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
  ai_model: "deepseek/deepseek-r1",
  ai_model_candidates: "deepseek/deepseek-r1, qwen/qwen3-235b-a22b, google/gemma-3-27b-it, tencent/hy3-preview",
  ai_temperature: "0.3",
  bismillah_translation_ht: "",
  public_reader_enabled: "false",
  french_reference_enabled: "false",
  english_reference_enabled: "false",
};

export const SETTING_DESCRIPTIONS: Record<EditableSettingKey, string> = {
  platform_name: "Displayed in the header, exports, and emails.",
  default_language: "Primary translation language (ISO code).",
  timezone: "Default timezone for dates shown in the UI.",
  ai_provider: "AI provider for draft generation: openrouter or vercel_ai_gateway.",
  ai_model: "Active model for AI drafts. Pick one from your candidates list.",
  ai_model_candidates: "Comma-separated model ids shown in the AI Model dropdown above.",
  ai_temperature: "AI draft sampling temperature from 0 to 2. Lower is more conservative.",
  bismillah_translation_ht: "Fixed Haitian Creole translation of \"Bismillah ar-Rahman ar-Rahim\". Shown above ayah 1 of every surah except Al-Fatihah (1) and At-Tawbah (9). Decide once; applied everywhere.",
  public_reader_enabled: "Expose /approved publicly (true/false).",
  french_reference_enabled:
    "Show the French reference translation (Hamidullah) alongside ayahs in the reader, workspace, and book builder (true/false). Saved here so it persists across devices.",
  english_reference_enabled:
    "Show the English reference translation (Saheeh International) alongside ayahs in the reader, workspace, and book builder (true/false). Saved here so it persists across devices.",
};
