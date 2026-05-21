export const EDITABLE_SETTING_KEYS = [
  "platform_name",
  "default_language",
  "timezone",
  "ai_model",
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
  ai_model: "openai/gpt-4o",
  public_reader_enabled: "false",
};

export const SETTING_DESCRIPTIONS: Record<EditableSettingKey, string> = {
  platform_name: "Displayed in the header, exports, and emails.",
  default_language: "Primary translation language (ISO code).",
  timezone: "Default timezone for dates shown in the UI.",
  ai_model: "Default model for AI drafts (provider/model string).",
  public_reader_enabled: "Expose /approved publicly (true/false).",
};
