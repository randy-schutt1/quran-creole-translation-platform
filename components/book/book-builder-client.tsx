"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import {
  Save,
  FileText,
  FileType,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  BookOpenCheck,
  RotateCcw,
  Check,
  AlertCircle,
  ListTree,
  ScrollText,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { saveBookConfigAction } from "@/lib/actions/book";
import { JUZ_NAMES } from "@/lib/book/juz";
import {
  FRONT_MATTER_KIND_LABELS,
  type BookConfig,
  type BookContent,
  type BookPart,
  type FrontMatterBlock,
  type FrontMatterKind,
} from "@/lib/book/types";
import { BookPreview, type PreviewScope } from "@/components/book/book-preview";

type Tab = "metadata" | "front" | "sections" | "surahs" | "passages" | "back" | "settings";

const TABS: { id: Tab; label: string }[] = [
  { id: "metadata", label: "Title page" },
  { id: "front", label: "Front matter" },
  { id: "sections", label: "Sections" },
  { id: "surahs", label: "Surah intros" },
  { id: "passages", label: "Surah sections" },
  { id: "back", label: "Back matter" },
  { id: "settings", label: "Settings" },
];

function newId(prefix: string): string {
  const rand = Math.floor(Math.random() * 1e6).toString(36);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function BookBuilderClient({
  initialConfig,
  content,
}: {
  initialConfig: BookConfig;
  content: BookContent;
}) {
  const [config, setConfig] = useState<BookConfig>(initialConfig);
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() => JSON.stringify(initialConfig));
  const [tab, setTab] = useState<Tab>("metadata");
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  // What the preview shows is what PDF / DOCX download ("cover" downloads the whole book).
  const [scope, setScope] = useState<PreviewScope>("cover");
  const [exporting, setExporting] = useState<"pdf" | "docx" | null>(null);
  const exportScope = scope === "cover" ? "full" : scope;
  const exportLabel = useMemo(() => {
    if (exportScope === "full") return "Entire book";
    if (exportScope.startsWith("juz-")) {
      const j = Number(exportScope.slice(4));
      return `Juz ${j} — ${JUZ_NAMES[j] ?? ""}`;
    }
    const n = Number(exportScope.slice(6));
    const s = content.surahs.find((x) => x.number === n);
    return `Surah ${n}${s ? ". " + s.nameTransliteration : ""}`;
  }, [exportScope, content.surahs]);

  const dirty = useMemo(() => JSON.stringify(config) !== savedSnapshot, [config, savedSnapshot]);

  const update = useCallback(<K extends keyof BookConfig>(key: K, value: BookConfig[K]) => {
    setConfig((c) => ({ ...c, [key]: value }));
  }, []);

  const save = useCallback(
    (after?: () => void) => {
      startTransition(async () => {
        const res = await saveBookConfigAction(config);
        setStatus(res);
        if (res.ok) {
          setSavedSnapshot(JSON.stringify(config));
          after?.();
        }
      });
    },
    [config],
  );

  // Fetched rather than opened in a new tab, so a failure shows here instead of
  // as raw JSON on a blank page, and so a popup blocker can't swallow the download.
  const download = useCallback(
    async (format: "pdf" | "docx") => {
      setExporting(format);
      setStatus(null);
      try {
        const res = await fetch(`/api/book/export?format=${format}&scope=${exportScope}`);
        const type = res.headers.get("content-type") ?? "";
        if (type.includes("text/html")) throw new Error("Your session ended. Sign in again, then retry.");
        if (!res.ok) {
          const body = type.includes("json") ? ((await res.json()) as { error?: string }) : null;
          throw new Error(body?.error ?? `The server answered ${res.status}.`);
        }
        const name = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") ?? "")?.[1];
        const url = URL.createObjectURL(await res.blob());
        const a = document.createElement("a");
        a.href = url;
        a.download = name ?? `koran-book.${format}`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
        setStatus({ ok: true, message: `Downloaded ${a.download}` });
      } catch (e) {
        setStatus({ ok: false, message: `Download failed: ${e instanceof Error ? e.message : String(e)}` });
      } finally {
        setExporting(null);
      }
    },
    [exportScope],
  );

  const handleExport = useCallback(
    (format: "pdf" | "docx") => {
      if (dirty) save(() => void download(format));
      else void download(format);
    },
    [dirty, save, download],
  );

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,440px)_1fr]">
      {/* ---------------- Editor panel ---------------- */}
      <div className="flex flex-col rounded-xl border border-line bg-card shadow-card">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
          <Button size="sm" onClick={() => save()} disabled={isPending || !dirty}>
            <Save className="h-3.5 w-3.5" />
            {isPending ? "Saving…" : dirty ? "Save" : "Saved"}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setConfig(JSON.parse(savedSnapshot));
              setStatus(null);
            }}
            disabled={isPending || !dirty}
            title="Discard unsaved changes"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
          <div className="ml-auto flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => handleExport("pdf")} disabled={isPending || !!exporting}>
              <FileType className="h-3.5 w-3.5" />
              {exporting === "pdf" ? "Preparing…" : "PDF"}
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleExport("docx")} disabled={isPending || !!exporting}>
              <FileText className="h-3.5 w-3.5" />
              {exporting === "docx" ? "Preparing…" : "DOCX"}
            </Button>
          </div>
        </div>
        <div className="border-b border-line bg-slate-50 px-4 py-1.5 text-[12px] text-muted">
          Downloads: <span className="font-medium text-ink">{exportLabel}</span> ·{" "}
          {config.ayahLayout === "paragraphs" ? "by section" : "line by line"} — pick a surah or juz in
          the preview menu.
        </div>

        {status ? (
          <div
            className={cn(
              "flex items-center gap-2 px-4 py-2 text-[12.5px]",
              status.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700",
            )}
          >
            {status.ok ? <Check className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
            {status.message}
          </div>
        ) : null}

        {/* Tabs */}
        <div className="flex flex-wrap gap-1 border-b border-line px-3 py-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "rounded-md px-2.5 py-1.5 text-[12.5px] font-medium transition-colors",
                tab === t.id ? "bg-haiti-blue text-white" : "text-muted hover:bg-slate-100",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab body */}
        <div className="max-h-[calc(100vh-260px)] overflow-y-auto p-4">
          {tab === "metadata" ? <MetadataTab config={config} update={update} /> : null}
          {tab === "front" ? (
            <BlockListEditor
              label="Front matter"
              blocks={config.frontMatter}
              onChange={(b) => update("frontMatter", b)}
            />
          ) : null}
          {tab === "sections" ? (
            <SectionsTab config={config} update={update} content={content} />
          ) : null}
          {tab === "surahs" ? (
            <div className="space-y-3">
              <p className="text-[12.5px] text-muted">
                The “This Meccan/Medinian sûrah…” paragraph printed under each surah header (when
                enabled in Settings). Translate and edit these in the dedicated Intro Editor.
              </p>
              <Button asChild variant="outline" size="sm">
                <Link href="/intros">
                  <ScrollText className="h-3.5 w-3.5" /> Open Intro Editor
                </Link>
              </Button>
            </div>
          ) : null}
          {tab === "passages" ? (
            <div className="space-y-3">
              <p className="text-[12.5px] text-muted">
                Clear-Quran-style headings printed inside each surah (e.g. <em>Istwa Bèf la</em>).
                Manage them in the dedicated Section Editor — choose a surah, see every section&apos;s
                ayah range, and edit the Haitian Creole title in a roomier workspace.
              </p>
              <Button asChild variant="outline" size="sm">
                <Link href="/sections">
                  <ListTree className="h-3.5 w-3.5" /> Open Section Editor
                </Link>
              </Button>
            </div>
          ) : null}
          {tab === "back" ? (
            <BlockListEditor
              label="Back matter"
              blocks={config.backMatter}
              onChange={(b) => update("backMatter", b)}
            />
          ) : null}
          {tab === "settings" ? <SettingsTab config={config} update={update} content={content} /> : null}
        </div>
      </div>

      {/* ---------------- Preview panel ---------------- */}
      <div className="overflow-hidden rounded-xl border border-line bg-card shadow-card">
        <BookPreview
          config={config}
          content={content}
          onToggleArabic={(v) => update("includeArabic", v)}
          onLayoutChange={(v) => update("ayahLayout", v)}
          scope={scope}
          onScopeChange={setScope}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Small field helpers
