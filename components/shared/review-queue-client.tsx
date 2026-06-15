"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Filter, Search, ArrowUp, ArrowDown, ChevronsUpDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatusBadge, type Status } from "@/components/shared/status-badge";
import type { ReviewQueueRow } from "@/lib/db/review";
import { cn } from "@/lib/utils";
import { useT } from "@/components/i18n/i18n-provider";

const priTone = { High: "red", Medium: "amber", Low: "gray" } as const;
const priKey = { High: "rq.priority.high", Medium: "rq.priority.medium", Low: "rq.priority.low" } as const;
const priRank = { High: 3, Medium: 2, Low: 1 } as const;

const tabs: { id: "all" | Status | "approved_pending_lock"; labelKey: string }[] = [
  { id: "all", labelKey: "rq.tab.all" },
  { id: "awaiting_review", labelKey: "rq.tab.awaiting" },
  { id: "needs_revision", labelKey: "rq.tab.revision" },
  { id: "needs_discussion", labelKey: "rq.tab.discussion" },
  { id: "approved_pending_lock", labelKey: "rq.tab.pendingLock" },
];

// Columns that can be sorted by clicking their header.
type SortKey = "priority" | "surah" | "alpha" | "segment" | "status" | "updated" | null;
type SortDir = "asc" | "desc";

function matchesTab(row: ReviewQueueRow, tab: (typeof tabs)[number]["id"]) {
  if (tab === "all") return true;
  if (tab === "awaiting_review") return row.status === "awaiting_review" || row.status === "in_review";
  return row.status === tab;
}

function surahName(row: ReviewQueueRow): string {
  return row.surah.replace(/\s+\d+:\d+.*$/, "").trim();
}
function segmentNum(row: ReviewQueueRow): number {
  const m = row.segment.match(/\d+/);
  return m ? Number(m[0]) : 0;
}

function compare(a: ReviewQueueRow, b: ReviewQueueRow, key: Exclude<SortKey, null>): number {
  switch (key) {
    case "priority":
      return priRank[a.priority] - priRank[b.priority];
    case "surah":
      return a.surahNumber - b.surahNumber || a.ayahNumber - b.ayahNumber;
    case "alpha":
      return surahName(a).localeCompare(surahName(b)) || a.surahNumber - b.surahNumber || a.ayahNumber - b.ayahNumber;
    case "segment":
      return segmentNum(a) - segmentNum(b);
    case "status":
      return a.status.localeCompare(b.status);
    case "updated":
      return String(a.lastUpdated).localeCompare(String(b.lastUpdated));
  }
}

