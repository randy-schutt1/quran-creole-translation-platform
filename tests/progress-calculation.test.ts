import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateOverallAyahProgress,
  calculateSurahProgress,
  formatCompletedAyahs,
} from "../lib/progress.ts";

test("overall ayah progress counts completed ayahs from approved segment statuses", () => {
  const result = calculateOverallAyahProgress({
    totalAyahs: 6236,
    completedAyahs: 2,
  });

  assert.equal(result.completedAyahs, 2);
  assert.equal(result.totalAyahs, 6236);
  assert.equal(result.percentage, 0.03);
  assert.equal(formatCompletedAyahs(result), "2 / 6,236");
});

test("surah progress rounds from completed ayahs and derives review status", () => {
  const result = calculateSurahProgress({
    ayahCount: 286,
    segmentStatuses: [
      { ayahId: "2:1", status: "approved" },
      { ayahId: "2:2", status: "final_locked" },
      { ayahId: "2:3", status: "needs_revision" },
      { ayahId: "2:4", status: "in_review" },
    ],
    storedStatus: "not_started",
  });

  assert.equal(result.completedAyahs, 2);
  assert.equal(result.progress, 1);
  assert.equal(result.awaitingCount, 1);
  assert.equal(result.status, "needs_revision");
});

test("a fully completed surah preserves locked or published final states", () => {
  assert.equal(
    calculateSurahProgress({
      ayahCount: 2,
      segmentStatuses: [
        { ayahId: "1", status: "final_locked" },
        { ayahId: "2", status: "published" },
      ],
      storedStatus: "published",
    }).status,
    "published",
  );
});
