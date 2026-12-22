// pdfkit requires its built-in fonts in a way Next's file tracer cannot follow, so
// the deployed functions only get them if next.config.mjs lists them. Without
// this every PDF export fails in production while working locally.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import nextConfig from "../next.config.mjs";

const FONTS = "./node_modules/pdfkit/js/standard-fonts/**";

test("both PDF routes ship pdfkit's built-in fonts", () => {
  assert.ok(existsSync(join(process.cwd(), "node_modules/pdfkit/js/standard-fonts/Helvetica.cjs")));
  for (const route of ["/api/export", "/api/book/export"]) {
    assert.ok(nextConfig.outputFileTracingIncludes?.[route]?.includes(FONTS), `${route} is missing ${FONTS}`);
  }
});
