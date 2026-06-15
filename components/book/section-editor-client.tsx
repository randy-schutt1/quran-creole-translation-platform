"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import {
  Save,
  Plus,
  Trash2,
  RotateCcw,
  Check,
  CheckCircle2,
  Clock,
  AlertCircle,
  Search,
  ListTree,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { saveBookConfigAction } from "@/lib/actions/book";
import {
  effectiveSections,
  hasSeedSections,
  isSectionApproved,
  sectionApprovalKey,
  seedSections,
  type BookConfig,
  type PassageSection,
} from "@/lib/book/types";

type SurahLite = {
  number: number;
  nameTransliteration: string;
  nameEnglish: string;
  ayahCount: number;
};

function newId(prefix: string): string {
  const rand = Math.floor(Math.random() * 1e6).toString(36);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function SectionEditorClient({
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
  const rows = effectiveSections(config, selected);
  const hasOverride = config.passages[surahStr] !== undefined;
  const seedAvail = hasSeedSections(selected);
  const current = surahs.find((s) => s.number === selected);

  const writeRows = (next: PassageSection[]) =>
    setConfig((c) => ({ ...c, passages: { ...c.passages, [surahStr]: next } }));
  const setRow = (i: number, patch: Partial<PassageSection>) =>
    writeRows(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  const addRow = () =>
    writeRows([
      ...rows,
      { id: newId("sec"), start: rows.length ? rows[rows.length - 1].end + 1 : 1, end: rows.length ? rows[rows.length - 1].end + 1 : 1, title: "" },
    ]);

  // --- Approval ---
  const setApproval = (surah: number, start: number, approved: boolean) =>
    setConfig((c) => {
      const next = { ...c.sectionApprovals };
      const key = sectionApprovalKey(surah, start);
      if (approved) next[key] = true;
      else delete next[key];
      return { ...c, sectionApprovals: next };
    });
  const setManyApprovals = (surah: number, starts: number[], approved: boolean) =>
    setConfig((c) => {
      const next = { ...c.sectionApprovals };
      for (const start of starts) {
        const key = sectionApprovalKey(surah, start);
        if (approved) next[key] = true;
        else delete next[key];
      }
      return { ...c, sectionApprovals: next };
    });

  // Overall approval stats across every surah's sections.
  const stats = useMemo(() => {
    let total = 0;
    let approved = 0;
    for (const s of surahs) {
      for (const sec of effectiveSections(config, s.number)) {
        total += 1;
        if (isSectionApproved(config, s.number, sec.start)) approved += 1;
      }
    }
    const pct = total ? Math.round((approved / total) * 100) : 0;
    return { total, approved, pct };
  }, [surahs, config]);

  const approvedHere = rows.filter((s) => isSectionApproved(config, selected, s.start)).length;
  const allApprovedHere = rows.length > 0 && approvedHere === rows.length;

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
          <ListTree className="h-4 w-4 text-haiti-blue" /> Section titles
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
              const secs = effectiveSections(config, s.number);
              const appr = secs.filter((sec) => isSectionApproved(config, s.number, sec.start)).length;
              const dot =
                secs.length === 0
                  ? "bg-slate-200"
                  : appr === 0
                    ? "bg-slate-300"
                    : appr === secs.length
                      ? "bg-emerald-500"
                      : "bg-amber-400";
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
                    <span className={cn("h-2 w-2 shrink-0 rounded-full", dot)} />
                    <span className="w-6 shrink-0 tabular-nums opacity-70">{s.number}</span>
                    <span className="truncate">{s.nameTransliteration}</span>
                    <span
                      className={cn(
                        "ml-auto shrink-0 text-[11px]",
                        selected === s.number ? "text-white/80" : "text-muted",
                      )}
                    >
                      {secs.length ? `${appr}/${secs.length}` : "—"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Sections for selected surah */}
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
                {rows.length} section{rows.length === 1 ? "" : "s"} · {approvedHere}/{rows.length} approved
                {hasOverride ? " · edited" : seedAvail ? " · from Clear Quran" : ""}
              </p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              {rows.length > 0 ? (
                <Button
                  size="sm"
                  variant={allApprovedHere ? "outline" : "approve"}
                  onClick={() =>
                    setManyApprovals(selected, rows.map((r) => r.start), !allApprovedHere)
                  }
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {allApprovedHere ? "Revoke all" : "Approve all"}
                </Button>
              ) : null}
              {seedAvail ? (
                <Button size="sm" variant="outline" onClick={() => writeRows(seedSections(selected))}>
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </Button>
              ) : null}
              <Button size="sm" variant="outline" onClick={addRow}>
                <Plus className="h-3.5 w-3.5" /> Add
              </Button>
            </div>
          </div>

          <div className="max-h-[calc(100vh-300px)] overflow-y-auto">
            {rows.length === 0 ? (
              <p className="p-6 text-center text-[13px] italic text-muted">
                No sections for this surah yet. Use <strong>Add</strong> to create one
                {seedAvail ? " or “Reset to Clear Quran” to load the seeded set" : ""}.
              </p>
            ) : (
              <table className="w-full border-collapse text-[13px]">
                <thead className="sticky top-0 bg-slate-50 text-[11px] uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold">Ayahs</th>
                    <th className="px-3 py-2 text-left font-semibold">Haitian Creole title</th>
                    <th className="px-3 py-2 text-left font-semibold">English (Clear Quran)</th>
                    <th className="px-3 py-2 text-left font-semibold">Review</th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((sec, i) => {
                    const translated = sec.title.trim() && sec.title !== sec.titleEn;
                    const approved = isSectionApproved(config, selected, sec.start);
                    return (
                      <tr key={sec.id} className="border-t border-line/70 align-top hover:bg-slate-50/60">
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-1">
                            <Input
                              type="number"
                              min={1}
                              className="h-8 w-14 px-1.5 text-center"
                              value={sec.start}
                              onChange={(e) => setRow(i, { start: Number(e.target.value) })}
                            />
                            <span className="text-muted">–</span>
                            <Input
                              type="number"
                              min={1}
                              className="h-8 w-14 px-1.5 text-center"
                              value={sec.end}
                              onChange={(e) => setRow(i, { end: Number(e.target.value) })}
                            />
                          </div>
                        </td>
                        <td className="px-3 py-2">
                          <Input
                            value={sec.title}
                            placeholder="Tit seksyon an (Kreyòl)…"
                            className={cn("h-8", !translated && "border-amber-200 bg-amber-50/40")}
                            onChange={(e) => setRow(i, { title: e.target.value })}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <span className="text-[12.5px] text-muted">{sec.titleEn || "—"}</span>
                        </td>
                        <td className="px-3 py-2">
                          <button
                            type="button"
                            onClick={() => setApproval(selected, sec.start, !approved)}
                            title={approved ? "Approved — click to revoke" : "Approve this section"}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-colors",
                              approved
                                ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                                : "bg-amber-50 text-amber-700 ring-1 ring-amber-200 hover:bg-amber-100",
                            )}
                          >
                            {approved ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" /> Approved
                              </>
                            ) : (
                              <>
                                <Clock className="h-3.5 w-3.5" /> Awaiting
                              </>
                            )}
                          </button>
                        </td>
                        <td className="px-2 py-2">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-haiti-red"
                            onClick={() => writeRows(rows.filter((_, k) => k !== i))}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
