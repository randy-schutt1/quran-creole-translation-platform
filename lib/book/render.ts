// lib/book/render.ts
//
// Server-side renderers that turn a CompiledBook into a downloadable PDF or
// DOCX. Both walk the same ordered element list produced by compileBook(), so
// the exported file mirrors the on-screen preview.

import "server-only";
import { existsSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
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

const AMIRI_URL = "https://raw.githubusercontent.com/google/fonts/main/ofl/amiri/Amiri-Regular.ttf";

function paragraphs(text: string): string[] {
  return text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
}

const UNTRANSLATED = "[tradiksyon poko fèt]";

/**
 * The PDF's built-in Times font only covers Latin-1, so transliterations like
 * "Sayaqūl" or "Alif Lām Mīm" print with broken glyphs. Fold anything beyond
 * Latin-1 to its base letter (ū → u) and drop marks like ʿ. Creole è/ò are
 * Latin-1 and untouched.
 */
function latin1(text: string): string {
  return Array.from(text, (ch) =>
    ch.charCodeAt(0) <= 0xff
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
function arabicRun(ayahs: { number: number; arabic: string }[]): string {
  return ayahs.map((a) => `${a.arabic} ﴿${a.number}﴾`).join(" ");
}

// Fetch the Arabic font once per process and cache it on disk. Registering a
// remote URL makes react-pdf fetch it *during layout* (slow, can hang); a local
// file path renders fast. Returns null if the font can't be obtained, so the
// caller falls back to Latin-only output instead of tofu boxes.
let amiriPathPromise: Promise<string | null> | null = null;
function ensureAmiriFont(): Promise<string | null> {
  if (!amiriPathPromise) {
    amiriPathPromise = (async () => {
      const dest = join(tmpdir(), "amiri-regular.ttf");
      try {
        if (existsSync(dest) && statSync(dest).size > 50_000) return dest;
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 12_000);
        const res = await fetch(AMIRI_URL, { signal: ctrl.signal }).finally(() => clearTimeout(timer));
        if (!res.ok) return null;
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length < 50_000) return null;
        writeFileSync(dest, buf);
        return dest;
      } catch {
        return null;
      }
    })();
  }
  return amiriPathPromise;
}

// ---------------------------------------------------------------------------
// PDF
// ---------------------------------------------------------------------------

export async function renderBookPdf(book: CompiledBook, config: BookConfig): Promise<Buffer> {
  const React = nodeRequire<typeof import("react")>("react");
  const { Document, Page, Text, View, StyleSheet, Font, pdf } =
    nodeRequire<typeof import("@react-pdf/renderer")>("@react-pdf/renderer");

  // Register an Arabic-capable font from a locally-cached file; if unavailable
  // we skip Arabic so the PDF never shows tofu boxes.
  let arabicReady = false;
  if (config.includeArabic) {
    const fontPath = await ensureAmiriFont();
    if (fontPath) {
      try {
        Font.register({ family: "Amiri", src: fontPath });
        arabicReady = true;
      } catch {
        arabicReady = false;
      }
    }
  }

  const styles = StyleSheet.create({
    page: { paddingVertical: 56, paddingHorizontal: 64, fontSize: 11, fontFamily: "Times-Roman", lineHeight: 1.5, color: "#1c1a17" },
    coverWrap: { flexGrow: 1, alignItems: "center", justifyContent: "center", textAlign: "center" },
    edition: { fontSize: 10, letterSpacing: 3, color: "#9a7b2f", textTransform: "uppercase", marginBottom: 24 },
    title: { fontSize: 34, fontFamily: "Times-Bold", marginBottom: 10 },
    subtitle: { fontSize: 15, fontStyle: "italic", color: "#5b5346" },
    rule: { width: 70, height: 1, backgroundColor: "#c9a24b", marginVertical: 22 },
    coverMeta: { fontSize: 11, color: "#6f665a", marginTop: 4 },
    copyright: { fontSize: 9.5, color: "#5b5346", marginBottom: 3 },
    h2: { fontSize: 20, fontFamily: "Times-Bold", textAlign: "center", marginBottom: 16 },
    para: { fontSize: 11, marginBottom: 6, textAlign: "justify" },
    tocSection: { fontSize: 12, fontFamily: "Times-Bold", marginTop: 8, marginBottom: 2 },
    tocSurah: { fontSize: 11, marginLeft: 14, marginBottom: 1 },
    sectionLabel: { fontSize: 11, letterSpacing: 3, color: "#9a7b2f", textTransform: "uppercase", marginBottom: 8 },
    sectionTitle: { fontSize: 26, fontFamily: "Times-Bold", marginBottom: 16, textAlign: "center" },
    passage: { fontSize: 11.5, fontFamily: "Times-Bold", textAlign: "center", marginTop: 12, marginBottom: 5, color: "#9a7b2f", textTransform: "uppercase", letterSpacing: 0.5 },
    surahName: { fontSize: 22, fontFamily: "Times-Bold", textAlign: "center" },
    surahSub: { fontSize: 12, fontStyle: "italic", color: "#6f665a", textAlign: "center", marginBottom: 2 },
    surahMeta: { fontSize: 9.5, color: "#9a8f7d", textAlign: "center", textTransform: "uppercase", marginBottom: 14 },
    bismillahAr: { fontSize: 16, fontFamily: arabicReady ? "Amiri" : "Times-Roman", textAlign: "center", marginBottom: 2 },
    bismillahHt: { fontSize: 11, fontStyle: "italic", color: "#6f665a", textAlign: "center", marginBottom: 12 },
    ayahAr: { fontSize: 15, fontFamily: arabicReady ? "Amiri" : "Times-Roman", textAlign: "right", marginBottom: 2 },
    ayahHt: { fontSize: 11, marginBottom: 8, textAlign: "justify" },
    ayahNum: { fontFamily: "Times-Bold", color: "#9a7b2f" },
    paraAr: { fontSize: 15, fontFamily: arabicReady ? "Amiri" : "Times-Roman", textAlign: "right", lineHeight: 1.9, marginBottom: 4 },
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

  // Flowing content pages — react-pdf paginates automatically inside one Page.
  const flow: React.ReactElement[] = [];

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
      flow.push(c(View, { key: k(), style: { marginBottom: 18 } },
        c(Text, { style: styles.h2 }, el.block.title),
        ...paragraphs(el.block.body).map((p) => c(Text, { key: k(), style: styles.para }, p)),
      ));
    } else if (el.kind === "toc") {
      flow.push(c(View, { key: k(), style: { marginBottom: 18 } },
        c(Text, { style: styles.h2 }, config.tocTitle || "Tab Matyè"),
        ...el.entries.map((e) =>
          c(Text, { key: k(), style: e.level === 0 ? styles.tocSection : styles.tocSurah },
            e.detail ? `${e.label} — ${e.detail}` : e.label),
        ),
      ));
    } else if (el.kind === "section") {
      flow.push(c(View, { key: k(), style: { marginTop: 24, marginBottom: 16, textAlign: "center" } },
        c(Text, { style: styles.sectionLabel }, latin1(el.label)),
        el.title ? c(Text, { style: styles.sectionTitle }, latin1(el.title)) : null,
        ...paragraphs(el.intro).map((p) => c(Text, { key: k(), style: styles.para }, p)),
      ));
    } else if (el.kind === "surah-header") {
      flow.push(c(View, { key: k(), style: { marginTop: 18, marginBottom: 4 } },
        c(Text, { style: styles.surahName }, latin1(`${el.number}. ${el.nameTransliteration}`)),
        c(Text, { style: styles.surahSub }, latin1(el.nameEnglish)),
        c(Text, { style: styles.surahMeta }, surahMeta(el)),
        ...(el.intro ? paragraphs(el.intro).map((p) => c(Text, { key: k(), style: styles.para }, p)) : []),
        el.showBismillah
          ? c(View, { style: { marginTop: 8 } },
              arabicReady ? c(Text, { style: styles.bismillahAr }, BISMILLAH_AR) : null,
              c(Text, { style: styles.bismillahHt }, BISMILLAH_HT),
            )
          : null,
      ));
    } else if (el.kind === "passage") {
      flow.push(c(Text, { key: k(), style: styles.passage }, el.title));
    } else if (el.kind === "ayah") {
      if (el.omitted) continue;
      const showArabic = config.includeArabic && arabicReady;
      const numPrefix = showArabic ? "" : `${el.ayahNumber}. `;
      flow.push(c(View, { key: k(), wrap: false },
        showArabic ? c(Text, { style: styles.ayahAr }, `${el.arabic} ﴿${el.ayahNumber}﴾`) : null,
        c(Text, { style: styles.ayahHt }, numPrefix + (el.creole.trim() || UNTRANSLATED)),
      ));
    } else if (el.kind === "paragraph") {
      // Section by section: the section's Arabic as one block, then its Creole
      // as one paragraph with small verse numbers inline.
      const shown = el.ayahs.filter((a) => !a.omitted);
      if (!shown.length) continue;
      const showArabic = config.includeArabic && arabicReady;
      flow.push(c(View, { key: k(), style: { marginBottom: 4 } },
        showArabic ? c(Text, { style: styles.paraAr }, arabicRun(shown)) : null,
        c(Text, { style: styles.ayahHt },
          ...shown.flatMap((a, i) => [
            c(Text, { key: k(), style: styles.verseNum }, `${a.number} `),
            (a.creole.trim() || UNTRANSLATED) + (i < shown.length - 1 ? " " : ""),
          ]),
        ),
      ));
    }
  }

  pages.push(c(Page, { size: "A5", style: styles.page, key: k() }, ...flow));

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
        if (config.includeArabic) children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: BISMILLAH_AR, rightToLeft: true, size: 28 })] }));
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
        children.push(new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: `${el.arabic} ﴿${el.ayahNumber}﴾`, rightToLeft: true, size: 26 })] }));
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
        children.push(new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: arabicRun(shown), rightToLeft: true, size: 26 })] }));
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