// ---------------------------------------------------------------------------

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[12px] font-medium text-ink">{label}</span>
      {children}
    </label>
  );
}

type Updater = <K extends keyof BookConfig>(key: K, value: BookConfig[K]) => void;

// ---------------------------------------------------------------------------
// Metadata tab
// ---------------------------------------------------------------------------

function MetadataTab({ config, update }: { config: BookConfig; update: Updater }) {
  return (
    <div className="space-y-3">
      <Field label="Title">
        <Input value={config.title} onChange={(e) => update("title", e.target.value)} />
      </Field>
      <Field label="Subtitle">
        <Input value={config.subtitle} onChange={(e) => update("subtitle", e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Translator">
          <Input value={config.translator} onChange={(e) => update("translator", e.target.value)} />
        </Field>
        <Field label="Publisher">
          <Input value={config.publisher} onChange={(e) => update("publisher", e.target.value)} />
        </Field>
        <Field label="Edition">
          <Input value={config.edition} onChange={(e) => update("edition", e.target.value)} />
        </Field>
        <Field label="Year">
          <Input value={config.year} onChange={(e) => update("year", e.target.value)} />
        </Field>
        <Field label="ISBN">
          <Input value={config.isbn} onChange={(e) => update("isbn", e.target.value)} />
        </Field>
      </div>
      <Field label="Copyright notice">
        <Textarea
          value={config.copyright}
          onChange={(e) => update("copyright", e.target.value)}
          rows={3}
        />
      </Field>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Front / back matter block list editor
// ---------------------------------------------------------------------------

function BlockListEditor({
  label,
  blocks,
  onChange,
}: {
  label: string;
  blocks: FrontMatterBlock[];
  onChange: (blocks: FrontMatterBlock[]) => void;
}) {
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= blocks.length) return;
    const next = [...blocks];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const add = () => {
    onChange([
      ...blocks,
      { id: newId("blk"), kind: "custom", title: "New section", body: "" },
    ]);
  };
  const set = (i: number, patch: Partial<FrontMatterBlock>) => {
    const next = [...blocks];
    next[i] = { ...next[i], ...patch };
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <p className="text-[12.5px] text-muted">
        Editorial pages rendered {label === "Front matter" ? "before" : "after"} the Qur&apos;an
        text. Leave blank lines between paragraphs.
      </p>
      {blocks.map((b, i) => (
        <div key={b.id} className="rounded-lg border border-line p-3">
          <div className="mb-2 flex items-center gap-2">
            <select
              value={b.kind}
              onChange={(e) => set(i, { kind: e.target.value as FrontMatterKind })}
              className="h-8 rounded-md border border-line bg-white px-2 text-[12.5px]"
            >
              {(Object.keys(FRONT_MATTER_KIND_LABELS) as FrontMatterKind[]).map((k) => (
                <option key={k} value={k}>
                  {FRONT_MATTER_KIND_LABELS[k]}
                </option>
              ))}
            </select>
            <div className="ml-auto flex items-center gap-1">
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => move(i, -1)}>
                <ArrowUp className="h-3.5 w-3.5" />
              </Button>
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => move(i, 1)}>
                <ArrowDown className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7 text-haiti-red"
                onClick={() => onChange(blocks.filter((_, k) => k !== i))}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
          <Input
            className="mb-2"
            value={b.title}
            placeholder="Heading"
            onChange={(e) => set(i, { title: e.target.value })}
          />
          <Textarea
            rows={6}
            value={b.body}
            placeholder="Write the text here…"
            onChange={(e) => set(i, { body: e.target.value })}
          />
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={add}>
        <Plus className="h-3.5 w-3.5" /> Add page
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sections tab — scheme toggle + parts editor or juz intros
// ---------------------------------------------------------------------------

function SectionsTab({
  config,
  update,
  content,
}: {
  config: BookConfig;
  update: Updater;
  content: BookContent;
}) {
  const maxSurah = content.surahs.length || 114;

  const setPart = (i: number, patch: Partial<BookPart>) => {
    const next = [...config.parts];
    next[i] = { ...next[i], ...patch };
    update("parts", next);
  };
  const movePart = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= config.parts.length) return;
    const next = [...config.parts];
    [next[i], next[j]] = [next[j], next[i]];
    update("parts", next);
  };
  const addPart = () => {
    const n = config.parts.length + 1;
    update("parts", [
      ...config.parts,
      { id: newId("part"), label: `Pati ${n}`, title: "", intro: "", startSurah: 1, endSurah: 1 },
    ]);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <span className="text-[12px] font-medium text-ink">Section scheme:</span>
        <div className="inline-flex overflow-hidden rounded-md border border-line">
          {(["parts", "juz"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => update("sectionScheme", s)}
              className={cn(
                "px-3 py-1.5 text-[12.5px] font-medium",
                config.sectionScheme === s ? "bg-haiti-blue text-white" : "bg-white text-muted",
              )}
            >
              {s === "parts" ? "Editorial Parts" : "By Juz (30)"}
            </button>
          ))}
        </div>
      </div>

      {config.sectionScheme === "parts" ? (
        <div className="space-y-3">
          <p className="text-[12.5px] text-muted">
            Each Part inserts a divider page before its starting surah. Surahs not covered by any
            Part simply flow in order.
          </p>
          {config.parts.map((p, i) => (
            <div key={p.id} className="rounded-lg border border-line p-3">
              <div className="mb-2 flex items-center gap-2">
                <Input
                  className="h-8 w-28"
                  value={p.label}
                  placeholder="Pati 1"
                  onChange={(e) => setPart(i, { label: e.target.value })}
                />
                <Input
                  className="h-8"
                  value={p.title}
                  placeholder="Section title"
                  onChange={(e) => setPart(i, { title: e.target.value })}
                />
                <div className="ml-auto flex items-center gap-1">
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => movePart(i, -1)}>
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => movePart(i, 1)}>
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-haiti-red"
                    onClick={() => update("parts", config.parts.filter((_, k) => k !== i))}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <div className="mb-2 flex items-center gap-2 text-[12px] text-muted">
                <span>Surahs</span>
                <Input
                  type="number"
                  min={1}
                  max={maxSurah}
                  className="h-8 w-20"
                  value={p.startSurah}
                  onChange={(e) => setPart(i, { startSurah: Number(e.target.value) })}
                />
                <span>to</span>
                <Input
                  type="number"
                  min={1}
                  max={maxSurah}
                  className="h-8 w-20"
                  value={p.endSurah}
                  onChange={(e) => setPart(i, { endSurah: Number(e.target.value) })}
                />
              </div>
              <Textarea
                rows={3}
                value={p.intro}
                placeholder="Intro shown on the part-divider page…"
                onChange={(e) => setPart(i, { intro: e.target.value })}
              />
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={addPart}>
            <Plus className="h-3.5 w-3.5" /> Add part
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-[12.5px] text-muted">
            A divider appears at the start of each Juz. Add an optional intro per Juz.
          </p>
          {Array.from({ length: 30 }, (_, k) => k + 1).map((j) => (
            <div key={j} className="rounded-lg border border-line p-3">
              <div className="mb-1 text-[12.5px] font-semibold text-ink">
                Juz {j} — {JUZ_NAMES[j]}
              </div>
              <Textarea
                rows={2}
                value={config.juzIntros[String(j)] ?? ""}
                placeholder="Optional intro for this Juz…"
                onChange={(e) =>
                  update("juzIntros", { ...config.juzIntros, [String(j)]: e.target.value })
                }
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Settings tab — content source, toggles, TOC
// ---------------------------------------------------------------------------

function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <label className="flex items-start justify-between gap-3 rounded-lg border border-line p-3">
      <div>
        <div className="text-[13px] font-medium text-ink">{label}</div>
        {hint ? <div className="text-[12px] text-muted">{hint}</div> : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors",
          checked ? "bg-haiti-blue" : "bg-slate-300",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
            checked ? "left-[22px]" : "left-0.5",
          )}
        />
      </button>
    </label>
  );
}

function SettingsTab({
  config,
  update,
  content,
}: {
  config: BookConfig;
  update: Updater;
  content: BookContent;
}) {
  return (
    <div className="space-y-3">
      <Field label="Content source">
        <div className="inline-flex w-full overflow-hidden rounded-md border border-line">
          {(["current", "approved"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => update("contentSource", s)}
              className={cn(
                "flex-1 px-3 py-2 text-[12.5px] font-medium",
                config.contentSource === s ? "bg-haiti-blue text-white" : "bg-white text-muted",
              )}
            >
              {s === "current" ? "All current text" : "Approved / locked only"}
            </button>
          ))}
        </div>
        <p className="mt-1 text-[12px] text-muted">
          {config.contentSource === "current"
            ? `Includes drafts and in-review text — ${content.translatedCount} ayahs translated so far.`
            : `Only approved/locked ayahs — ${content.approvedCount} ayahs ready for publication.`}
        </p>
      </Field>

      <Toggle
        label="Show Arabic text"
        hint="Print the Arabic source above each verse."
        checked={config.includeArabic}
        onChange={(v) => update("includeArabic", v)}
      />
      <Field label="Verse layout">
        <div className="inline-flex w-full overflow-hidden rounded-md border border-line">
          {(["lines", "paragraphs"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => update("ayahLayout", v)}
              className={cn(
                "flex-1 px-3 py-2 text-[12.5px] font-medium",
                config.ayahLayout === v ? "bg-haiti-blue text-white" : "bg-white text-muted",
              )}
            >
              {v === "lines" ? "Line by line" : "Section by section"}
            </button>
          ))}
        </div>
        <p className="mt-1 text-[12px] text-muted">
          {config.ayahLayout === "lines"
            ? "One verse per line."
            : "Each passage section prints as one paragraph with verse numbers inline. Al-Fatiha stays line by line."}
        </p>
      </Field>

      <Toggle
        label="Show Bismillah"
        hint="Bismillah heading on every surah except 1 & 9."
        checked={config.includeBismillah}
        onChange={(v) => update("includeBismillah", v)}
      />
      <Toggle
        label="Show surah intros"
        hint="Print per-surah editorial intros under each header."
        checked={config.includeSurahIntros}
        onChange={(v) => update("includeSurahIntros", v)}
      />
      <Toggle
        label="Table of contents"
        hint="Auto-generated from sections and surahs."
        checked={config.tocEnabled}
        onChange={(v) => update("tocEnabled", v)}
      />
      {config.tocEnabled ? (
        <Field label="Table of contents title">
          <Input value={config.tocTitle} onChange={(e) => update("tocTitle", e.target.value)} />
        </Field>
      ) : null}

      <div className="mt-2 rounded-lg bg-slate-50 p-3 text-[12px] text-muted">
        <div className="mb-1 flex items-center gap-1.5 font-medium text-ink">
          <BookOpenCheck className="h-3.5 w-3.5" /> Book at a glance
        </div>
        <div>{content.surahs.length} surahs · {content.totalAyahs} ayahs total</div>
        <div>{content.translatedCount} translated · {content.approvedCount} approved</div>
      </div>
    </div>
  );
}
