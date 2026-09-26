// lib/annotations/highlight.ts
//
// Pure helpers for rendering colored highlights over a plain-text string.
// No DOM / React here so this is unit-testable.

export interface HighlightRange {
  id: string;
  start: number;
  end: number;
  color: string;
}

export interface HighlightSegment {
  text: string;
  /** Covering highlight color, or null for un-highlighted text. */
  color: string | null;
  /** Ids of every annotation covering this segment (topmost last). */
  ids: string[];
}

/**
 * Split `text` into consecutive segments. Each character range covered by one
 * or more highlights takes the color of the LAST (most recently added) range
 * covering it — later annotations render on top. Ranges are clamped to the
 * bounds of `text`; out-of-range or empty ranges are ignored.
 */
export function segmentText(text: string, ranges: HighlightRange[]): HighlightSegment[] {
  const len = text.length;
  const clean = ranges
    .map((r) => ({ ...r, start: Math.max(0, r.start), end: Math.min(len, r.end) }))
    .filter((r) => r.end > r.start);

  if (clean.length === 0) {
    return len > 0 ? [{ text, color: null, ids: [] }] : [];
  }

  // Boundary points where coverage can change.
  const points = new Set<number>([0, len]);
  for (const r of clean) {
    points.add(r.start);
    points.add(r.end);
  }
  const sorted = [...points].sort((a, b) => a - b);

  const segments: HighlightSegment[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (b <= a) continue;
    const covering = clean.filter((r) => r.start <= a && r.end >= b);
    // "Most recent wins": ranges are passed in creation order, so the last one
    // in the covering list is the topmost.
    const top = covering.length ? covering[covering.length - 1] : null;
    segments.push({
      text: text.slice(a, b),
      color: top ? top.color : null,
      ids: covering.map((r) => r.id),
    });
  }
  return segments;
}
