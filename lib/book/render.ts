// lib/book/render.ts
//
// Server-side renderers that turn a CompiledBook into a downloadable PDF or
// DOCX. Both walk the same ordered element list produced by compileBook(), so
// the exported file mirrors the on-screen preview.

import "server-only";
import { nodeRequire } from "@/lib/server/node-require";
import { ARABIC_FONT, pdfArabic, registerArabicFont } from "@/lib/book/arabic-font";
import type { PageLayoutProps } from "@react-pdf/renderer";
import type { BookConfig, CompiledBook } from "@/lib/book/types";
import {
  clearQuranCredit,
  partialEditionNote,
  surahMeta,
  unapprovedNote,
  verseRuns,
} from "@/lib/book/wording";

const BISMILLAH_AR = "بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";

function paragraphs(text: string): string[] {
  return text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
}

// Points that must fit under a section heading, or it moves to the next page:
// about two lines of Arabic.
const HEADING_PRESENCE = 72;

// Lines of the contents list that fit on one page.
const TOC_ROWS = 26;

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

  const arabicFont = registerArabicFont(Font);

  // A line height set on the page reaches children as a fixed height, not as a
  // multiple of their own size, so anything much larger than the body sets its own.
  const styles = StyleSheet.create({
    page: { paddingTop: 56, paddingBottom: 28, paddingHorizontal: 64, fontSize: 11, fontFamily: "Times-Roman", lineHeight: 1.5, color: "#1c1a17" },
    coverWrap: { flexGrow: 1, alignItems: "center", justifyContent: "center", textAlign: "center" },
    edition: { fontSize: 10, letterSpacing: 3, color: "#9a7b2f", textTransform: "uppercase", marginBottom: 24 },
    title: { fontSize: 34, lineHeight: 1.2, fontFamily: "Times-Bold", marginBottom: 10 },
    subtitle: { fontSize: 15, fontStyle: "italic", color: "#5b5346" },
    rule: { width: 70, height: 1, backgroundColor: "#c9a24b", marginVertical: 22 },
    coverMeta: { fontSize: 11, color: "#6f665a", marginTop: 4 },
    copyright: { fontSize: 9.5, color: "#5b5346", marginBottom: 3 },
    h2: { fontSize: 20, lineHeight: 1.2, fontFamily: "Times-Bold", textAlign: "center", marginBottom: 16 },
    para: { fontSize: 11, marginBottom: 6, textAlign: "justify" },
    tocSection: { height: 17, fontSize: 12, lineHeight: 1.2, fontFamily: "Times-Bold" },
    tocSurah: { height: 17, fontSize: 11, lineHeight: 1.2, marginLeft: 14 },
    sectionLabel: { fontSize: 11, letterSpacing: 3, color: "#9a7b2f", textTransform: "uppercase", marginBottom: 8 },
    sectionTitle: { fontSize: 26, lineHeight: 1.2, fontFamily: "Times-Bold", marginBottom: 16, textAlign: "center" },
    passage: { fontSize: 11.5, fontFamily: "Times-Bold", textAlign: "center", marginTop: 12, marginBottom: 5, color: "#9a7b2f", textTransform: "uppercase", letterSpacing: 0.5 },
    surahName: { fontSize: 22, lineHeight: 1.2, fontFamily: "Times-Bold", textAlign: "center" },
    surahMeta: { fontSize: 9.5, color: "#9a8f7d", textAlign: "center", textTransform: "uppercase", marginBottom: 14 },
    bismillahAr: { fontSize: 16, fontFamily: arabicFont.family, direction: "rtl", textAlign: "center", lineHeight: 2, marginBottom: 2 },
    bismillahHt: { fontSize: 11, fontStyle: "italic", color: "#6f665a", textAlign: "center", marginBottom: 12 },
    ayahAr: { fontSize: 15, fontFamily: arabicFont.family, direction: "rtl", textAlign: "right", lineHeight: 2, marginBottom: 2 },
    ayahHt: { fontSize: 11, marginBottom: 8, textAlign: "justify" },
    ayahNum: { fontFamily: "Times-Bold", color: "#9a7b2f" },
    paraAr: { fontSize: 15, fontFamily: arabicFont.family, direction: "rtl", textAlign: "right", lineHeight: 2, marginBottom: 4 },
    honorific: { fontFamily: arabicFont.family, fontSize: 11, lineHeight: 1.8 },
    pageNumber: { height: 14, marginTop: 14, fontSize: 9, lineHeight: 1.2, textAlign: "center", color: "#9a8f7d" },
    tocRow: { flexDirection: "row", justifyContent: "space-between", height: 17 },
    tocPage: { width: 34, height: 17, fontSize: 11, lineHeight: 1.2, textAlign: "right", color: "#6f665a" },
    note: { fontStyle: "italic", color: "#9a8f7d" },
    verseNum: { fontSize: 7, fontFamily: "Times-Bold", color: "#9a7b2f", verticalAlign: "super" },
  });

  const c = React.createElement;
  // react-pdf's default page breaker mismeasures blocks that continue from the page
  // before: it left headings alone at the foot of a page and large gaps. Its newer
  // engine doesn't, and is faster. One Page asking for it switches the document.
  const pageProps = { size: "A5" as const, style: styles.page, experimentalPagination: true };
  const pages: React.ReactElement[] = [];
  let key = 0;
  const k = () => `e${key++}`;

  // Times has no ﷺ, which left an empty "()" after the Prophet's name; draw it
  // with the Arabic font instead.
  const prose = (text: string): React.ReactNode[] =>
    text.split(/(\uFDFA)/).filter(Boolean).map((part) =>
      part === "\uFDFA" ? c(Text, { key: k(), style: styles.honorific }, part) : latin1(part),
    );

  // The contents list comes first but needs the page each surah starts on. The page
  // breaker runs twice (the second time knowing the page total), so the first run
  // records those pages and the contents list draws them in the second.
  const surahPage = new Map<number, number>();
  const numbered = (opensSurah: number | null) =>
    function PageWithNumber({ children, pageNumber, subPageNumber }: PageLayoutProps) {
      if (opensSurah !== null && subPageNumber === 1 && pageNumber) surahPage.set(opensSurah, pageNumber);
      return [
        c(View, { key: "content", style: { flexGrow: 1 } }, ...[children].flat()),
        c(Text, { key: "number", style: styles.pageNumber }, String(pageNumber ?? "")),
      ];
    };

  // A single surah or juz prints on its own: no cover or copyright block.
  const wholeBook = book.scope.kind === "full";

  const partialNote = partialEditionNote(book.stats.surahsIncluded);

  // Cover + copyright as dedicated pages.
  if (wholeBook) pages.push(
    c(Page, { ...pageProps, key: k() },
      c(View, { style: styles.coverWrap },
        config.edition ? c(Text, { style: styles.edition }, config.edition) : null,
        c(Text, { style: styles.title }, config.title || "Untitled"),
        config.subtitle ? c(Text, { style: styles.subtitle }, config.subtitle) : null,
        c(View, { style: styles.rule }),
        config.translator ? c(Text, { style: styles.coverMeta }, `Tradiksyon pa ${config.translator}`) : null,
        config.publisher ? c(Text, { style: styles.coverMeta }, config.publisher) : null,
        config.year ? c(Text, { style: styles.coverMeta }, config.year) : null,
        partialNote ? c(Text, { style: { ...styles.coverMeta, marginTop: 18 } }, partialNote) : null,
      ),
    ),
  );

  // Flowing content — react-pdf paginates automatically inside one Page, but its
  // time grows much faster than the length of that Page. So every surah gets its
  // own, which also starts it on a fresh page as in the DOCX.
  let flow: React.ReactElement[] = [];
  let opensSurah: number | null = null;
  const flushPage = () => {
    if (flow.length) pages.push(c(Page, { ...pageProps, key: k(), layout: numbered(opensSurah) }, ...flow));
    flow = [];
    opensSurah = null;
  };
  // A single surah or juz: a juz's opener shares its page with the first surah.
  let afterOpener = false;

  // Copyright block
  if (wholeBook) flow.push(c(View, { key: k(), style: { marginBottom: 20 } },
    config.copyright ? c(Text, { style: styles.copyright }, config.copyright) : null,
    config.isbn ? c(Text, { style: styles.copyright }, `ISBN ${config.isbn}`) : null,
    config.year ? c(Text, { style: styles.copyright }, `© ${config.year} ${config.publisher || ""}`.trim()) : null,
    c(Text, { style: { ...styles.copyright, marginTop: 6, color: "#9a8f7d" } }, clearQuranCredit(config.includeSurahIntros)),
  ));

  // A section heading waiting for its text, so the two can be kept together.
  let heading: React.ReactElement | null = null;

  for (const el of book.elements) {
    if (el.kind === "title-page" || el.kind === "copyright") continue;
    if (el.kind === "front-matter" || el.kind === "back-matter") {
      flushPage();
      flow.push(c(View, { key: k(), style: { marginBottom: 18 } },
        c(Text, { style: styles.h2 }, latin1(el.block.title)),
        ...paragraphs(el.block.body).map((p) => c(Text, { key: k(), style: styles.para }, ...prose(p))),
      ));
    } else if (el.kind === "toc") {
      flushPage();
      // Built inside the page template, which is redrawn once the surahs' pages are
      // known. A template can't run over onto another page, so the list is cut here.
      for (let i = 0; i < el.entries.length; i += TOC_ROWS) {
        const rows = el.entries.slice(i, i + TOC_ROWS);
        pages.push(c(Page, {
          ...pageProps,
          key: k(),
          layout: ({ children, pageNumber }: PageLayoutProps) => [
            i === 0 ? c(Text, { key: "title", style: styles.h2 }, config.tocTitle || "Tab Matyè") : null,
            ...rows.map((e, n) =>
              c(View, { key: `row${n}`, style: styles.tocRow },
                c(Text, { style: e.level === 0 ? styles.tocSection : styles.tocSurah }, latin1(e.label)),
                c(Text, { style: styles.tocPage }, e.surah ? String(surahPage.get(e.surah) ?? "") : ""),
              ),
            ),
            c(View, { key: "content", style: { flexGrow: 1 } }, ...[children].flat()),
            c(Text, { key: "number", style: styles.pageNumber }, String(pageNumber ?? "")),
          ],
        }, c(View, { style: { height: 1 } })));
      }
    } else if (el.kind === "section") {
      flushPage();
      afterOpener = !wholeBook;
      flow.push(c(View, { key: k(), style: { marginTop: 24, marginBottom: 16, textAlign: "center" } },
        c(Text, { style: styles.sectionLabel }, latin1(el.label)),
        el.title ? c(Text, { style: styles.sectionTitle }, latin1(el.title)) : null,
        ...paragraphs(el.intro).map((p) => c(Text, { key: k(), style: styles.para }, ...prose(p))),
      ));
    } else if (el.kind === "surah-header") {
      if (!afterOpener) flushPage();
      afterOpener = false;
      opensSurah ??= el.number;
      flow.push(c(View, { key: k(), style: { marginTop: 18, marginBottom: 4 } },
        c(Text, { style: styles.surahName }, latin1(`${el.number}. ${el.nameTransliteration}`)),
        c(Text, { style: styles.surahMeta }, surahMeta(el)),
        ...paragraphs(el.intro).map((p) => c(Text, { key: k(), style: styles.para }, ...prose(p))),
        el.showBismillah
          ? c(View, { style: { marginTop: 8 } },
              config.includeArabic ? c(Text, { style: styles.bismillahAr }, pdfArabic(BISMILLAH_AR)) : null,
              c(Text, { style: styles.bismillahHt }, latin1(book.bismillah)),
            )
          : null,
      ));
    } else if (el.kind === "passage") {
      heading = c(Text, { key: k(), style: styles.passage, minPresenceAhead: HEADING_PRESENCE }, latin1(el.title));
    } else if (el.kind === "ayah") {
      const numPrefix = config.includeArabic ? "" : `${el.ayahNumber}. `;
      // A verse stays whole with its heading, unless it can't fit on one page
      // (2:282): react-pdf cuts off a block that may not wrap.
      const wrap = el.arabic.length / 70 * 30 + el.creole.length / 60 * 16.5 > 380;
      if (heading && wrap) flow.push(heading);
      flow.push(c(View, { key: k(), wrap },
        wrap ? null : heading,
        config.includeArabic ? c(Text, { style: styles.ayahAr }, pdfArabic(`${el.arabic} ﴿${el.ayahNumber}﴾`)) : null,
        el.omitted
          ? c(Text, { style: [styles.ayahHt, styles.note] }, unapprovedNote(el.ayahNumber))
          : c(Text, { style: styles.ayahHt }, numPrefix, ...prose(el.creole.trim() || UNTRANSLATED)),
      ));
      heading = null;
    } else if (el.kind === "paragraph") {
      // Section by section: the section's Arabic as one block, then its Creole
      // as one paragraph with small verse numbers inline.
      const runs = verseRuns(el.ayahs);
      if (heading) flow.push(heading);
      heading = null;
      flow.push(c(View, { key: k(), style: { marginBottom: 4 } },
        config.includeArabic ? c(Text, { style: styles.paraAr }, pdfArabic(arabicText(el.ayahs))) : null,
        c(Text, { style: styles.ayahHt },
          ...runs.flatMap((r, i) => [
            ...(r.omitted
              ? [c(Text, { key: k(), style: styles.note }, unapprovedNote(r.start, r.end))]
              : [
                  c(Text, { key: k(), style: styles.verseNum }, `${r.start} `),
                  ...prose(r.creole.trim() || UNTRANSLATED),
                ]),
            i < runs.length - 1 ? " " : "",
          ]),
        ),
      ));
    }
  }

  flushPage();

  const docEl = c(Document, null, ...pages);
  try {
    const blob = await pdf(docEl as never).toBlob();
    const ab = await blob.arrayBuffer();
    return Buffer.from(ab);
  } finally {
    arabicFont.release();
  }
}

