// lib/book/types.ts
//
// Universal (client + server) types, defaults, and the pure book-compilation
// logic. NO server-only imports here — the client editor/preview and the server
// export renderers both import from this file, so it must stay isomorphic.

import { JUZ_NAMES } from "@/lib/book/juz";
import { CLEAR_QURAN_SECTIONS } from "@/lib/book/clear-quran-sections";
import { CLEAR_QURAN_INTROS } from "@/lib/book/clear-quran-intros";
import {
  FULL_SCOPE,
  groupAyahsBySection,
  partialRange,
  surahsInScope,
  usesParagraphs,
  type AyahLayout,
  type BookScope,
} from "@/lib/book/scope";
import { bismillahCreole, filledBlocks } from "@/lib/book/wording";

export const BOOK_CONFIG_KEY = "book_config";

/** Which translation state to compile into the book. */
export type ContentSource = "approved" | "current";

/** How the book is divided into sections. */
export type SectionScheme = "parts" | "juz";

export type FrontMatterKind =
  | "foreword"
  | "preface"
  | "introduction"
  | "translators_note"
  | "acknowledgements"
  | "dedication"
  | "custom";

/** A free-form editorial page (foreword, preface, etc.). */
export interface FrontMatterBlock {
  id: string;
  kind: FrontMatterKind;
  title: string;
  /** Plain text; blank lines separate paragraphs. */
  body: string;
}

/** An editorial "Part" grouping a contiguous range of surahs. */
export interface BookPart {
  id: string;
  label: string; // "Part 1" / "Premye Pati"
  title: string; // "The Opening & The Cow"
  intro: string; // shown on the part-divider page
  startSurah: number;
  endSurah: number;
}

/**
 * A Clear-Quran-style passage heading *inside* a surah: a thematic title that
 * prints right before its starting ayah. `start`/`end` are ayah numbers within
 * the surah; `titleEn` keeps the English source for reference in the editor.
 */
export interface PassageSection {
  id: string;
  start: number;
  end: number;
  title: string;
  titleEn?: string;
}

export interface BookConfig {
  title: string;
  subtitle: string;
  translator: string;
  publisher: string;
  edition: string;
  year: string;
  isbn: string;
  copyright: string;

  contentSource: ContentSource;
  sectionScheme: SectionScheme;
  includeArabic: boolean;
  includeBismillah: boolean;
  includeSurahIntros: boolean;
  /**
   * "lines" prints one verse per line; "paragraphs" merges each passage
   * section's verses into one paragraph. Al-Fatihah is always line by line.
   */
  ayahLayout: AyahLayout;

  tocEnabled: boolean;
  tocTitle: string;

  frontMatter: FrontMatterBlock[];
  backMatter: FrontMatterBlock[];
  parts: BookPart[];
  juzIntros: Record<string, string>;
  surahIntros: Record<string, string>;
  /**
   * Per-surah passage headings, keyed by surah number. When a surah has an entry
   * here (even an empty array) it overrides the Clear Quran seed; when absent,
   * the seed in clear-quran-sections.ts is used.
   */
  passages: Record<string, PassageSection[]>;

  /**
   * Editorial review state. Nothing is approved automatically — an item is
   * "approved" only when its key is present here, otherwise it is awaiting
   * review. Section keys are `${surah}:${startAyah}`; intro keys are the surah
   * number as a string.
   */
  sectionApprovals: Record<string, boolean>;
  introApprovals: Record<string, boolean>;

  updatedAt: string | null;
}

// ---- Compiled content (from lib/book/content.ts, re-typed here) ----

export type BookAyahStatus =
  | "not_started"
  | "ai_drafted"
  | "in_review"
  | "needs_revision"
  | "approved"
  | "final_locked"
  | "published";

export interface BookAyah {
  number: number;
  juz: number | null;
  arabic: string;
  creole: string;
  /** French reference (Hamidullah) — shown on screen only, never exported. */
  french: string;
  /** English reference (Saheeh International) — shown on screen only, never exported. */
  english: string;
  status: BookAyahStatus;
}

