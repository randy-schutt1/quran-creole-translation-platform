"use client";

import { memo, useMemo, useState } from "react";
import { Languages } from "lucide-react";
import { cn } from "@/lib/utils";
import { JUZ_NAMES } from "@/lib/book/juz";
import {
  ReferenceToggles,
  useReference,
} from "@/components/shared/reference-provider";
import {
  APPROVED_STATUSES,
  effectiveSections,
  effectiveIntro,
  SECTION_ATTRIBUTION,
  type BookConfig,
  type BookContent,
  type BookSurah,
  type PassageSection,
} from "@/lib/book/types";
import {
  groupAyahsBySection,
  parseBookScope,
  partialRange,
  surahsInScope,
  usesParagraphs,
  type AyahLayout,
} from "@/lib/book/scope";

// Surahs 1 (Al-Fatihah) and 9 (At-Tawbah) carry no Bismillah heading.
const NO_BISMILLAH = new Set([1, 9]);
const BISMILLAH_AR = "بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";

/** "cover" shows only the front matter; the rest match the export's ?scope= keys. */
export type PreviewScope = "cover" | "full" | `surah-${number}` | `juz-${number}`;

function paragraphs(text: string): string[] {
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/** Section divider lookup: surah number -> {label,title,intro} to show before it. */
function buildSections(content: BookContent, config: BookConfig) {
  const map = new Map<number, { label: string; title: string; intro: string }>();
  if (config.sectionScheme === "parts") {
    for (const p of [...config.parts].sort((a, b) => a.startSurah - b.startSurah)) {
      map.set(p.startSurah, { label: p.label, title: p.title, intro: p.intro });
    }
  } else {
    let last = 0;
    for (const s of content.surahs) {
      const j = s.juzStart ?? 0;
      if (j && j !== last) {
        last = j;
        map.set(s.number, {
          label: `Juz ${j}`,
          title: JUZ_NAMES[j] ?? "",
          intro: config.juzIntros[String(j)] ?? "",
        });
      }
    }
  }
  return map;
}

function surahIncluded(s: BookSurah, source: BookConfig["contentSource"]): boolean {
  if (source === "current") return true;
  return s.ayahs.some((a) => APPROVED_STATUSES.includes(a.status));
}

// ---------------------------------------------------------------------------
// Page primitives — styled to read like a printed book.
// ---------------------------------------------------------------------------

function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "book-page relative mx-auto mb-6 w-full max-w-[640px] bg-[#fcfbf7] px-[8%] py-[9%]",
        "rounded-[2px] shadow-[0_1px_2px_rgba(0,0,0,0.08),0_8px_24px_rgba(0,0,0,0.10)]",
        "ring-1 ring-black/[0.06]",
        className,
      )}
      style={{ fontFamily: "Georgia, 'Times New Roman', serif", color: "#1c1a17" }}
    >
      {children}
    </div>
  );
}

