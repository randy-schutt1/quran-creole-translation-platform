// lib/db/fetch-all.ts
//
// Supabase/PostgREST caps any single select at ~1000 rows (db-max-rows).
// The full mushaf is 6,236 ayahs/segments, so ANY unbounded select over
// segments or ayahs silently truncates once the corpus grows — progress
// counts go wrong and exports drop ayat. Every full-corpus read must page
// with .range(); this helper does the loop.
//
// The query MUST have a stable .order() (e.g. .order("id")) so pages don't
// overlap or skip rows.

import "server-only";

const PAGE = 1000;

export interface PagedResult<T> {
  rows: T[];
  error: { message: string } | null;
}

export async function fetchAllRows<T>(
  fetchPage: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>,
): Promise<PagedResult<T>> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await fetchPage(from, from + PAGE - 1);
    if (error) return { rows, error };
    rows.push(...((data ?? []) as T[]));
    if (!data || data.length < PAGE) break;
  }
  return { rows, error: null };
}
