// lib/db/versions.ts
import "server-only";
import {
  fatihaVersions as mockVersions,
  fatihaDiff as mockDiff,
  type Version,
} from "@/lib/mock/versions";

export type { Version };

export async function getFatihaVersions(): Promise<Version[]> {
  // Real impl: select translation_versions for segments under surah_id=1, join
  // with profiles for author, derive label/status. Falls back to mock since
  // no production translations are imported yet.
  return mockVersions;
}

export async function getFatihaDiff(): Promise<typeof mockDiff> {
  return mockDiff;
}
