// react-pdf 3.x threw "Cannot read properties of undefined (reading 'id')" on any
// Arabic line that wrapped, which took down every book PDF. Keep rendering a
// wrapping verse in the bundled font so an upgrade can't bring that back.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import test from "node:test";
import { pdfArabic, registerArabicFont } from "../lib/book/arabic-font.ts";

const require = createRequire(join(process.cwd(), "index.js"));
const FONT = join(process.cwd(), "lib/book/fonts/ScheherazadeNew-Regular.ttf");
const VERSE =
  "۞ سَيَقُولُ ٱلسُّفَهَآءُ مِنَ ٱلنَّاسِ مَا وَلَّىٰهُمْ عَن قِبْلَتِهِمُ ٱلَّتِى كَانُوا۟ عَلَيْهَا ۚ قُل لِّلَّهِ ٱلْمَشْرِقُ وَٱلْمَغْرِبُ ۚ يَهْدِى مَن يَشَآءُ إِلَىٰ صِرَٰطٍۢ مُّسْتَقِيمٍۢ ﴿142﴾";

test("the bundled Arabic font renders a verse that wraps over several lines", async () => {
  assert.ok(existsSync(FONT), "font file is missing");
  const React = require("react");
  const { Document, Page, Text, Font, pdf } = require("@react-pdf/renderer");
  Font.register({ family: "Arabic", src: FONT });
  const c = React.createElement;
  const doc = c(Document, null,
    c(Page, { size: "A5", style: { padding: 60 } },
      c(Text, { style: { fontFamily: "Arabic", fontSize: 15, direction: "rtl", textAlign: "right" } }, VERSE),
    ),
  );
  const bytes = Buffer.from(await (await pdf(doc).toBlob()).arrayBuffer());
  assert.equal(bytes.subarray(0, 5).toString(), "%PDF-");
});

// 1:5 — starts with إ, and has a second one mid-line that always rendered.
const IYYAKA = "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ";
const ALEF = "uni0627";
// A pause mark sits after its word, with a space on both sides.
const PAUSE_VERSE = "ذَٰلِكَ ٱلْكِتَـٰبُ لَا رَيْبَ ۛ فِيهِ ۛ هُدًۭى لِّلْمُتَّقِينَ";

/** Lay out text with the real engine and return its lines of glyphs. */
async function layOut(text: string, family: string, width = 400) {
  const React = require("react");
  const { Document, Page, Text, Font, pdf } = require("@react-pdf/renderer");
  const layout = require("@react-pdf/layout");
  const layoutDocument = layout.default ?? layout;
  const c = React.createElement;
  const instance = pdf(c(Document, null,
    c(Page, { size: [width, 800], style: { padding: 20 } },
      c(Text, { style: { fontFamily: family, fontSize: 15, direction: "rtl", textAlign: "right" } }, text),
    ),
  ));
  const root = await layoutDocument(instance.container.document, Font);
  const find = (node: { type?: string; lines?: unknown[]; children?: unknown[] }): { string: string; runs: { glyphs: { name: string; codePoints: number[] }[] }[] }[] | null => {
    if (node.type === "TEXT" && node.lines) return node.lines as never;
    for (const child of (node.children ?? []) as never[]) {
      const lines = find(child);
      if (lines) return lines;
    }
    return null;
  };
  return find(root)!;
}

async function render(text: string, family: string): Promise<void> {
  const React = require("react");
  const { Document, Page, Text, pdf } = require("@react-pdf/renderer");
  const c = React.createElement;
  await pdf(c(Document, null,
    c(Page, { size: "A5" }, c(Text, { style: { fontFamily: family, direction: "rtl" } }, text)),
  )).toBlob();
}

test("a line starting with أ, إ or آ keeps its alef", async () => {
  const { Font } = require("@react-pdf/renderer");
  for (const word of ["إِيَّاكَ", "أَعْبُدُ", "آدم"]) {
    const font = registerArabicFont(Font);
    const lines = await layOut(pdfArabic(word), font.family);
    const names = lines.flatMap((l) => l.runs.flatMap((r) => r.glyphs.map((g) => g.name)));
    font.release();
    assert.ok(names.some((n) => n.startsWith(ALEF)), `${word} lost its alef: ${names.join(" ")}`);
  }
});

test("pdfArabic leaves no composed hamza letter and every letter keeps a glyph", async () => {
  assert.equal(/[\u0622\u0623\u0625]/.test(pdfArabic(IYYAKA + " أَ آ")), false);
  const { Font } = require("@react-pdf/renderer");
  const font = registerArabicFont(Font);
  const lines = await layOut(pdfArabic(IYYAKA), font.family);
  font.release();
  const alefs = lines.flatMap((l) => l.runs.flatMap((r) => r.glyphs)).filter((g) => g.name.startsWith(ALEF));
  assert.equal(alefs.length, 4); // two in each إِيَّاكَ
});

test("a pause mark never starts a line", async () => {
  const { Font } = require("@react-pdf/renderer");
  const font = registerArabicFont(Font);
  // Narrow enough that some width breaks right before each mark without the no-break space.
  for (let width = 120; width < 420; width += 5) {
    const lines = await layOut(pdfArabic(PAUSE_VERSE), font.family, width);
    for (const line of lines.slice(1)) {
      const logical = Array.from(line.string).reverse().join("").trim();
      assert.equal(/^[\u06D6-\u06DC]/.test(logical), false, `width ${width}: "${logical}"`);
    }
  }
  font.release();
});

test("a render does not corrupt the renders after it", async () => {
  const { Font } = require("@react-pdf/renderer");
  const first = registerArabicFont(Font);
  await render(pdfArabic(VERSE), first.family);
  first.release();
  assert.equal(Font.getRegisteredFonts()[first.family], undefined);

  // Writing the PDF caches composite glyphs' parts with no code points. Only the
  // font's own kashida legitimately has none.
  const second = registerArabicFont(Font);
  assert.notEqual(second.family, first.family);
  const lines = await layOut(pdfArabic(IYYAKA + " " + VERSE), second.family, 300);
  second.release();
  const empty = lines
    .flatMap((l) => l.runs.flatMap((r) => r.glyphs))
    .filter((g) => g.codePoints.length === 0 && g.name !== "absAutoKashida");
  assert.deepEqual(empty.map((g) => g.name), []);
});

test("a line never breaks inside a verse mark or adds a hyphen to the Arabic", async () => {
  const { Font } = require("@react-pdf/renderer");
  const font = registerArabicFont(Font);
  // react-pdf hyphenated ﴿142﴾ between its bracket and its number at some widths
  // (patches/@react-pdf+textkit). Try enough widths to have hit one.
  for (let width = 90; width < 420; width += 3) {
    for (const line of await layOut(pdfArabic(`${PAUSE_VERSE} ﴿2﴾ ${VERSE}`), font.family, width)) {
      assert.equal(line.string.includes("-"), false, `width ${width}: "${line.string}"`);
      const count = (ch: string) => line.string.split(ch).length;
      assert.equal(count("﴿"), count("﴾"), `width ${width}: "${line.string}"`);
    }
  }
  font.release();
});
