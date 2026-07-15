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

// Surahs 1 (Al-Fatihah) and 9 (At-Tawbah) carry no Bismillah heading.
const NO_BISMILLAH = new Set([1, 9]);
const BISMILLAH_AR = "بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";

type PreviewScope = "cover" | "full" | `surah-${number}`;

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
}: {
  surah: BookSurah;
  section: { label: string; title: string; intro: string } | undefined;
  intro: string;
  passages: PassageSection[];
  includeArabic: boolean;
  includeBismillah: boolean;
  contentSource: BookConfig["contentSource"];
}) {
  const { shown } = useReference();
  const showBismillah = includeBismillah && !NO_BISMILLAH.has(surah.number);
  const passageByStart = new Map(passages.map((p) => [p.start, p]));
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
            {surah.revelationPlace ? `${surah.revelationPlace} · ` : ""}
            {surah.ayahCount} vèsè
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

        <div className="space-y-4">
          {surah.ayahs.map((a) => {
            const omitted = contentSource === "approved" && !APPROVED_STATUSES.includes(a.status);
            const untranslated = !a.creole.trim();
            const passage = passageByStart.get(a.number);
            return (
              <div key={a.number} className="break-inside-avoid">
                {passage ? (
                  <div className="mb-3 mt-6 text-center first:mt-0">
                    <div className="mx-auto mb-2 h-px w-10 bg-[#d8c79a]" />
                    <h3 className="text-[15px] font-semibold uppercase tracking-wide text-[#9a7b2f]">
                      {passage.title}
                    </h3>
                  </div>
                ) : null}
                {includeArabic ? (
                  <div className="arabic mb-1 text-right text-[21px] leading-[2] text-[#26221d]" lang="ar">
                    {a.arabic}
                    <span className="arabic mr-1 text-[15px] text-[#9a7b2f]"> ﴿{a.number}﴾</span>
                  </div>
                ) : null}
                <p className="text-[15.5px] leading-[1.85] text-[#322e29]" style={{ textAlign: "justify" }}>
                  {!includeArabic ? (
                    <span className="mr-1 align-super text-[11px] font-semibold text-[#9a7b2f]">
                      {a.number}
                    </span>
                  ) : null}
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
      </Page>
    </>
  );
});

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
}: {
  config: BookConfig;
  content: BookContent;
  /** Flip config.includeArabic from the preview toolbar. Omit to hide the pill. */
  onToggleArabic?: (v: boolean) => void;
}) {
  const [scope, setScope] = useState<PreviewScope>("cover");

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

  const visibleSurahs = useMemo(() => {
    if (scope === "full") return includedSurahs;
    if (scope.startsWith("surah-")) {
      const n = Number(scope.slice(6));
      return includedSurahs.filter((s) => s.number === n);
    }
    return [];
  }, [scope, includedSurahs]);

  const hasContent = content.surahs.length > 0;
  const isSingleSurah = scope !== "cover" && scope !== "full";
  // Front matter (title page → TOC) only when viewing the whole book; a single
  // surah shows just that surah.
  const showFront = !isSingleSurah;

  return (
    <div className="flex h-full flex-col">
      {/* Preview toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-white/60 px-4 py-2.5">
        <span className="text-[12px] font-semibold uppercase tracking-wider text-muted">Preview</span>
        <div className="ml-auto inline-flex items-center gap-1.5">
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
          visibleSurahs.map((s) => (
            <SurahBlock
              key={s.number}
              surah={s}
              section={sections.get(s.number)}
              intro={config.includeSurahIntros ? effectiveIntro(config, s.number) : ""}
              passages={effectiveSections(config, s.number)}
              includeArabic={config.includeArabic}
              includeBismillah={config.includeBismillah}
              contentSource={config.contentSource}
            />
          ))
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
