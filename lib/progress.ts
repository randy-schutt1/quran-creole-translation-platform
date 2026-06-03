import type { SegmentStatus, SurahStatus } from "../types/database";

export const COMPLETED_SEGMENT_STATUSES = [
  "approved",
  "approved_pending_lock",
  "final_locked",
  "published",
] as const satisfies readonly SegmentStatus[];

const AWAITING_SEGMENT_STATUSES = ["awaiting_review", "in_review"] as const satisfies readonly SegmentStatus[];

const completedSegmentStatusSet = new Set<string>(COMPLETED_SEGMENT_STATUSES);
const awaitingSegmentStatusSet = new Set<string>(AWAITING_SEGMENT_STATUSES);

export interface SegmentProgressStatus {
  ayahId: string;
  status: SegmentStatus | string;
}

export interface OverallAyahProgress {
  completedAyahs: number;
  totalAyahs: number;
  percentage: number;
}

export interface SurahProgressSummary {
  completedAyahs: number;
  totalAyahs: number;
  progress: number;
  awaitingCount: number;
  status: SurahStatus;
}

function percent(numerator: number, denominator: number, decimalPlaces = 0): number {
  if (denominator <= 0) return 0;
  const factor = 10 ** decimalPlaces;
  const raw = (numerator / denominator) * 100;
  return Math.max(0, Math.min(100, Math.round(raw * factor) / factor));
}

function countCompletedAyahs(segmentStatuses: SegmentProgressStatus[]): number {
  const byAyah = new Map<string, string[]>();

  for (const segment of segmentStatuses) {
    const statuses = byAyah.get(segment.ayahId) ?? [];
    statuses.push(segment.status);
    byAyah.set(segment.ayahId, statuses);
  }

  let completed = 0;
  for (const statuses of byAyah.values()) {
    if (
      statuses.length > 0 &&
      statuses.every((status) => completedSegmentStatusSet.has(status))
    ) {
      completed += 1;
    }
  }

  return completed;
}

export function calculateOverallAyahProgress(input: {
  totalAyahs: number;
  completedAyahs: number;
}): OverallAyahProgress {
  const totalAyahs = Math.max(0, input.totalAyahs);
  const completedAyahs = Math.max(0, Math.min(input.completedAyahs, totalAyahs));

  return {
    completedAyahs,
    totalAyahs,
    percentage: percent(completedAyahs, totalAyahs, 2),
  };
}

export function calculateSurahProgress(input: {
  ayahCount: number;
  segmentStatuses: SegmentProgressStatus[];
  storedStatus: SurahStatus;
}): SurahProgressSummary {
  const totalAyahs = Math.max(0, input.ayahCount);
  const completedAyahs = Math.min(countCompletedAyahs(input.segmentStatuses), totalAyahs);
  const statuses = input.segmentStatuses.map((segment) => segment.status);
  const awaitingCount = statuses.filter((status) =>
    awaitingSegmentStatusSet.has(status),
  ).length;
  const progress = percent(completedAyahs, totalAyahs);

  let status: SurahStatus = "not_started";
  if (completedAyahs === totalAyahs && totalAyahs > 0) {
    status =
      input.storedStatus === "final_locked" || input.storedStatus === "published"
        ? input.storedStatus
        : "approved";
  } else if (statuses.includes("needs_revision")) {
    status = "needs_revision";
  } else if (statuses.some((status) => awaitingSegmentStatusSet.has(status))) {
    status = "in_review";
  } else if (statuses.includes("ai_drafted")) {
    status = "ai_drafted";
  }

  return {
    completedAyahs,
    totalAyahs,
    progress,
    awaitingCount,
    status,
  };
}

export function formatCompletedAyahs(progress: OverallAyahProgress): string {
  return `${progress.completedAyahs.toLocaleString()} / ${progress.totalAyahs.toLocaleString()}`;
}

export function formatProgressPercent(value: number): string {
  if (Number.isInteger(value)) return `${value}%`;
  return `${value.toFixed(2).replace(/0+$/, "").replace(/\.$/, "")}%`;
}
