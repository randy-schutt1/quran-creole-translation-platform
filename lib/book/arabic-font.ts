// lib/book/arabic-font.ts
//
// The Arabic font and text preparation shared by the PDF renderers (the book
// and the Exports page). Kept free of "server-only" so the tests can import it.

import { join } from "node:path";
import type { Font as FontStore } from "@react-pdf/renderer";

// Bundled for the PDF (next.config.mjs traces it into the function); the DOCX only
// names it, and Word substitutes another Arabic font if it is not installed. Scheherazade
// covers every codepoint in the mushaf text, and the renderer places its Qur'anic
// pause marks on the right word — with Amiri they land away from it, even on
// another line.
export const ARABIC_FONT = "Scheherazade New";
const ARABIC_FONT_PATH = join(process.cwd(), "lib/book/fonts/ScheherazadeNew-Regular.ttf");

let registrations = 0;

/**
 * Register a copy of the font for one render; call release() when it is done.
 *
 * A shared copy corrupts every render after the first in a warm process. Writing
 * a PDF loads the parts of composite glyphs (the alef among them) into the font's
 * glyph cache with no code points, later layouts get those cached glyphs back, and
 * react-pdf's string-to-glyph mapping shifts: words split across lines and letters
 * drop. A separate family per render also keeps concurrent requests apart.
 */
export function registerArabicFont(font: typeof FontStore): { family: string; release: () => void } {
  registrations += 1;
  const family = `${ARABIC_FONT} ${registrations}`;
  font.register({ family, src: ARABIC_FONT_PATH });
  // The default hyphenates by English rules: it split "Al-lah", and put a hyphen
  // into the Arabic when a verse number fell at the end of a line.
  font.registerHyphenationCallback((word) => [word]);
  return {
    family,
    release: () => {
      delete font.getRegisteredFonts()[family];
    },
  };
}

/**
 * Every Arabic string drawn by react-pdf goes through this.
 *
 * - The font splits آ أ إ into a bare alef plus a mark, and that mark glyph has no
 *   code points. react-pdf then starts any line or run beginning with one of these
 *   letters at the mark, so the alef is not drawn. Passing the alef and the mark as
 *   separate code points gives the same glyphs with the mapping intact. Only these
 *   three: a full NFD would also reorder the vowel marks.
 * - A pause mark (ۖ ۗ ۚ …) follows its word after a space, where a line could break
 *   and strand it at the start of the next line. A no-break space keeps it with its
 *   word and shapes the same.
 */
export function pdfArabic(text: string): string {
  return text
    .replace(/[\u0622\u0623\u0625]/g, (ch) => ch.normalize("NFD"))
    .replace(/ (?=[\u06D6-\u06DC\u06E9])/g, "\u00A0");
}
