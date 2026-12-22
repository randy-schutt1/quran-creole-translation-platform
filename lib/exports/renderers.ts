import "server-only";
import { nodeRequire } from "@/lib/server/node-require";
import { ARABIC_FONT, pdfArabic, registerArabicFont } from "@/lib/book/arabic-font";
import type { ExportBundle } from "./data";

// ---------- CSV ----------
function csvEscape(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  if (s.includes(",") || s.includes("\n") || s.includes('"')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function renderCsv(bundle: ExportBundle): string {
  if (bundle.glossary) {
    const head = ["Arabic", "Transliteration", "Haitian Creole", "Category", "Status", "Notes"];
    const lines = [head.join(",")];
    for (const g of bundle.glossary) {
      lines.push([g.arabic, g.transliteration, g.creole, g.category, g.status, g.notes].map(csvEscape).join(","));
    }
    return lines.join("\n");
  }
  if (bundle.approvedContent) {
    const head = ["Surah #", "Surah", "Ayah #", "Arabic", "Haitian Creole", "Status"];
    const lines = [head.join(",")];
    for (const a of bundle.approvedContent) {
      lines.push([a.surahNumber, a.surahName, a.ayahNumber, a.arabic, a.creole, a.status].map(csvEscape).join(","));
    }
    return lines.join("\n");
  }
  if (bundle.surahSummary) {
    const head = ["Surah #", "Name", "Ayah Count", "Status", "Completion %"];
    const lines = [head.join(",")];
    for (const s of bundle.surahSummary) {
      lines.push([s.surahNumber, s.surahName, s.ayahCount, s.status, s.completionPercentage].map(csvEscape).join(","));
    }
    return lines.join("\n");
  }
  if (bundle.reviewReport) {
    const head = ["Surah #", "Ayah #", "Status", "Updated At"];
    const lines = [head.join(",")];
    for (const r of bundle.reviewReport) {
      lines.push([r.surahNumber, r.ayahNumber, r.status, r.updatedAt].map(csvEscape).join(","));
    }
    return lines.join("\n");
  }
  return "type,generatedAt\n" + csvEscape(bundle.type) + "," + csvEscape(bundle.generatedAt);
}

// ---------- JSON ----------
export function renderJson(bundle: ExportBundle): string {
  return JSON.stringify(bundle, null, 2);
}

// ---------- Markdown / HTML ----------
export function renderMarkdown(bundle: ExportBundle): string {
  const lines: string[] = [
    `# Qur'an Creole Translation — ${bundle.type.replace(/_/g, " ")}`,
    "",
    `_Generated ${bundle.generatedAt}_`,
    "",
  ];
  if (bundle.approvedContent) {
    let lastSurah = -1;
    for (const a of bundle.approvedContent) {
      if (a.surahNumber !== lastSurah) {
        lines.push(`## Surah ${a.surahNumber} — ${a.surahName}`, "");
        lastSurah = a.surahNumber;
      }
      lines.push(`### Ayah ${a.ayahNumber}`, "", `**Arabic:** ${a.arabic}`, "", `**Haitian Creole:** ${a.creole}`, "", `_Status:_ ${a.status}`, "", "---", "");
    }
  }
  if (bundle.glossary) {
    lines.push("## Glossary", "", "| Arabic | Transliteration | Haitian Creole | Category | Status |", "|---|---|---|---|---|");
    for (const g of bundle.glossary) {
      lines.push(`| ${g.arabic} | ${g.transliteration} | ${g.creole} | ${g.category} | ${g.status} |`);
    }
  }
  if (bundle.surahSummary) {
    lines.push("## Surah Summary", "", "| # | Name | Ayahs | Status | Completion |", "|---|---|---|---|---|");
    for (const s of bundle.surahSummary) {
      lines.push(`| ${s.surahNumber} | ${s.surahName} | ${s.ayahCount} | ${s.status} | ${s.completionPercentage}% |`);
    }
  }
  if (bundle.reviewReport) {
    lines.push("## Review Report", "", "| Surah | Ayah | Status | Updated |", "|---|---|---|---|");
    for (const r of bundle.reviewReport) {
      lines.push(`| ${r.surahNumber} | ${r.ayahNumber} | ${r.status} | ${r.updatedAt} |`);
    }
  }
  if (bundle.all) {
    lines.push("## All Project Data (summary)", "");
    lines.push(`- Surahs: ${bundle.all.surahs.length}`);
    lines.push(`- Glossary terms: ${bundle.all.glossary.length}`);
    lines.push(`- Approved ayahs: ${bundle.all.approvedContent.length}`);
  }
  return lines.join("\n");
}

// ---------- DOCX ----------
export async function renderDocx(bundle: ExportBundle): Promise<Buffer> {
  const { Document, Packer, Paragraph, HeadingLevel, TextRun } = await import("docx");

  // A bidirectional paragraph starts at the right edge by default. Giving one
  // AlignmentType.RIGHT would put it on the left, since Word flips it for RTL.
  const arabicRun = (text: string, size: number, bold?: boolean) =>
    new TextRun({ text, rightToLeft: true, size, bold, font: ARABIC_FONT });

  const children: InstanceType<typeof Paragraph>[] = [
    new Paragraph({
      text: `Qur'an Creole Translation — ${bundle.type.replace(/_/g, " ")}`,
      heading: HeadingLevel.TITLE,
    }),
    new Paragraph({ children: [new TextRun({ text: `Generated ${bundle.generatedAt}`, italics: true })] }),
    new Paragraph({ text: "" }),
  ];

  if (bundle.approvedContent) {
    let lastSurah = -1;
    for (const a of bundle.approvedContent) {
      if (a.surahNumber !== lastSurah) {
        children.push(new Paragraph({ text: `Surah ${a.surahNumber} — ${a.surahName}`, heading: HeadingLevel.HEADING_1 }));
        lastSurah = a.surahNumber;
      }
      children.push(new Paragraph({ text: `Ayah ${a.ayahNumber}`, heading: HeadingLevel.HEADING_2 }));
      children.push(new Paragraph({ bidirectional: true, children: [arabicRun(a.arabic, 32)] }));
      children.push(new Paragraph({ children: [new TextRun({ text: a.creole })] }));
      children.push(new Paragraph({ children: [new TextRun({ text: `Status: ${a.status}`, italics: true, color: "777777" })] }));
      children.push(new Paragraph({ text: "" }));
    }
  } else if (bundle.glossary) {
    for (const g of bundle.glossary) {
      children.push(new Paragraph({ bidirectional: true, children: [arabicRun(g.arabic, 28, true)] }));
      children.push(new Paragraph({ children: [
        new TextRun({ text: `${g.transliteration || ""} → `, italics: true }),
        new TextRun({ text: g.creole, bold: true }),
      ] }));
      if (g.notes) children.push(new Paragraph({ children: [new TextRun({ text: g.notes, color: "555555" })] }));
      children.push(new Paragraph({ children: [new TextRun({ text: `${g.category} · ${g.status}`, size: 18, color: "777777" })] }));
      children.push(new Paragraph({ text: "" }));
    }
  } else if (bundle.surahSummary) {
    for (const s of bundle.surahSummary) {
      children.push(new Paragraph({ children: [
        new TextRun({ text: `Surah ${s.surahNumber} — ${s.surahName}`, bold: true }),
        new TextRun({ text: ` · ${s.ayahCount} ayahs · ${s.status} · ${s.completionPercentage}%` }),
      ] }));
    }
  } else if (bundle.reviewReport) {
    for (const r of bundle.reviewReport) {
      children.push(new Paragraph({ children: [
        new TextRun({ text: `${r.surahNumber}:${r.ayahNumber}`, bold: true }),
        new TextRun({ text: ` — ${r.status} (updated ${r.updatedAt})` }),
      ] }));
    }
  } else if (bundle.all) {
    children.push(new Paragraph({ text: "All Project Data", heading: HeadingLevel.HEADING_1 }));
    children.push(new Paragraph({ text: `Surahs: ${bundle.all.surahs.length}` }));
    children.push(new Paragraph({ text: `Glossary terms: ${bundle.all.glossary.length}` }));
    children.push(new Paragraph({ text: `Approved ayahs: ${bundle.all.approvedContent.length}` }));
  }

  const doc = new Document({ sections: [{ children }] });
  return Packer.toBuffer(doc);
}

// ---------- PDF ----------
export async function renderPdf(bundle: ExportBundle): Promise<Buffer> {
  // Load via the real Node module system so react-pdf's reconciler and the
  // React used to create elements are the same React 18 copy — see
  // lib/server/node-require.ts for why Next's vendored React 19 breaks this.
  const React = nodeRequire<typeof import("react")>("react");
  const { Document, Page, Text, View, StyleSheet, Font, pdf } = await import("@react-pdf/renderer");

  const arabicFont = registerArabicFont(Font);

  const styles = StyleSheet.create({
    page: { padding: 40, fontSize: 11, fontFamily: "Helvetica", lineHeight: 1.4 },
    title: { fontSize: 18, marginBottom: 4, fontWeight: 700 },
    subtitle: { fontSize: 10, color: "#666", marginBottom: 16 },
    h1: { fontSize: 14, marginTop: 14, marginBottom: 6, fontWeight: 700, color: "#00209F" },
    h2: { fontSize: 12, marginTop: 8, marginBottom: 2, fontWeight: 700 },
    arabic: { fontSize: 15, fontFamily: arabicFont.family, direction: "rtl", textAlign: "right", lineHeight: 2, marginBottom: 4 },
    body: { fontSize: 11, marginBottom: 4 },
    note: { fontSize: 9, color: "#777", marginBottom: 8 },
    row: { flexDirection: "row", borderBottom: "1px solid #eee", paddingVertical: 3 },
    cell: { flex: 1, fontSize: 9, paddingRight: 6 },
    cellAr: { flex: 1, fontSize: 12, fontFamily: arabicFont.family, direction: "rtl", textAlign: "right", lineHeight: 2, paddingRight: 6 },
    cellW: { width: 60, fontSize: 9 },
  });

  const c = React.createElement;

  // Each surah is its own Page: react-pdf's time grows much faster than the length
  // of a Page (lib/book/render.ts does the same).
  let sections: React.ReactElement[] = [
    c(Text, { style: styles.title, key: "title" }, `Qur'an Creole Translation — ${bundle.type.replace(/_/g, " ")}`),
    c(Text, { style: styles.subtitle, key: "subtitle" }, `Generated ${bundle.generatedAt}`),
  ];
  const pages = [sections];

  if (bundle.approvedContent) {
    let lastSurah = -1;
    for (const a of bundle.approvedContent) {
      if (a.surahNumber !== lastSurah) {
        if (lastSurah !== -1) pages.push((sections = []));
        sections.push(c(Text, { style: styles.h1, key: `s-${a.surahNumber}` }, `Surah ${a.surahNumber} — ${a.surahName}`));
        lastSurah = a.surahNumber;
      }
      const k = `${a.surahNumber}-${a.ayahNumber}`;
      sections.push(c(Text, { style: styles.h2, key: `h-${k}` }, `Ayah ${a.ayahNumber}`));
      sections.push(c(Text, { style: styles.arabic, key: `a-${k}` }, pdfArabic(a.arabic)));
      sections.push(c(Text, { style: styles.body, key: `c-${k}` }, a.creole));
      sections.push(c(Text, { style: styles.note, key: `n-${k}` }, `Status: ${a.status}`));
    }
  } else if (bundle.glossary) {
    sections.push(
      c(View, { style: styles.row, key: "head" },
        c(Text, { style: styles.cell }, "Arabic"),
        c(Text, { style: styles.cell }, "Translit."),
        c(Text, { style: styles.cell }, "Haitian Creole"),
        c(Text, { style: styles.cell }, "Category"),
        c(Text, { style: styles.cellW }, "Status"),
      ),
    );
    bundle.glossary.forEach((g, i) => {
      sections.push(
        c(View, { style: styles.row, key: `g-${i}` },
          c(Text, { style: styles.cellAr }, pdfArabic(g.arabic)),
          c(Text, { style: styles.cell }, g.transliteration),
          c(Text, { style: styles.cell }, g.creole),
          c(Text, { style: styles.cell }, g.category),
          c(Text, { style: styles.cellW }, g.status),
        ),
      );
    });
  } else if (bundle.surahSummary) {
    bundle.surahSummary.forEach((s, i) =>
      sections.push(c(Text, { style: styles.body, key: `s-${i}` },
        `Surah ${s.surahNumber} — ${s.surahName}  ·  ${s.ayahCount} ayahs  ·  ${s.status}  ·  ${s.completionPercentage}%`,
      )),
    );
  } else if (bundle.reviewReport) {
    bundle.reviewReport.forEach((r, i) =>
      sections.push(c(Text, { style: styles.body, key: `r-${i}` },
        `${r.surahNumber}:${r.ayahNumber} — ${r.status} (updated ${r.updatedAt})`,
      )),
    );
  } else if (bundle.all) {
    sections.push(c(Text, { style: styles.h1, key: "all" }, "All Project Data"));
    sections.push(c(Text, { style: styles.body, key: "all-s" }, `Surahs: ${bundle.all.surahs.length}`));
    sections.push(c(Text, { style: styles.body, key: "all-g" }, `Glossary terms: ${bundle.all.glossary.length}`));
    sections.push(c(Text, { style: styles.body, key: "all-a" }, `Approved ayahs: ${bundle.all.approvedContent.length}`));
  }

  const docEl = c(Document, null,
    ...pages.map((children, i) => c(Page, { key: i, size: "LETTER", style: styles.page }, ...children)),
  );

  try {
    const blob = await pdf(docEl as never).toBlob();
    const ab = await blob.arrayBuffer();
    return Buffer.from(ab);
  } finally {
    arabicFont.release();
  }
}
