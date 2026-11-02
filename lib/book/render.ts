// lib/book/render.ts
//
// Server-side renderers that turn a CompiledBook into a downloadable PDF or
// DOCX. Both walk the same ordered element list produced by compileBook(), so
// the exported file mirrors the on-screen preview.

import "server-only";
import { join } from "node:path";
import { nodeRequire } from "@/lib/server/node-require";
import {
  SECTION_ATTRIBUTION,
  type BookConfig,
  type BookElement,
  type CompiledBook,
} from "@/lib/book/types";

const BISMILLAH_AR = "بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";
const BISMILLAH_HT = "Nan non Allah, Mizèrikòd la, ki gen Mizèrikòd";

// Bundled for the PDF (next.config.mjs traces it into the function); the DOCX only
// names it, and Word substitutes another Arabic font if it is not installed. Scheherazade
// covers every codepoint in the mushaf text, and the renderer places its Qur'anic
// pause marks on the right word — with Amiri they land away from it, even on
// another line.
const ARABIC_FONT = "Scheherazade New";
const ARABIC_FONT_PATH = join(process.cwd(), "lib/book/fonts/ScheherazadeNew-Regular.ttf");

function paragraphs(text: string): string[] {
  return text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
}

const UNTRANSLATED = "[tradiksyon poko fèt]";

// What the PDF's built-in Times can draw beyond Latin-1 (the rest of WinAnsi).
const WIN_ANSI_EXTRA = new Set("–—‘’‚“”„†‡•…‰‹›€™ŠšŒœŽžŸƒˆ˜");

/**
 * The PDF's built-in Times font only covers WinAnsi, so transliterations like
 * "Sayaqūl" or "Alif Lām Mīm" print with broken glyphs. Fold anything beyond it
 * to its base letter (ū → u) and drop marks like ʿ. Creole è/ò and punctuation
 * like — and ’ are untouched.
 */
function latin1(text: string): string {
  return Array.from(text, (ch) =>
    ch.charCodeAt(0) <= 0xff || WIN_ANSI_EXTRA.has(ch)
      ? ch
      : Array.from(ch.normalize("NFD")).filter((c) => c.charCodeAt(0) <= 0xff).join(""),
  ).join("");
}

/** "Medinan · 286 vèsè", or for part of a surah "kontinye · vèsè 142–252 nan 286". */
function surahMeta(el: Extract<BookElement, { kind: "surah-header" }>): string {
  const place = el.revelationPlace ? `${el.revelationPlace} · ` : "";
  if (!el.range) return `${place}${el.ayahCount} vèsè`;
  const cont = el.range.continued ? "kontinye · " : place;
  return `${cont}vèsè ${el.range.start}–${el.range.end} nan ${el.ayahCount}`;
}

/** The Arabic of a merged paragraph: each verse followed by its ﴿n﴾ marker. */
function arabicText(ayahs: { number: number; arabic: string }[]): string {
  return ayahs.map((a) => `${a.arabic} ﴿${a.number}﴾`).join(" ");
}

// ---------------------------------------------------------------------------
// PDF
// ---------------------------------------------------------------------------