export interface BookSurah {
  number: number;
  nameArabic: string;
  nameTransliteration: string;
  nameEnglish: string;
  revelationPlace: string | null;
  ayahCount: number;
  juzStart: number | null;
  juzEnd: number | null;
  ayahs: BookAyah[];
}

export interface BookContent {
  surahs: BookSurah[];
  translatedCount: number;
  approvedCount: number;
  totalAyahs: number;
}

export const APPROVED_STATUSES: BookAyahStatus[] = ["approved", "final_locked", "published"];

export const FRONT_MATTER_KIND_LABELS: Record<FrontMatterKind, string> = {
  foreword: "Foreword",
  preface: "Preface",
  introduction: "Introduction",
  translators_note: "Translator's Note",
  acknowledgements: "Acknowledgements",
  dedication: "Dedication",
  custom: "Custom",
};

// ===========================================================================
// Defaults & normalization
// ===========================================================================

export const DEFAULT_BOOK_CONFIG: BookConfig = {
  title: "Kor'an an",
  subtitle: "Siyifikasyon an Kreyòl Ayisyen",
  translator: "",
  publisher: "",
  edition: "Premye Edisyon",
  year: "2026",
  isbn: "",
  copyright: "Tradiksyon siyifikasyon Kor'an an an Kreyòl Ayisyen. Tout dwa rezève.",

  contentSource: "current",
  sectionScheme: "parts",
  includeArabic: true,
  includeBismillah: true,
  includeSurahIntros: true,
  ayahLayout: "lines",

  tocEnabled: true,
  tocTitle: "Tab Matyè",

  frontMatter: [
    { id: "fm-foreword", kind: "foreword", title: "Avan-pwopo", body: "" },
    { id: "fm-intro", kind: "introduction", title: "Entwodiksyon", body: "" },
  ],
  backMatter: [],
  parts: [],
  juzIntros: {},
  surahIntros: {},
  passages: {},
  sectionApprovals: {},
  introApprovals: {},

  updatedAt: null,
};

export function normalizeBookConfig(raw: unknown): BookConfig {
  if (!raw || typeof raw !== "object") return structuredCloneConfig(DEFAULT_BOOK_CONFIG);
  const r = raw as Partial<BookConfig>;
  return {
    ...DEFAULT_BOOK_CONFIG,
    ...r,
    frontMatter: Array.isArray(r.frontMatter) ? r.frontMatter : DEFAULT_BOOK_CONFIG.frontMatter,
    backMatter: Array.isArray(r.backMatter) ? r.backMatter : [],
    parts: Array.isArray(r.parts) ? r.parts : [],
    ayahLayout: r.ayahLayout === "paragraphs" ? "paragraphs" : "lines",
    juzIntros: r.juzIntros && typeof r.juzIntros === "object" ? r.juzIntros : {},
    surahIntros: r.surahIntros && typeof r.surahIntros === "object" ? r.surahIntros : {},
    passages: r.passages && typeof r.passages === "object" ? r.passages : {},
    sectionApprovals:
      r.sectionApprovals && typeof r.sectionApprovals === "object" ? r.sectionApprovals : {},
    introApprovals:
      r.introApprovals && typeof r.introApprovals === "object" ? r.introApprovals : {},
  };
}

// ---- Approval helpers (nothing is approved unless explicitly recorded) ----

export function sectionApprovalKey(surah: number, start: number): string {
  return `${surah}:${start}`;
}

export function isSectionApproved(config: BookConfig, surah: number, start: number): boolean {
  return config.sectionApprovals[sectionApprovalKey(surah, start)] === true;
}

export function isIntroApproved(config: BookConfig, surah: number): boolean {
  return config.introApprovals[String(surah)] === true;
}