// ---------------------------------------------------------------------------
// DOCX
// ---------------------------------------------------------------------------

export async function renderBookDocx(book: CompiledBook, config: BookConfig): Promise<Buffer> {
  const { Document, Packer, Paragraph, HeadingLevel, TextRun, AlignmentType, PageBreak, Footer, PageNumber } = await import("docx");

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
    const partialNote = partialEditionNote(book.stats.surahsIncluded);
    if (partialNote) children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 240 }, children: [new TextRun({ text: partialNote })] }));
    children.push(new Paragraph({ children: [new PageBreak()] }));

    // Copyright
    if (config.copyright) children.push(new Paragraph({ children: [new TextRun({ text: config.copyright, size: 18, color: "5b5346" })] }));
    if (config.isbn) children.push(new Paragraph({ children: [new TextRun({ text: `ISBN ${config.isbn}`, size: 18, color: "5b5346" })] }));
    children.push(new Paragraph({ children: [new TextRun({ text: clearQuranCredit(config.includeSurahIntros), size: 16, color: "9a8f7d" })] }));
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
          children: [new TextRun({ text: e.label, bold: e.level === 0 })],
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
      children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: surahMeta(el), size: 18, color: "9a8f7d" })] }));
      for (const p of paragraphs(el.intro)) children.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, children: [new TextRun({ text: p })] }));
      if (el.showBismillah) {
        if (config.includeArabic) children.push(new Paragraph({ bidirectional: true, alignment: AlignmentType.CENTER, children: [arabicRun(BISMILLAH_AR, 28)] }));
        children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: book.bismillah, italics: true, color: "6f665a" })] }));
      }
    } else if (el.kind === "passage") {
      children.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        keepNext: true,
        spacing: { before: 160, after: 60 },
        children: [new TextRun({ text: el.title.toUpperCase(), bold: true, color: "9a7b2f" })],
      }));
    } else if (el.kind === "ayah") {
      if (config.includeArabic) {
        children.push(new Paragraph({ bidirectional: true, children: [arabicRun(`${el.arabic} ﴿${el.ayahNumber}﴾`, 26)] }));
      }
      children.push(new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        children: [
          ...(config.includeArabic || el.omitted ? [] : [new TextRun({ text: `${el.ayahNumber}. `, bold: true, color: "9a7b2f" })]),
          el.omitted
            ? new TextRun({ text: unapprovedNote(el.ayahNumber), italics: true, color: "9a8f7d" })
            : new TextRun({ text: el.creole.trim() || UNTRANSLATED }),
        ],
      }));
    } else if (el.kind === "paragraph") {
      const runs = verseRuns(el.ayahs);
      if (config.includeArabic) {
        children.push(new Paragraph({ bidirectional: true, children: [arabicRun(arabicText(el.ayahs), 26)] }));
      }
      children.push(new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { after: 120 },
        children: runs.flatMap((r, i) => {
          const gap = i < runs.length - 1 ? " " : "";
          if (r.omitted) return [new TextRun({ text: unapprovedNote(r.start, r.end) + gap, italics: true, color: "9a8f7d" })];
          return [
            new TextRun({ text: String(r.start), superScript: true, bold: true, color: "9a7b2f" }),
            new TextRun({ text: ` ${r.creole.trim() || UNTRANSLATED}${gap}` }),
          ];
        }),
      }));
    }
  }

  const footer = (kids: InstanceType<typeof TextRun>[]) =>
    new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: kids })] });
  const doc = new Document({
    sections: [{
      // The title page carries no number.
      properties: { titlePage: wholeBook },
      footers: {
        default: footer([new TextRun({ children: [PageNumber.CURRENT], size: 18, color: "9a8f7d" })]),
        ...(wholeBook ? { first: footer([]) } : {}),
      },
      children,
    }],
  });
  return Packer.toBuffer(doc);
}
