// lib/reference/index.ts
//
// Server-only accessor for reference translations shown alongside each ayah.
// Each source is a generated, committed JSON map of "surah:ayah" → text (see
// scripts/fetch-*-reference.mjs). Imported on the server only so the ~1 MB
// payloads never reach the client bundle; pages pass just the ayahs they
// render down to client components.
//
//   - fr → Muhammad Hamidullah (King Fahd Complex French edition)
//   - en → Saheeh International (faithful modern English)

import "server-only";
import fr from "./fr-hamidullah.json";
import en from "./en-saheeh.json";

export type RefSource = "fr" | "en";

const MAPS: Record<RefSource, Record<string, string>> = {
  fr: fr as Record<string, string>,
  en: en as Record<string, string>,
};

/** Human label for each source (also used as the toggle pill text). */
export const REF_LABELS: Record<RefSource, string> = {
  fr: "Français",
  en: "English",
};

/** Longer attribution for each source. */
export const REF_SOURCES: Record<RefSource, string> = {
  fr: "Le Noble Coran — traduction française (M. Hamidullah)",
  en: "Saheeh International (English)",
};

/** Reference text for one ayah from one source, or null if absent. */
export function getRefAyah(source: RefSource, surah: number, ayah: number): string | null {
  return MAPS[source][`${surah}:${ayah}`] ?? null;
}

/** The full "surah:ayah" → text map for a source (for bulk surfaces). */
export function getRefMap(source: RefSource): Record<string, string> {
  return MAPS[source];
}