/**
 * The passage headings that should render for a surah: the user's override from
 * config if present, otherwise the Clear Quran seed (with HT titles). Returns a
 * sorted copy keyed for rendering.
 */
export function effectiveSections(config: BookConfig, surahNumber: number): PassageSection[] {
  const override = config.passages[String(surahNumber)];
  const list: PassageSection[] = override
    ? override
    : (CLEAR_QURAN_SECTIONS[surahNumber] ?? []).map((s, i) => ({
        id: `seed-${surahNumber}-${i}`,
        start: s.start,
        end: s.end,
        title: s.ht || s.en,
        titleEn: s.en,
      }));
  return [...list].sort((a, b) => a.start - b.start);
}

/** Seed sections for a surah as editable PassageSection rows (English + HT). */
export function seedSections(surahNumber: number): PassageSection[] {
  return (CLEAR_QURAN_SECTIONS[surahNumber] ?? []).map((s, i) => ({
    id: `seed-${surahNumber}-${i}`,
    start: s.start,
    end: s.end,
    title: s.ht || s.en,
    titleEn: s.en,
  }));
}

/** True if we have Clear Quran seed sections for this surah. */
export function hasSeedSections(surahNumber: number): boolean {
  return (CLEAR_QURAN_SECTIONS[surahNumber]?.length ?? 0) > 0;
}

/**
 * The surah intro paragraph to print under the header: the user's override from
 * config.surahIntros if set, otherwise the Clear Quran seed (HT if translated,
 * else the English source as a fallback).
 */
export function effectiveIntro(config: BookConfig, surahNumber: number): string {
  const override = config.surahIntros[String(surahNumber)];
  if (override !== undefined) return override;
  const seed = CLEAR_QURAN_INTROS[surahNumber];
  if (!seed) return "";
  return seed.ht?.trim() ? seed.ht : seed.en;
}

/** The Clear Quran intro for a surah as {en, ht} (or null if none). */
export function seedIntro(surahNumber: number): { en: string; ht: string } | null {
  return CLEAR_QURAN_INTROS[surahNumber] ?? null;
}

// Avoid relying on structuredClone availability in every runtime.
function structuredCloneConfig(c: BookConfig): BookConfig {
  return JSON.parse(JSON.stringify(c)) as BookConfig;
}

// ===========================================================================
// Compilation — turn (content + config) into an ordered list of book elements.
// Pure: consumed identically by the live preview and the PDF/DOCX renderers.
// ===========================================================================

export type BookElement =
  | { kind: "title-page" }
  | { kind: "copyright" }
  | { kind: "front-matter"; block: FrontMatterBlock }
  | { kind: "toc"; entries: TocEntry[] }
  | { kind: "section"; label: string; title: string; intro: string }
  | {
      kind: "surah-header";
      number: number;
      nameArabic: string;
      nameTransliteration: string;
      revelationPlace: string | null;
      ayahCount: number;
      intro: string;
      showBismillah: boolean;
      /** Set when the scope covers only part of the surah (a juz boundary). */
      range: { start: number; end: number; continued: boolean } | null;
    }
  | { kind: "bismillah" }
  | { kind: "passage"; surahNumber: number; start: number; end: number; title: string }
  | {
      kind: "ayah";
      surahNumber: number;
      ayahNumber: number;
      arabic: string;
      creole: string;
      status: BookAyahStatus;
      omitted: boolean; // true when not approved in an approved-only book (prints a note)
    }
  | { kind: "paragraph"; surahNumber: number; ayahs: BookParagraphAyah[] }
  | { kind: "back-matter"; block: FrontMatterBlock };

/** One verse inside a merged "section by section" paragraph. */
export interface BookParagraphAyah {
  number: number;
  arabic: string;
  creole: string;
  status: BookAyahStatus;
  omitted: boolean;
}

export interface TocEntry {
  level: 0 | 1; // 0 = section, 1 = surah
  label: string;
  /** The surah this entry points to, for its page number. */
  surah?: number;
}

