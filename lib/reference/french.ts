// lib/reference/french.ts
//
// Server-only accessor for the French reference translation (Muhammad
// Hamidullah — the King Fahd Complex edition the imam asked to use as a
// reference). The data is a generated, committed JSON map of "surah:ayah" →
// French text (see scripts/fetch-french-reference.mjs). Imported on the server
// only so the ~1 MB payload never reaches the client bundle; pages pass just
// the ayahs they render down to client components.

import "server-only";
import data from "./fr-hamidullah.json";

const MAP = data as Record<string, string>;

/** Attribution shown wherever the French reference appears. */
export const FRENCH_REFERENCE_LABEL = "Français";
export const FRENCH_REFERENCE_SOURCE =
  "Le Noble Coran — traduction française (M. Hamidullah)";

/** French text for one ayah, or null if absent. */
export function getFrenchAyah(surah: number, ayah: number): string | null {
  return MAP[`${surah}:${ayah}`] ?? null;
}

/** All French text for a surah, keyed by ayah number. */
export function getFrenchForSurah(surah: number): Map<number, string> {
  const out = new Map<number, string>();
  for (const [key, text] of Object.entries(MAP)) {
    const [s, a] = key.split(":");
    if (Number(s) === surah) out.set(Number(a), text);
  }
  return out;
}

/** The full map keyed by "surah:ayah" — for bulk surfaces (book builder). */
export function getFrenchMap(): Record<string, string> {
  return MAP;
}