export function ReviewQueueClient({ rows }: { rows: ReviewQueueRow[] }) {
  const t = useT();
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]["id"]>("all");
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState<"all" | ReviewQueueRow["priority"]>("all");
  const [surahFilter, setSurahFilter] = useState<"all" | number>("all");
  const [sortKey, setSortKey] = useState<SortKey>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const counts = useMemo(
    () => Object.fromEntries(tabs.map((tab) => [tab.id, rows.filter((row) => matchesTab(row, tab.id)).length])),
    [rows],
  ) as Record<(typeof tabs)[number]["id"], number>;

  // Distinct surahs present in the queue, for the surah filter dropdown.
  const surahOptions = useMemo(() => {
    const map = new Map<number, string>();
    for (const r of rows) if (r.surahNumber) map.set(r.surahNumber, surahName(r));
    return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([num, name]) => ({ num, name }));
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const result = rows.filter((row) => {
      const matchesQuery =
        q.length === 0 ||
        row.surah.toLowerCase().includes(q) ||
        row.segment.toLowerCase().includes(q) ||
        row.preview.toLowerCase().includes(q);
      const matchesPriority = priority === "all" || row.priority === priority;
      const matchesSurah = surahFilter === "all" || row.surahNumber === surahFilter;
      return matchesTab(row, activeTab) && matchesQuery && matchesPriority && matchesSurah;
    });
    if (sortKey) {
      result.sort((a, b) => {
        const c = compare(a, b, sortKey);
        return sortDir === "asc" ? c : -c;
      });
    }
    return result;
  }, [activeTab, priority, surahFilter, query, rows, sortKey, sortDir]);

  // Click a header to sort by it; click again to flip direction.
  function toggleSort(key: Exclude<SortKey, null>) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  function SortableTh({
    label,
    sortAs,
    className,
  }: {
    label: string;
    sortAs: Exclude<SortKey, null>;
    className?: string;
  }) {
    const active = sortKey === sortAs;
    return (
      <th className={cn("font-medium px-2 py-2.5", className)}>
        <button
          type="button"
          onClick={() => toggleSort(sortAs)}
          className={cn(
            "inline-flex items-center gap-1 uppercase tracking-wider transition-colors hover:text-ink",
            active ? "text-ink" : "text-slate-600",
          )}
        >
          {label}
          {active ? (
            sortDir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
          ) : (
            <ChevronsUpDown className="h-3 w-3 opacity-40" />
          )}
        </button>
      </th>
    );
  }

  // Map the sort dropdown presets onto (key, dir).
  const sortValue = sortKey ? `${sortKey}:${sortDir}` : "default";
  function applySortPreset(value: string) {
    if (value === "default") {
      setSortKey(null);
      return;
    }
    const [key, dir] = value.split(":") as [Exclude<SortKey, null>, SortDir];
    setSortKey(key);
    setSortDir(dir);
  }

  return (
    <div className="bg-card rounded-xl border border-line shadow-card overflow-hidden">
      <div className="bg-haiti-navy px-5 py-4 text-white">
        <div className="text-[12px] uppercase tracking-wider text-white/60">{t("rq.workbench")}</div>
        <div className="mt-1 text-[16px] font-semibold">{t("rq.workbenchSub")}</div>
      </div>
      <div className="flex flex-wrap items-center gap-1 px-3 pt-2 border-b border-line/70">
        {tabs.map((tab) => (
          <button
            type="button"
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "px-3 h-9 text-[12.5px] rounded-md inline-flex items-center gap-1.5",
              activeTab === tab.id ? "bg-haiti-blue text-white" : "text-muted hover:bg-slate-50",
            )}
            aria-pressed={activeTab === tab.id}
          >
            {t(tab.labelKey)}
            <span
              className={cn(
                "tabular-nums text-[10.5px] px-1.5 rounded-full",
                activeTab === tab.id ? "bg-white/20 text-white" : "bg-slate-100 text-muted",
              )}
            >
              {counts[tab.id]}
            </span>
          </button>
        ))}
        <div className="ml-auto mb-2 flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("rq.searchPlaceholder")}
              className="h-8 w-44 rounded-md border border-line bg-white pl-8 pr-2 text-[12.5px] text-ink focus:outline-none focus:ring-2 focus:ring-ring/40"
            />
          </div>
          {/* Filter by surah */}
          <label className="sr-only" htmlFor="queue-surah">{t("rq.allSurahs")}</label>
          <select
            id="queue-surah"
            value={surahFilter}
            onChange={(e) => setSurahFilter(e.target.value === "all" ? "all" : Number(e.target.value))}
            className="h-8 max-w-[180px] rounded-md border border-line bg-white px-2 text-[12.5px] text-ink focus:outline-none focus:ring-2 focus:ring-ring/40"
          >
            <option value="all">{t("rq.allSurahs")}</option>
            {surahOptions.map((s) => (
              <option key={s.num} value={s.num}>
                {s.num}. {s.name}
              </option>
            ))}
          </select>
          {/* Sort preset */}
          <label className="sr-only" htmlFor="queue-sort">{t("rq.sortBy")}</label>
          <select
            id="queue-sort"
            value={sortValue}
            onChange={(e) => applySortPreset(e.target.value)}
            className="h-8 rounded-md border border-line bg-white px-2 text-[12.5px] text-ink focus:outline-none focus:ring-2 focus:ring-ring/40"
          >
            <option value="default">{t("rq.sort.default")}</option>
            <option value="surah:asc">{t("rq.sort.surah")}</option>
            <option value="alpha:asc">{t("rq.sort.alpha")}</option>
            <option value="priority:desc">{t("rq.sort.priority")}</option>
            <option value="updated:desc">{t("rq.sort.recent")}</option>
          </select>
          <label className="sr-only" htmlFor="queue-priority">{t("rq.allPriorities")}</label>
          <select
            id="queue-priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as typeof priority)}
            className="h-8 rounded-md border border-line bg-white px-2 text-[12.5px] text-ink focus:outline-none focus:ring-2 focus:ring-ring/40"
          >
            <option value="all">{t("rq.allPriorities")}</option>
            <option value="High">{t("rq.priority.high")}</option>
            <option value="Medium">{t("rq.priority.medium")}</option>
            <option value="Low">{t("rq.priority.low")}</option>
          </select>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setActiveTab("all");
              setQuery("");
              setPriority("all");
              setSurahFilter("all");
              setSortKey(null);
              setSortDir("asc");
            }}
          >
            <Filter className="h-3.5 w-3.5" /> {t("rq.reset")}
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-[11.5px] uppercase tracking-wider text-slate-600">
            <tr>
              <th className="text-left font-medium px-5 py-2.5">{t("rq.col.action")}</th>
              <SortableTh className="text-left" label={t("rq.col.priority")} sortAs="priority" />
              <SortableTh className="text-left" label={t("rq.col.surahAyah")} sortAs="surah" />
              <SortableTh className="text-left" label={t("rq.col.segment")} sortAs="segment" />
              <th className="text-left font-medium px-2 py-2.5">{t("rq.col.preview")}</th>
              <SortableTh className="text-left" label={t("rq.col.status")} sortAs="status" />
              <SortableTh className="text-right" label={t("rq.col.lastUpdated")} sortAs="updated" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line/80">
            {filtered.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50/60">
                <td className="px-5 py-3">
                  <Button asChild size="sm">
                    <Link
                      href={`/surahs/${r.surahNumber || 1}${r.ayahNumber ? `?ayah=${r.ayahNumber}&from=queue` : "?from=queue"}`}
                    >
                      {t("rq.reviewNow")}
                    </Link>
                  </Button>
                </td>
                <td className="px-2 py-3">
                  <Badge tone={priTone[r.priority]} variant="solid">{t(priKey[r.priority])}</Badge>
                </td>
                <td className="px-2 py-3 font-medium text-ink">{r.surah}</td>
                <td className="px-2 py-3 text-muted">{r.segment}</td>
                <td className="px-2 py-3 text-ink/90 max-w-[360px] truncate">{r.preview}</td>
                <td className="px-2 py-3"><StatusBadge status={r.status} /></td>
                <td className="px-5 py-3 text-right text-[12px] text-muted">{r.lastUpdated}</td>
              </tr>
            ))}
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-8 text-center text-sm text-muted">
                  {t("rq.noMatch")}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between px-5 py-3 border-t border-line/70 text-[12.5px] text-muted">
        <span>{t("rq.showing", { shown: filtered.length, total: rows.length })}</span>
        <span className="text-[11.5px]">{t("rq.filtersInstant")}</span>
      </div>
    </div>
  );
}
