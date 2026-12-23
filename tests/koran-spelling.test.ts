import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("the book and the app spell it Kor'an, like the verses", () => {
  for (const file of [
    "lib/book/clear-quran-intros.ts",
    "lib/book/clear-quran-sections.ts",
    "lib/book/types.ts",
    "lib/i18n/dictionaries.ts",
    "components/shared/onboarding-tour.tsx",
  ]) {
    assert.doesNotMatch(readFileSync(file, "utf8"), /\bKoran\b/, file);
  }
});