export async function renderBookPdf(book: CompiledBook, config: BookConfig): Promise<Buffer> {
  const React = nodeRequire<typeof import("react")>("react");
  const { Document, Page, Text, View, StyleSheet, Font, pdf } = await import("@react-pdf/renderer");

  Font.register({ family: ARABIC_FONT, src: ARABIC_FONT_PATH });

  // A line height set on the page reaches children as a fixed height, not as a
  // multiple of their own size, so anything much larger than the body sets its own.
  const styles = StyleSheet.create({
    page: { paddingVertical: 56, paddingHorizontal: 64, fontSize: 11, fontFamily: "Times-Roman", lineHeight: 1.5, color: "#1c1a17" },
    coverWrap: { flexGrow: 1, alignItems: "center", justifyContent: "center", textAlign: "center" },
    edition: { fontSize: 10, letterSpacing: 3, color: "#9a7b2f", textTransform: "uppercase", marginBottom: 24 },
    title: { fontSize: 34, lineHeight: 1.2, fontFamily: "Times-Bold", marginBottom: 10 },
    subtitle: { fontSize: 15, fontStyle: "italic", color: "#5b5346" },
    rule: { width: 70, height: 1, backgroundColor: "#c9a24b", marginVertical: 22 },
    coverMeta: { fontSize: 11, color: "#6f665a", marginTop: 4 },
    copyright: { fontSize: 9.5, color: "#5b5346", marginBottom: 3 },
    h2: { fontSize: 20, lineHeight: 1.2, fontFamily: "Times-Bold", textAlign: "center", marginBottom: 16 },
    para: { fontSize: 11, marginBottom: 6, textAlign: "justify" },
    tocSection: { fontSize: 12, fontFamily: "Times-Bold", marginTop: 8, marginBottom: 2 },
    tocSurah: { fontSize: 11, marginLeft: 14, marginBottom: 1 },
    sectionLabel: { fontSize: 11, letterSpacing: 3, color: "#9a7b2f", textTransform: "uppercase", marginBottom: 8 },
    sectionTitle: { fontSize: 26, lineHeight: 1.2, fontFamily: "Times-Bold", marginBottom: 16, textAlign: "center" },
    passage: { fontSize: 11.5, fontFamily: "Times-Bold", textAlign: "center", marginTop: 12, marginBottom: 5, color: "#9a7b2f", textTransform: "uppercase", letterSpacing: 0.5 },
    surahName: { fontSize: 22, lineHeight: 1.2, fontFamily: "Times-Bold", textAlign: "center" },
    surahSub: { fontSize: 12, fontStyle: "italic", color: "#6f665a", textAlign: "center", marginBottom: 2 },
    surahMeta: { fontSize: 9.5, color: "#9a8f7d", textAlign: "center", textTransform: "uppercase", marginBottom: 14 },
    bismillahAr: { fontSize: 16, fontFamily: ARABIC_FONT, direction: "rtl", textAlign: "center", lineHeight: 2, marginBottom: 2 },
    bismillahHt: { fontSize: 11, fontStyle: "italic", color: "#6f665a", textAlign: "center", marginBottom: 12 },
    ayahAr: { fontSize: 15, fontFamily: ARABIC_FONT, direction: "rtl", textAlign: "right", lineHeight: 2, marginBottom: 2 },
    ayahHt: { fontSize: 11, marginBottom: 8, textAlign: "justify" },
    ayahNum: { fontFamily: "Times-Bold", color: "#9a7b2f" },
    paraAr: { fontSize: 15, fontFamily: ARABIC_FONT, direction: "rtl", textAlign: "right", lineHeight: 2, marginBottom: 4 },
    verseNum: { fontSize: 7, fontFamily: "Times-Bold", color: "#9a7b2f", verticalAlign: "super" },
  });

  const c = React.createElement;
  const pages: React.ReactElement[] = [];
  let key = 0;
  const k = () => `e${key++}`;

  // A single surah or juz prints on its own: no cover or copyright block.
  const wholeBook = book.scope.kind === "full";

  // Cover + copyright as dedicated pages.
  if (wholeBook) pages.push(
    c(Page, { size: "A5", style: styles.page, key: k() },
      c(View, { style: styles.coverWrap },
        config.edition ? c(Text, { style: styles.edition }, config.edition) : null,
        c(Text, { style: styles.title }, config.title || "Untitled"),
        config.subtitle ? c(Text, { style: styles.subtitle }, config.subtitle) : null,
        c(View, { style: styles.rule }),
        config.translator ? c(Text, { style: styles.coverMeta }, `Tradiksyon pa ${config.translator}`) : null,
        config.publisher ? c(Text, { style: styles.coverMeta }, config.publisher) : null,
        config.year ? c(Text, { style: styles.coverMeta }, config.year) : null,
      ),
    ),
  );

  // Flowing content — react-pdf paginates automatically inside one Page, but its
  // time grows much faster than the length of that Page. So every surah gets its
  // own, which also starts it on a fresh page as in the DOCX.
  let flow: React.ReactElement[] = [];
  const flushPage = () => {
    if (flow.length) pages.push(c(Page, { size: "A5", style: styles.page, key: k() }, ...flow));
    flow = [];
  };
  // A single surah or juz: a juz's opener shares its page with the first surah.
  let afterOpener = false;

  // Copyright block
  if (wholeBook) flow.push(c(View, { key: k(), style: { marginBottom: 20 } },
    config.copyright ? c(Text, { style: styles.copyright }, config.copyright) : null,
    config.isbn ? c(Text, { style: styles.copyright }, `ISBN ${config.isbn}`) : null,
    config.year ? c(Text, { style: styles.copyright }, `© ${config.year} ${config.publisher || ""}`.trim()) : null,
    c(Text, { style: { ...styles.copyright, marginTop: 6, color: "#9a8f7d" } }, SECTION_ATTRIBUTION),
  ));

  for (const el of book.elements) {
    if (el.kind === "title-page" || el.kind === "copyright") continue;
    if (el.kind === "front-matter" || el.kind === "back-matter") {
      flushPage();
      flow.push(c(View, { key: k(), style: { marginBottom: 18 } },
        c(Text, { style: styles.h2 }, latin1(el.block.title)),
        ...paragraphs(el.block.body).map((p) => c(Text, { key: k(), style: styles.para }, latin1(p))),
      ));
    } else if (el.kind === "toc") {
      flushPage();
      flow.push(c(View, { key: k(), style: { marginBottom: 18 } },
        c(Text, { style: styles.h2 }, config.tocTitle || "Tab Matyè"),
        ...el.entries.map((e) =>
          c(Text, { key: k(), style: e.level === 0 ? styles.tocSection : styles.tocSurah },
            latin1(e.detail ? `${e.label} — ${e.detail}` : e.label)),
        ),
      ));
    } else if (el.kind === "section") {
      flushPage();
      afterOpener = !wholeBook;
      flow.push(c(View, { key: k(), style: { marginTop: 24, marginBottom: 16, textAlign: "center" } },
        c(Text, { style: styles.sectionLabel }, latin1(el.label)),
        el.title ? c(Text, { style: styles.sectionTitle }, latin1(el.title)) : null,
        ...paragraphs(el.intro).map((p) => c(Text, { key: k(), style: styles.para }, latin1(p))),
      ));
    } else if (el.kind === "surah-header") {
      if (!afterOpener) flushPage();
      afterOpener = false;
      flow.push(c(View, { key: k(), style: { marginTop: 18, marginBottom: 4 } },
        c(Text, { style: styles.surahName }, latin1(`${el.number}. ${el.nameTransliteration}`)),
        c(Text, { style: styles.surahSub }, latin1(el.nameEnglish)),
        c(Text, { style: styles.surahMeta }, surahMeta(el)),
        ...(el.intro ? paragraphs(el.intro).map((p) => c(Text, { key: k(), style: styles.para }, latin1(p))) : []),
        el.showBismillah
          ? c(View, { style: { marginTop: 8 } },
              config.includeArabic ? c(Text, { style: styles.bismillahAr }, BISMILLAH_AR) : null,
              c(Text, { style: styles.bismillahHt }, BISMILLAH_HT),
            )
          : null,
      ));
    } else if (el.kind === "passage") {
      flow.push(c(Text, { key: k(), style: styles.passage }, latin1(el.title)));
    } else if (el.kind === "ayah") {
      if (el.omitted) continue;
      const numPrefix = config.includeArabic ? "" : `${el.ayahNumber}. `;
      flow.push(c(View, { key: k(), wrap: false },
        config.includeArabic ? c(Text, { style: styles.ayahAr }, `${el.arabic} ﴿${el.ayahNumber}﴾`) : null,
        c(Text, { style: styles.ayahHt }, numPrefix + latin1(el.creole.trim() || UNTRANSLATED)),
      ));
    } else if (el.kind === "paragraph") {
      // Section by section: the section's Arabic as one block, then its Creole
      // as one paragraph with small verse numbers inline.
      const shown = el.ayahs.filter((a) => !a.omitted);
      if (!shown.length) continue;
      flow.push(c(View, { key: k(), style: { marginBottom: 4 } },
        config.includeArabic ? c(Text, { style: styles.paraAr }, arabicText(shown)) : null,
        c(Text, { style: styles.ayahHt },
          ...shown.flatMap((a, i) => [
            c(Text, { key: k(), style: styles.verseNum }, `${a.number} `),
            latin1(a.creole.trim() || UNTRANSLATED) + (i < shown.length - 1 ? " " : ""),
          ]),
        ),
      ));
    }
  }

  flushPage();

  const docEl = c(Document, null, ...pages);
  const blob = await pdf(docEl as never).toBlob();
  const ab = await blob.arrayBuffer();
  return Buffer.from(ab);
}

