"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Filter, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatusBadge, type Status } from "@/components/shared/status-badge";
import type { ReviewQueueRow } from "@/lib/db/review";
import { cn } from "@/lib/utils";
import { useT } from "@/components/i18n/i18n-provider";

const priTone = { High: "red", Medium: "amber", Low: "gray" } as const;
const priKey = { High: "rq.priority.high", Medium: "rq.priority.medium", Low: "rq.priority.low" } as const;

const tabs: { id: "all" | Status | "approved_pending_lock"; labelKey: string }[] = [
  { id: "all", labelKey: "rq.tab.all" },
  { id: "awaiting_review", labelKey: "rq.tab.awaiting" },
  { id: "needs_revision", labelKey: "rq.tab.revision" },
  { id: "needs_discussion", labelKey: "rq.tab.discussion" },
  { id: "approved_pending_lock", labelKey: "rq.tab.pendingLock" },
];

function matchesTab(row: ReviewQueueRow, tab: (typeof tabs)[number]["id"]) {
  if (tab === "all") return true;
  if (tab === "awaiting_review") return row.status === "awaiting_review" || row.status === "in_review";
  return row.status === tab;
}

export function ReviewQueueClient({ rows }: { rows: ReviewQueueRow[] }) {
  const t = useT();
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]["id"]>("all");
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState<"all" | ReviewQueueRow["priority"]>("all");

  const counts = useMemo(
    () => Object.fromEntries(tabs.map((tab) => [tab.id, rows.filter((row) => matchesTab(row, tab.id)).length])),
    [rows],
  ) as Record<(typeof tabs)[number]["id"], number>;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesQuery =
        q.length === 0 ||
        row.surah.toLowerCase().includes(q) ||
        row.segment.toLowerCase().includes(q) ||
        row.preview.toLowerCase().includes(q);
      const matchesPriority = priority === "all" || row.priority === priority;
      return matchesTab(row, activeTab) && matchesQuery && matchesPriority;
    });
  }, [activeTab, priority, query, rows]);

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
              className="h-8 w-48 rounded-md border border-line bg-white pl-8 pr-2 text-[12.5px] text-ink focus:outline-none focus:ring-2 focus:ring-ring/40"
            />
          </div>
          <label className="sr-only" htmlFor="queue-priority">Filter priority</label>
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
              <th className="text-left font-medium px-2 py-2.5">{t("rq.col.priority")}</th>
              <th className="text-left font-medium px-2 py-2.5">{t("rq.col.surahAyah")}</th>
              <th className="text-left font-medium px-2 py-2.5">{t("rq.col.segment")}</th>
              <th className="text-left font-medium px-2 py-2.5">{t("rq.col.preview")}</th>
              <th className="text-left font-medium px-2 py-2.5">{t("rq.col.status")}</th>
              <th className="text-right font-medium px-5 py-2.5">{t("rq.col.lastUpdated")}</th>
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
