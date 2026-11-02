// react-pdf 3.x threw "Cannot read properties of undefined (reading 'id')" on any
// Arabic line that wrapped, which took down every book PDF. Keep rendering a
// wrapping verse in the bundled font so an upgrade can't bring that back.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import test from "node:test";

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
