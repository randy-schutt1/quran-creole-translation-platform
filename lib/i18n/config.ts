// lib/i18n/config.ts
//
// Lightweight cookie-based i18n. English is the default; the imam can flip the
// whole UI to Haitian Creole with one toggle. The chosen locale lives in a
// cookie so BOTH server components (read via next/headers) and client
// components (read via the provider) render in the same language.

export const LOCALES = ["en", "ht"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "qctp_locale";

export function isLocale(value: string | undefined | null): value is Locale {
  return value === "en" || value === "ht";
}

export const LOCALE_LABELS: Record<Locale, string> = {
  en: "English",
  ht: "Kreyòl",
};