// ---------------------------------------------------------------------------
// DOCX
// ---------------------------------------------------------------------------

export async function renderBookDocx(book: CompiledBook, config: BookConfig): Promise<Buffer> {
  const { Document, Packer, Paragraph, HeadingLevel, TextRun, AlignmentType, PageBreak } = await import("docx");

  // A bidirectional paragraph starts at the right edge by default. Giving one
  // AlignmentType.RIGHT would put it on the left, since Word flips it for RTL.
  const arabicRun = (text: string, size: number) =>
    new TextRun({ text, rightToLeft: true, size, font: ARABIC_FONT });

  const children: InstanceType<typeof Paragraph>[] = [];
  const wholeBook = book.scope.kind === "full";
  // A single surah or juz starts on page 1, and a juz's opener shares its page
  // with the first surah — so skip the break in those two spots.
  let skipNextBreak = !wholeBook;
  const pageBreak = () => {
    if (skipNextBreak) skipNextBreak = false;
    else children.push(new Paragraph({ children: [new PageBreak()] }));
  };

  // Title page
  if (wholeBook) {
    children.push(new Paragraph({ text: "", spacing: { before: 2000 } }));
    if (config.edition) children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: config.edition.toUpperCase(), color: "9a7b2f" })] }));
    children.push(new Paragraph({ alignment: AlignmentType.CENTER, heading: HeadingLevel.TITLE, children: [new TextRun({ text: config.title || "Untitled" })] }));
    if (config.subtitle) children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: config.subtitle, italics: true })] }));
    if (config.translator) children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `Tradiksyon pa ${config.translator}` })] }));
    if (config.publisher) children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: config.publisher })] }));
    if (config.year) children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: config.year })] }));
    children.push(new Paragraph({ children: [new PageBreak()] }));

    // Copyright
    if (config.copyright) children.push(new Paragraph({ children: [new TextRun({ text: config.copyright, size: 18, color: "5b5346" })] }));
    if (config.isbn) children.push(new Paragraph({ children: [new TextRun({ text: `ISBN ${config.isbn}`, size: 18, color: "5b5346" })] }));
    children.push(new Paragraph({ children: [new TextRun({ text: SECTION_ATTRIBUTION, size: 16, color: "9a8f7d" })] }));
  }

  for (const el of book.elements) {
    if (el.kind === "title-page" || el.kind === "copyright") continue;
    if (el.kind === "front-matter" || el.kind === "back-matter") {
      pageBreak();
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER, children: [new TextRun({ text: el.block.title })] }));
      for (const p of paragraphs(el.block.body)) children.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, children: [new TextRun({ text: p })] }));
    } else if (el.kind === "toc") {
      pageBreak();
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER, children: [new TextRun({ text: config.tocTitle || "Tab Matyè" })] }));
      for (const e of el.entries) {
        children.push(new Paragraph({
          indent: e.level === 1 ? { left: 360 } : undefined,
          children: [new TextRun({ text: e.detail ? `${e.label} — ${e.detail}` : e.label, bold: e.level === 0 })],
        }));
      }
    } else if (el.kind === "section") {
      pageBreak();
      children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: el.label.toUpperCase(), color: "9a7b2f" })] }));
      if (el.title) children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER, children: [new TextRun({ text: el.title })] }));
      for (const p of paragraphs(el.intro)) children.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, children: [new TextRun({ text: p })] }));
      if (!wholeBook) skipNextBreak = true;
    } else if (el.kind === "surah-header") {
      pageBreak();
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, alignment: AlignmentType.CENTER, children: [new TextRun({ text: `${el.number}. ${el.nameTransliteration}` })] }));
      if (el.nameEnglish) children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: el.nameEnglish, italics: true, color: "6f665a" })] }));
      children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: surahMeta(el), size: 18, color: "9a8f7d" })] }));
      for (const p of paragraphs(el.intro)) children.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, children: [new TextRun({ text: p })] }));
      if (el.showBismillah) {
        if (config.includeArabic) children.push(new Paragraph({ bidirectional: true, alignment: AlignmentType.CENTER, children: [arabicRun(BISMILLAH_AR, 28)] }));
        children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: BISMILLAH_HT, italics: true, color: "6f665a" })] }));
      }
    } else if (el.kind === "passage") {
      children.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 160, after: 60 },
        children: [new TextRun({ text: el.title.toUpperCase(), bold: true, color: "9a7b2f" })],
      }));
    } else if (el.kind === "ayah") {
      if (el.omitted) continue;
      if (config.includeArabic) {
        children.push(new Paragraph({ bidirectional: true, children: [arabicRun(`${el.arabic} ﴿${el.ayahNumber}﴾`, 26)] }));
      }
      children.push(new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        children: [
          ...(config.includeArabic ? [] : [new TextRun({ text: `${el.ayahNumber}. `, bold: true, color: "9a7b2f" })]),
          new TextRun({ text: el.creole.trim() || UNTRANSLATED }),
        ],
      }));
    } else if (el.kind === "paragraph") {
      const shown = el.ayahs.filter((a) => !a.omitted);
      if (!shown.length) continue;
      if (config.includeArabic) {
        children.push(new Paragraph({ bidirectional: true, children: [arabicRun(arabicText(shown), 26)] }));
      }
      children.push(new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { after: 120 },
        children: shown.flatMap((a, i) => [
          new TextRun({ text: String(a.number), superScript: true, bold: true, color: "9a7b2f" }),
          new TextRun({ text: ` ${a.creole.trim() || UNTRANSLATED}${i < shown.length - 1 ? " " : ""}` }),
        ]),
      }));
    }
  }

  const doc = new Document({ sections: [{ children }] });
  return Packer.toBuffer(doc);
}