export interface CompiledBook {
  /** Whole book, or a single surah / juz printed without front & back matter. */
  scope: BookScope;
  elements: BookElement[];
  /** The Creole basmala printed over each surah. */
  bismillah: string;
  toc: TocEntry[];
  stats: {
    surahsIncluded: number;
    ayahsIncluded: number;
    ayahsOmitted: number;
  };
}

function isIncluded(status: BookAyahStatus, source: ContentSource): boolean {
  if (source === "current") return true;
  return APPROVED_STATUSES.includes(status);
}

// Surahs 1 (Al-Fatihah) and 9 (At-Tawbah) do not carry a Bismillah heading.
const NO_BISMILLAH = new Set([1, 9]);

export interface CompileOptions {
  /**
   * When true (used for file exports), only ayahs that actually have a
   * translation are emitted and surahs with nothing to show are skipped — so a
   * mid-project export is a clean "book of what's done so far" and renders fast,
   * instead of hundreds of empty pages. The live preview leaves this false so
   * it can show placeholder gaps as progress feedback.
   */
  forExport?: boolean;
  /** Limit the book to one surah or one juz. Defaults to the whole book. */
  scope?: BookScope;
}

export function compileBook(
  content: BookContent,
  config: BookConfig,
  options: CompileOptions = {},
): CompiledBook {
  const { forExport = false, scope = FULL_SCOPE } = options;
  const standalone = scope.kind !== "full";
  const surahs = surahsInScope(content.surahs, scope);

  // A renderable ayah is one we will actually print. For exports that means it
  // must have translation text; for the preview every source-included ayah
  // counts (untranslated ones render as a placeholder line).
  const renderable = (a: BookAyah): boolean => {
    if (!isIncluded(a.status, config.contentSource)) return false;
    if (forExport && !a.creole.trim()) return false;
    return true;
  };
  // An approved-only book keeps the place of an unapproved verse: its Arabic and a
  // note. Dropping it would leave a silent gap in the numbering.
  const printed = (a: BookAyah): boolean => renderable(a) || !isIncluded(a.status, config.contentSource);

  // --- Build TOC first (needed as an element and for stats) ---
  const toc: TocEntry[] = [];

  // Map of surah number -> section header to insert before it.
  const sectionBefore = new Map<number, { label: string; title: string; intro: string }>();

  if (standalone) {
    // A single surah or juz prints on its own: no Part / Juz dividers between
    // surahs (a juz printout gets one opener below instead).
  } else if (config.sectionScheme === "parts") {
    for (const part of [...config.parts].sort((a, b) => a.startSurah - b.startSurah)) {
      sectionBefore.set(part.startSurah, {
        label: part.label,
        title: part.title,
        intro: part.intro,
      });
    }
  } else {
    // Juz scheme: a divider appears before the first surah whose ayahs open a juz.
    // We approximate at surah granularity using juzStart.
    let lastJuz = 0;
    for (const s of surahs) {
      const j = s.juzStart ?? 0;
      if (j && j !== lastJuz) {
        lastJuz = j;
        sectionBefore.set(s.number, {
          label: `Juz ${j}`,
          title: JUZ_NAMES[j] ?? "",
          intro: config.juzIntros[String(j)] ?? "",
        });
      }
    }
  }

  const elements: BookElement[] = [];
  if (!standalone) {
    elements.push({ kind: "title-page" }, { kind: "copyright" });
    for (const block of filledBlocks(config.frontMatter)) {
      elements.push({ kind: "front-matter", block });
    }
  } else if (scope.kind === "juz") {
    elements.push({
      kind: "section",
      label: `Juz ${scope.juz}`,
      title: JUZ_NAMES[scope.juz] ?? "",
      intro: config.juzIntros[String(scope.juz)] ?? "",
    });
  }

  // TOC placeholder — entries filled after we know sections/surahs.
  const tocElementIndex =
    config.tocEnabled && !standalone ? elements.push({ kind: "toc", entries: [] }) - 1 : -1;

  let surahsIncluded = 0;
  let ayahsIncluded = 0;
  let ayahsOmitted = 0;

  for (const s of surahs) {
    const renderableAyahs = s.ayahs.filter(renderable);
    // Skip a surah with nothing to show: always for exports, and in "approved"
    // mode for the preview too (an all-unapproved surah would be empty).
    if (renderableAyahs.length === 0 && (forExport || config.contentSource === "approved")) continue;

    const section = sectionBefore.get(s.number);
    if (section) {
      elements.push({ kind: "section", ...section });
      toc.push({ level: 0, label: `${section.label}${section.title ? " — " + section.title : ""}` });
    }

    const range = scope.kind === "juz" ? partialRange(s) : null;
    const continued = range?.continued ?? false;
    const showBismillah = config.includeBismillah && !NO_BISMILLAH.has(s.number) && !continued;
    const intro = config.includeSurahIntros && !continued ? effectiveIntro(config, s.number) : "";
    elements.push({
      kind: "surah-header",
      number: s.number,
      nameArabic: s.nameArabic,
      nameTransliteration: s.nameTransliteration,
      revelationPlace: s.revelationPlace,
      ayahCount: s.ayahCount,
      intro,
      showBismillah,
      range,
    });
    toc.push({
      level: 1,
      label: `${s.number}. ${s.nameTransliteration}`,
      surah: s.number,
    });

    surahsIncluded += 1;

    const sections = effectiveSections(config, s.number);
    const sectionByStart = new Map(sections.map((sec) => [sec.start, sec]));

    if (usesParagraphs(config.ayahLayout, s.number)) {
      const verses = forExport ? s.ayahs.filter(printed) : s.ayahs;
      for (const group of groupAyahsBySection(verses, sections.map((sec) => sec.start))) {
        const sec = group.section != null ? sectionByStart.get(group.section) : undefined;
        if (sec) {
          elements.push({
            kind: "passage",
            surahNumber: s.number,
            start: sec.start,
            end: sec.end,
            title: sec.title,
          });
        }
        const ayahs: BookParagraphAyah[] = group.ayahs.map((a) => {
          const included = isIncluded(a.status, config.contentSource);
          if (included) ayahsIncluded += 1;
          else ayahsOmitted += 1;
          return { number: a.number, arabic: a.arabic, creole: a.creole, status: a.status, omitted: !included };
        });
        elements.push({ kind: "paragraph", surahNumber: s.number, ayahs });
      }
      continue;
    }

    for (const a of s.ayahs) {
      if (forExport && !printed(a)) continue;
      const sec = sectionByStart.get(a.number);
      if (sec) {
        elements.push({
          kind: "passage",
          surahNumber: s.number,
          start: sec.start,
          end: sec.end,
          title: sec.title,
        });
      }
      const included = isIncluded(a.status, config.contentSource);
      if (included) ayahsIncluded += 1;
      else ayahsOmitted += 1;
      elements.push({
        kind: "ayah",
        surahNumber: s.number,
        ayahNumber: a.number,
        arabic: a.arabic,
        creole: a.creole,
        status: a.status,
        omitted: !included,
      });
    }
  }

  if (!standalone) {
    for (const block of filledBlocks(config.backMatter)) {
      elements.push({ kind: "back-matter", block });
    }
  }

  if (tocElementIndex >= 0) {
    (elements[tocElementIndex] as Extract<BookElement, { kind: "toc" }>).entries = toc;
  }

  return {
    scope,
    elements,
    bismillah: bismillahCreole(content.surahs),
    toc,
    stats: { surahsIncluded, ayahsIncluded, ayahsOmitted },
  };
}

// Helper for generating ids in the client without extra deps.
export function makeId(prefix: string, seed: number): string {
  return `${prefix}-${seed.toString(36)}-${(seed * 2654435761 % 1000000).toString(36)}`;
}
