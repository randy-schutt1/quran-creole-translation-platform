"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import {
  Save,
  RotateCcw,
  Check,
  CheckCircle2,
  Clock,
  AlertCircle,
  Search,
  BookText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { saveBookConfigAction } from "@/lib/actions/book";
import { isIntroApproved, seedIntro, type BookConfig } from "@/lib/book/types";

type SurahLite = {
  number: number;
  nameTransliteration: string;
  nameEnglish: string;
  revelationPlace: string | null;
  ayahCount: number;
};

/** Current HT text for editing: override if set, else the seed translation. */
function currentText(config: BookConfig, n: number): string {
  const override = config.surahIntros[String(n)];
  if (override !== undefined) return override;
  return seedIntro(n)?.ht ?? "";
}

export function IntroEditorClient({
  initialConfig,
  surahs,
}: {
  initialConfig: BookConfig;
  surahs: SurahLite[];
}) {
  const [config, setConfig] = useState<BookConfig>(initialConfig);
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(initialConfig));
  const [selected, setSelected] = useState<number>(surahs[0]?.number ?? 1);
  const [query, setQuery] = useState("");
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);

  const dirty = useMemo(() => JSON.stringify(config) !== savedSnapshot, [config, savedSnapshot]);

  const save = useCallback(() => {
    startTransition(async () => {
      const res = await saveBookConfigAction(config);
      setStatus(res);
      if (res.ok) setSavedSnapshot(JSON.stringify(config));
    });
  }, [config]);

  const surahStr = String(selected);
  const seed = seedIntro(selected);
  const current = surahs.find((s) => s.number === selected);
  const value = currentText(config, selected);

  const setValue = (v: string) =>
    setConfig((c) => ({ ...c, surahIntros: { ...c.surahIntros, [surahStr]: v } }));
  const resetToSeed = () =>
    setConfig((c) => {
      const next = { ...c.surahIntros };
      delete next[surahStr];
      return { ...c, surahIntros: next };
    });
  const setApproval = (surah: number, approved: boolean) =>
    setConfig((c) => {
      const next = { ...c.introApprovals };
      if (approved) next[String(surah)] = true;
      else delete next[String(surah)];
      return { ...c, introApprovals: next };
    });

  const approved = isIntroApproved(config, selected);
  const stats = useMemo(() => {
    const a = surahs.filter((s) => isIntroApproved(config, s.number)).length;
    return { approved: a, total: surahs.length, pct: surahs.length ? Math.round((a / surahs.length) * 100) : 0 };
  }, [surahs, config]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return surahs;
    return surahs.filter(
      (s) =>
        String(s.number) === q ||
        s.nameTransliteration.toLowerCase().includes(q) ||
        s.nameEnglish.toLowerCase().includes(q),
    );
  }, [surahs, query]);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-card px-4 py-3 shadow-card">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
          <BookText className="h-4 w-4 text-haiti-blue" /> Surah introductions
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[12px] font-medium text-emerald-800">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {stats.approved}/{stats.total} approved · {stats.pct}%
        </span>
        <div className="hidden h-1.5 w-28 overflow-hidden rounded-full bg-slate-200 sm:block">
          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${stats.pct}%` }} />
        </div>
        <Button className="ml-auto" size="sm" onClick={save} disabled={isPending || !dirty}>
          <Save className="h-3.5 w-3.5" />
          {isPending ? "Saving…" : dirty ? "Save changes" : "Saved"}
        </Button>
        {dirty ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setConfig(JSON.parse(savedSnapshot));
              setStatus(null);
            }}
            disabled={isPending}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Discard
          </Button>
        ) : null}
      </div>

      {status ? (
        <div
          className={cn(
            "flex items-center gap-2 rounded-lg px-4 py-2 text-[13px]",
            status.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700",
          )}
        >
          {status.ok ? <Check className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          {status.message}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_1fr]">
        {/* Surah list */}
        <div className="rounded-xl border border-line bg-card shadow-card">
          <div className="border-b border-line p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search surah…"
                className="h-8 pl-8 text-[13px]"
              />
            </div>
          </div>
          <ul className="max-h-[calc(100vh-300px)] overflow-y-auto p-2">
            {filtered.map((s) => {
              const ok = isIntroApproved(config, s.number);
              return (
                <li key={s.number}>
                  <button
                    type="button"
                    onClick={() => setSelected(s.number)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[13px] transition-colors",
                      selected === s.number ? "bg-haiti-blue text-white" : "hover:bg-slate-100",
                    )}
                  >
                    <span
                      className={cn("h-2 w-2 shrink-0 rounded-full", ok ? "bg-emerald-500" : "bg-amber-400")}
                    />
                    <span className="w-6 shrink-0 tabular-nums opacity-70">{s.number}</span>
                    <span className="truncate">{s.nameTransliteration}</span>
                    {ok ? (
                      <CheckCircle2
                        className={cn(
                          "ml-auto h-3.5 w-3.5 shrink-0",
                          selected === s.number ? "text-white/90" : "text-emerald-500",
                        )}
                      />
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Editor for selected surah */}
        <div className="rounded-xl border border-line bg-card shadow-card">
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-ink">
                {selected}. {current?.nameTransliteration}
                {current?.nameEnglish ? (
                  <span className="ml-2 font-normal italic text-muted">{current.nameEnglish}</span>
                ) : null}
              </h2>
              <p className="text-[12px] text-muted">
                {current?.revelationPlace ? `${current.revelationPlace} · ` : ""}
                {current?.ayahCount ? `${current.ayahCount} ayahs` : ""}
              </p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium",
                  approved
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
                )}
              >
                {approved ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                {approved ? "Approved" : "Awaiting review"}
              </span>
              {config.surahIntros[surahStr] !== undefined && seed ? (
                <Button size="sm" variant="outline" onClick={resetToSeed}>
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </Button>
              ) : null}
              <Button
                size="sm"
                variant={approved ? "outline" : "approve"}
                onClick={() => setApproval(selected, !approved)}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {approved ? "Revoke approval" : "Approve"}
              </Button>
            </div>
          </div>

          <div className="space-y-3 p-4">
            <label className="block">
              <span className="mb-1 block text-[12px] font-medium text-ink">
                Haitian Creole introduction
              </span>
              <Textarea
                rows={12}
                value={value}
                placeholder="Tradui entwodiksyon sourat la an Kreyòl…"
                onChange={(e) => setValue(e.target.value)}
                className="leading-relaxed"
              />
            </label>

            {seed?.en ? (
              <div className="rounded-lg border border-line bg-slate-50/70 p-3">
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
                  English (Clear Quran) — reference
                </div>
                <p className="text-[13px] leading-relaxed text-[#4a4640]">{seed.en}</p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