function Prose({ text, className }: { text: string; className?: string }) {
  const ps = paragraphs(text);
  if (ps.length === 0) {
    return <p className={cn("italic text-[#9a8f7d]", className)}>—</p>;
  }
  return (
    <>
      {ps.map((p, i) => (
        <p
          key={i}
          className={cn(
            "text-[15px] leading-[1.85] text-[#322e29]",
            i === 0 ? "" : "mt-3 indent-6",
            className,
          )}
          style={{ textAlign: "justify" }}
        >
          {p}
        </p>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------
// Single surah — memoized so editorial text edits elsewhere don't re-render it.
// ---------------------------------------------------------------------------

const SurahBlock = memo(function SurahBlock({
  surah,
  section,
  intro,
  passages,
  includeArabic,
  includeBismillah,
  contentSource,
  range,
  asParagraphs,
}: {
  surah: BookSurah;
  section: { label: string; title: string; intro: string } | undefined;
  intro: string;
  passages: PassageSection[];
  includeArabic: boolean;
  includeBismillah: boolean;
  contentSource: BookConfig["contentSource"];
  /** Set when a juz covers only part of this surah. */
  range: { start: number; end: number; continued: boolean } | null;
  /** Section by section: merge each passage's verses into one paragraph. */
  asParagraphs: boolean;
}) {
  const { shown } = useReference();
  const continued = range?.continued ?? false;
  const showBismillah = includeBismillah && !NO_BISMILLAH.has(surah.number) && !continued;
  const passageByStart = new Map(passages.map((p) => [p.start, p]));
  const isOmitted = (a: BookSurah["ayahs"][number]) =>
    contentSource === "approved" && !APPROVED_STATUSES.includes(a.status);
  return (
    <>
      {section ? (
        <Page className="flex min-h-[420px] flex-col items-center justify-center text-center">
          <div className="text-[12px] uppercase tracking-[0.35em] text-[#9a7b2f]">{section.label}</div>
          {section.title ? (
            <h2 className="mt-4 text-[30px] font-semibold leading-tight text-[#1c1a17]">
              {section.title}
            </h2>
          ) : null}
          <div className="my-6 h-px w-16 bg-[#c9a24b]" />
          {section.intro ? (
            <div className="max-w-[88%] text-left">
              <Prose text={section.intro} />
            </div>
          ) : null}
        </Page>
      ) : null}

      <Page>
        {/* Surah header / ornament */}
        <header className="mb-7 text-center">
          <div className="flex items-center justify-center gap-3 text-[#9a7b2f]">
            <span className="h-px w-10 bg-[#d8c79a]" />
            <span className="text-[12px] uppercase tracking-[0.3em]">Sourat {surah.number}</span>
            <span className="h-px w-10 bg-[#d8c79a]" />
          </div>
          <div className="arabic mt-3 text-[34px] leading-tight text-[#1c1a17]" lang="ar">
            {surah.nameArabic}
          </div>
          <div className="mt-1 text-[20px] font-semibold text-[#2a2722]">
            {surah.nameTransliteration}
          </div>
          <div className="text-[14px] italic text-[#6f665a]">{surah.nameEnglish}</div>
          <div className="mt-2 text-[11.5px] uppercase tracking-wider text-[#9a8f7d]">
            {range ? (
              <>
                {range.continued ? "kontinye · " : surah.revelationPlace ? `${surah.revelationPlace} · ` : ""}
                vèsè {range.start}–{range.end} nan {surah.ayahCount}
              </>
            ) : (
              <>
                {surah.revelationPlace ? `${surah.revelationPlace} · ` : ""}
                {surah.ayahCount} vèsè
              </>
            )}
          </div>
        </header>

        {intro ? (
          <div className="mb-6 border-l-2 border-[#d8c79a] pl-4">
            <Prose text={intro} />
          </div>
        ) : null}

        {showBismillah ? (
          <div className="mb-6 text-center">
            {includeArabic ? (
              <div className="arabic text-[22px] text-[#1c1a17]" lang="ar">
                {BISMILLAH_AR}
              </div>
            ) : null}
            <div className="mt-1 text-[13.5px] italic text-[#6f665a]">
              Nan non Allah, Mizèrikòd la, ki gen Mizèrikòd
            </div>
          </div>
        ) : null}

        {asParagraphs ? (
          <div className="space-y-4">
            {groupAyahsBySection(surah.ayahs, passages.map((p) => p.start)).map((g) => {
              const passage = g.section != null ? passageByStart.get(g.section) : undefined;
              return (
                <div key={g.ayahs[0].number}>
                  {passage ? <PassageHeading title={passage.title} /> : null}
                  {includeArabic ? (
                    <div className="arabic mb-2 text-right text-[21px] leading-[2.1] text-[#26221d]" lang="ar">
                      {g.ayahs.map((a) => (
                        <span key={a.number}>
                          {a.arabic}
                          <span className="arabic mx-1 text-[15px] text-[#9a7b2f]">﴿{a.number}﴾</span>{" "}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  <p className="text-[15.5px] leading-[1.85] text-[#322e29]" style={{ textAlign: "justify" }}>
                    {g.ayahs.map((a) => (
                      <span key={a.number}>
                        <VerseNum n={a.number} />
                        {isOmitted(a) ? (
                          <span className="italic text-[#b4a98f]">[Vèsè {a.number} — poko apwouve]</span>
                        ) : a.creole.trim() ? (
                          a.creole
                        ) : (
                          <span className="italic text-[#b4a98f]">[tradiksyon poko fèt]</span>
                        )}{" "}
                      </span>
                    ))}
                  </p>
                  {shown.en ? <ReferenceParagraph lang="en" ayahs={g.ayahs} /> : null}
                  {shown.fr ? <ReferenceParagraph lang="fr" ayahs={g.ayahs} /> : null}
                </div>
              );
            })}
          </div>
        ) : (
        <div className="space-y-4">
          {surah.ayahs.map((a) => {
            const omitted = isOmitted(a);
            const untranslated = !a.creole.trim();
            const passage = passageByStart.get(a.number);
            return (
              <div key={a.number} className="break-inside-avoid">
                {passage ? <PassageHeading title={passage.title} /> : null}
                {includeArabic ? (
                  <div className="arabic mb-1 text-right text-[21px] leading-[2] text-[#26221d]" lang="ar">
                    {a.arabic}
                    <span className="arabic mr-1 text-[15px] text-[#9a7b2f]"> ﴿{a.number}﴾</span>
                  </div>
                ) : null}
                <p className="text-[15.5px] leading-[1.85] text-[#322e29]" style={{ textAlign: "justify" }}>
                  {!includeArabic ? <VerseNum n={a.number} /> : null}
                  {omitted ? (
                    <span className="italic text-[#b4a98f]">[Vèsè {a.number} — poko apwouve]</span>
                  ) : untranslated ? (
                    <span className="italic text-[#b4a98f]">[tradiksyon poko fèt]</span>
                  ) : (
                    a.creole
                  )}
                </p>
                {shown.en && a.english ? (
                  <p
                    lang="en"
                    className="mt-1 border-l-2 border-[#5a8f6f]/50 pl-3 text-[13.5px] italic leading-[1.7] text-[#7a7264] print:hidden"
                    style={{ textAlign: "justify" }}
                  >
                    <span className="mr-1 align-super text-[9px] font-semibold not-italic text-[#5a8f6f]">
                      EN
                    </span>
                    {a.english}
                  </p>
                ) : null}
                {shown.fr && a.french ? (
                  <p
                    lang="fr"
                    className="mt-1 border-l-2 border-[#c9a24b]/50 pl-3 text-[13.5px] italic leading-[1.7] text-[#7a7264] print:hidden"
                    style={{ textAlign: "justify" }}
                  >
                    <span className="mr-1 align-super text-[9px] font-semibold not-italic text-[#9a7b2f]">
                      FR
                    </span>
                    {a.french}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
        )}
      </Page>
    </>
  );
});

function PassageHeading({ title }: { title: string }) {
  return (
    <div className="mb-3 mt-6 text-center first:mt-0">
      <div className="mx-auto mb-2 h-px w-10 bg-[#d8c79a]" />
      <h3 className="text-[15px] font-semibold uppercase tracking-wide text-[#9a7b2f]">{title}</h3>
    </div>
  );
}

function VerseNum({ n }: { n: number }) {
  return <span className="mr-1 align-super text-[11px] font-semibold text-[#9a7b2f]">{n}</span>;
}

/** Screen-only EN/FR reference for a merged paragraph (never exported). */
function ReferenceParagraph({ lang, ayahs }: { lang: "en" | "fr"; ayahs: BookSurah["ayahs"] }) {
  const withText = ayahs.filter((a) => (lang === "en" ? a.english : a.french));
  if (!withText.length) return null;
  const accent = lang === "en" ? "border-[#5a8f6f]/50" : "border-[#c9a24b]/50";
  return (
    <p
      lang={lang}
      className={cn("mt-2 border-l-2 pl-3 text-[13.5px] italic leading-[1.7] text-[#7a7264] print:hidden", accent)}
      style={{ textAlign: "justify" }}
    >
      <span className="mr-1 align-super text-[9px] font-semibold not-italic text-[#5a8f6f]">
        {lang.toUpperCase()}
      </span>
      {withText.map((a) => (
        <span key={a.number}>
          <span className="mr-0.5 align-super text-[9px] not-italic">{a.number}</span>
          {lang === "en" ? a.english : a.french}{" "}
        </span>
      ))}
    </p>
  );
}

/** Two-way pill: one verse per line, or one paragraph per passage section. */
function LayoutToggle({ value, onChange }: { value: AyahLayout; onChange: (v: AyahLayout) => void }) {
  return (
    <div
      className="inline-flex overflow-hidden rounded-md border border-line text-[12px] font-medium"
      title="How verses print — in the preview and in PDF / DOCX. Al-Fatiha always stays line by line."
    >
      {(["lines", "paragraphs"] as const).map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={cn(
            "px-2.5 py-1.5 transition-colors",
            value === v ? "bg-haiti-blue text-white" : "bg-white text-muted hover:text-ink",
          )}
        >
          {v === "lines" ? "Line by line" : "By section"}
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Arabic toggle — a toolbar pill that sits beside the EN/FR reference toggles.
//
// Unlike the reference toggles (screen-only aids from ReferenceProvider that are
// never exported), this drives config.includeArabic — the same setting as the
// Settings tab — so it controls the Arabic Qur'an text in BOTH the preview and
// the PDF/DOCX exports. Styled to match the reference pills so all three
// languages read as one row.
// ---------------------------------------------------------------------------

function ArabicToggle({
  checked,
  onChange,
  className,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      aria-pressed={checked}
      title="Show the Arabic Qur'an text (included in PDF / DOCX exports)"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12px] font-medium transition-colors",
        checked
          ? "border-haiti-blue bg-haiti-blue text-white"
          : "border-line bg-white text-muted hover:text-ink",
        className,
      )}
    >
      <Languages className="h-3.5 w-3.5" />
      <span lang="ar">العربية</span>
    </button>
  );
}

// ---------------------------------------------------------------------------
// Full preview
// ---------------------------------------------------------------------------

export function BookPreview({
  config,
  content,
  onToggleArabic,
  onLayoutChange,
  scope: controlledScope,
  onScopeChange,
}: {
  config: BookConfig;
  content: BookContent;
  /** Flip config.includeArabic from the preview toolbar. Omit to hide the pill. */
  onToggleArabic?: (v: boolean) => void;
  /** Switch config.ayahLayout from the preview toolbar. Omit to hide the switch. */
  onLayoutChange?: (v: AyahLayout) => void;
  /** Controlled scope, so the builder can download what the preview shows. */
  scope?: PreviewScope;
  onScopeChange?: (s: PreviewScope) => void;
}) {
  const [localScope, setLocalScope] = useState<PreviewScope>("cover");
  const scope = controlledScope ?? localScope;
  const setScope = onScopeChange ?? setLocalScope;

  const sections = useMemo(() => buildSections(content, config), [content, config]);

  const includedSurahs = useMemo(
    () => content.surahs.filter((s) => surahIncluded(s, config.contentSource)),
    [content.surahs, config.contentSource],
  );

  const toc = useMemo(() => {
    const entries: { level: 0 | 1; label: string; detail?: string }[] = [];
    for (const s of includedSurahs) {
      const sec = sections.get(s.number);
      if (sec) entries.push({ level: 0, label: `${sec.label}${sec.title ? " — " + sec.title : ""}` });
      entries.push({ level: 1, label: `${s.number}. ${s.nameTransliteration}`, detail: s.nameEnglish });
    }
    return entries;
  }, [includedSurahs, sections]);

  const visibleSurahs = useMemo(
    () => (scope === "cover" ? [] : surahsInScope(includedSurahs, parseBookScope(scope))),
    [scope, includedSurahs],
  );

  const hasContent = content.surahs.length > 0;
  const juzNumber = scope.startsWith("juz-") ? Number(scope.slice(4)) : null;
  // A single surah or juz shows just that part, exactly as it downloads; the
  // front matter (title page → TOC) and Part dividers belong to the whole book.
  const standalone = scope !== "cover" && scope !== "full";
  const showFront = !standalone;

  return (
    <div className="flex h-full flex-col">
      {/* Preview toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-white/60 px-4 py-2.5">
        <span className="text-[12px] font-semibold uppercase tracking-wider text-muted">Preview</span>
        <div className="ml-auto inline-flex items-center gap-1.5">
          {onLayoutChange ? <LayoutToggle value={config.ayahLayout} onChange={onLayoutChange} /> : null}
          {onToggleArabic ? (
            <ArabicToggle checked={config.includeArabic} onChange={onToggleArabic} />
          ) : null}
          <ReferenceToggles />
        </div>
        <select
          value={scope}
          onChange={(e) => setScope(e.target.value as PreviewScope)}
          className="h-8 rounded-md border border-line bg-white px-2 text-[13px]"
        >
          <option value="cover">Front matter &amp; TOC</option>
          <option value="full">Entire book ({includedSurahs.length} surahs)</option>
          <optgroup label="Jump to surah">
            {includedSurahs.map((s) => (
              <option key={s.number} value={`surah-${s.number}`}>
                {s.number}. {s.nameTransliteration}
              </option>
            ))}
          </optgroup>
          <optgroup label="Juz">
            {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => (
              <option key={j} value={`juz-${j}`}>
                Juz {j} — {JUZ_NAMES[j]}
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      {/* Paper canvas */}
      <div className="flex-1 overflow-y-auto bg-[#e7e2d6] px-4 py-8" style={{ scrollbarGutter: "stable" }}>
        {!hasContent ? (
          <Page className="text-center">
            <p className="text-[15px] italic text-[#6f665a]">
              No Qur&apos;an content is loaded yet. Once surahs and translations exist in the
              database, the compiled book will render here.
            </p>
          </Page>
        ) : null}

        {showFront ? (
          <>
        {/* Title page */}
        <Page className="flex min-h-[560px] flex-col items-center justify-center text-center">
          <div className="text-[12px] uppercase tracking-[0.4em] text-[#9a7b2f]">
            {config.edition || " "}
          </div>
          <h1 className="mt-8 text-[44px] font-bold leading-tight text-[#1c1a17]">
            {config.title || "Untitled"}
          </h1>
          {config.subtitle ? (
            <p className="mt-3 text-[18px] italic text-[#5b5346]">{config.subtitle}</p>
          ) : null}
          <div className="my-8 h-px w-20 bg-[#c9a24b]" />
          {config.translator ? (
            <p className="text-[14px] text-[#3a352d]">Tradiksyon pa {config.translator}</p>
          ) : null}
          <div className="mt-auto pt-10 text-[12.5px] text-[#6f665a]">
            {config.publisher ? <div>{config.publisher}</div> : null}
            {config.year ? <div>{config.year}</div> : null}
          </div>
        </Page>

        {/* Copyright page */}
        <Page className="min-h-[300px]">
          <div className="flex h-full flex-col justify-end">
            <div className="space-y-1 text-[12px] leading-relaxed text-[#5b5346]">
              <div className="font-semibold text-[#322e29]">{config.title}</div>
              {config.subtitle ? <div>{config.subtitle}</div> : null}
              {config.edition ? <div className="pt-2">{config.edition}</div> : null}
              {config.publisher ? <div>{config.publisher}</div> : null}
              {config.year ? <div>© {config.year}</div> : null}
              {config.isbn ? <div>ISBN {config.isbn}</div> : null}
              {config.copyright ? <p className="pt-3">{config.copyright}</p> : null}
              <p className="pt-3 text-[10.5px] text-[#9a8f7d]">{SECTION_ATTRIBUTION}</p>
            </div>
          </div>
        </Page>

        {/* Front matter */}
        {config.frontMatter.map((b) => (
          <Page key={b.id}>
            <h2 className="mb-5 text-center text-[24px] font-semibold text-[#1c1a17]">{b.title}</h2>
            <Prose text={b.body} />
          </Page>
        ))}

        {/* Table of contents */}
        {config.tocEnabled ? (
          <Page>
            <h2 className="mb-6 text-center text-[24px] font-semibold text-[#1c1a17]">
              {config.tocTitle || "Tab Matyè"}
            </h2>
            <ul className="space-y-1.5">
              {toc.map((e, i) => (
                <li
                  key={i}
                  className={cn(
                    "flex items-baseline gap-2",
                    e.level === 0 ? "mt-3 font-semibold text-[#1c1a17]" : "text-[#3a352d]",
                  )}
                >
                  <span className={cn(e.level === 1 && "pl-4")}>{e.label}</span>
                  {e.detail ? (
                    <span className="text-[12px] italic text-[#9a8f7d]">— {e.detail}</span>
                  ) : null}
                </li>
              ))}
              {toc.length === 0 ? (
                <li className="italic text-[#9a8f7d]">No surahs to list yet.</li>
              ) : null}
            </ul>
          </Page>
        ) : null}
          </>
        ) : null}

        {/* Body */}
        {scope === "cover" ? (
          <Page className="text-center">
            <p className="text-[14px] italic text-[#6f665a]">
              Front matter shown above. Choose <strong>Entire book</strong> or a specific surah in
              the Preview menu to render the body.
            </p>
          </Page>
        ) : (
          <>
            {juzNumber ? (
              <Page className="flex min-h-[260px] flex-col items-center justify-center text-center">
                <div className="text-[12px] uppercase tracking-[0.35em] text-[#9a7b2f]">Juz {juzNumber}</div>
                <h2 className="mt-4 text-[30px] font-semibold leading-tight text-[#1c1a17]">
                  {JUZ_NAMES[juzNumber]}
                </h2>
                {config.juzIntros[String(juzNumber)] ? (
                  <div className="mt-6 max-w-[88%] text-left">
                    <Prose text={config.juzIntros[String(juzNumber)]} />
                  </div>
                ) : null}
              </Page>
            ) : null}
            {visibleSurahs.length === 0 ? (
              <Page className="text-center">
                <p className="text-[14px] italic text-[#6f665a]">Nothing to show for this selection yet.</p>
              </Page>
            ) : null}
            {visibleSurahs.map((s) => {
              const range = juzNumber ? partialRange(s) : null;
              return (
                <SurahBlock
                  key={s.number}
                  surah={s}
                  section={standalone ? undefined : sections.get(s.number)}
                  intro={config.includeSurahIntros && !range?.continued ? effectiveIntro(config, s.number) : ""}
                  passages={effectiveSections(config, s.number)}
                  includeArabic={config.includeArabic}
                  includeBismillah={config.includeBismillah}
                  contentSource={config.contentSource}
                  range={range}
                  asParagraphs={usesParagraphs(config.ayahLayout, s.number)}
                />
              );
            })}
          </>
        )}

        {/* Back matter */}
        {scope === "full" &&
          config.backMatter.map((b) => (
            <Page key={b.id}>
              <h2 className="mb-5 text-center text-[24px] font-semibold text-[#1c1a17]">{b.title}</h2>
              <Prose text={b.body} />
            </Page>
          ))}
      </div>
    </div>
  );
}
