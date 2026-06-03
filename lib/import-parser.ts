export type BulkImportParseMode = "explicit" | "sequential";

export interface BulkImportParseInput {
  rawText: string;
  defaultSurahNumber: number;
  mode: BulkImportParseMode;
  startAyahNumber?: number;
}

export interface ParsedBulkImportRow {
  surahNumber: number;
  ayahNumber: number;
  haitianCreoleText: string;
  translatorNotes?: string;
}

function splitDelimitedLine(line: string, delimiter: "," | "\t"): string[] {
  if (delimiter === "\t") return line.split("\t").map((value) => value.trim());

  const values: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    const next = line[i + 1];

    if (char === "\"" && next === "\"") {
      current += "\"";
      i += 1;
    } else if (char === "\"") {
      inQuotes = !inQuotes;
    } else if (char === delimiter && !inQuotes) {
      values.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  values.push(current.trim());
  return values;
}

function parseExplicitLine(line: string, defaultSurahNumber: number): ParsedBulkImportRow | null {
  const delimiter = line.includes("\t") ? "\t" : ",";
  const parts = splitDelimitedLine(line, delimiter);

  if (parts.length >= 3 && Number(parts[0]) && Number(parts[1])) {
    return {
      surahNumber: Number(parts[0]),
      ayahNumber: Number(parts[1]),
      haitianCreoleText: parts.slice(2, parts.length === 3 ? 3 : -1).join(delimiter).trim(),
      translatorNotes: parts.length > 3 ? parts.at(-1)?.trim() || undefined : undefined,
    };
  }

  const refMatch = line.match(/^\s*(?:(\d{1,3})\s*[:.]\s*)?(\d{1,3})\s*[-:.)]\s*(.+)$/);
  if (!refMatch) return null;

  return {
    surahNumber: Number(refMatch[1] ?? defaultSurahNumber),
    ayahNumber: Number(refMatch[2]),
    haitianCreoleText: refMatch[3].trim(),
    translatorNotes: undefined,
  };
}

export function parseBulkImportRows(input: BulkImportParseInput): ParsedBulkImportRow[] {
  const lines = input.rawText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (input.mode === "sequential") {
    const start = Math.max(1, input.startAyahNumber ?? 1);
    return lines.map((line, index) => ({
      surahNumber: input.defaultSurahNumber,
      ayahNumber: start + index,
      haitianCreoleText: line,
      translatorNotes: undefined,
    }));
  }

  const [first, ...rest] = lines;
  const header = first?.toLowerCase() ?? "";
  const hasHeader =
    header.includes("ayah") &&
    (header.includes("translation") || header.includes("tradiksyon") || header.includes("text"));
  const contentLines = hasHeader ? rest : lines;

  return contentLines
    .map((line) => parseExplicitLine(line, input.defaultSurahNumber))
    .filter((row): row is ParsedBulkImportRow => Boolean(row && row.haitianCreoleText.trim()));
}
