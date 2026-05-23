"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, Grid3x3, Search, Table as TableIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { StatusBadge, type Status } from "@/components/shared/status-badge";
import type { Surah } from "@/lib/db";
import { cn } from "@/lib/utils";

const statusOptions: { value: "all" | Status; label: string }[] = [
  { value: "all", label: "All Statuses" },
  { value: "approved", label: "Approved" },
  { value: "in_review", label: "In Review" },
  { value: "ai_drafted", label: "AI Drafted" },
  { value: "needs_revision", label: "Needs Revision" },
  { value: "not_started", label: "Not Started" },
];

function SurahCard({ s }: { s: Surah }) {
  return (
    <div className="bg-card rounded-xl border border-line shadow-card overflow-hidden hover:shadow-pop transition-shadow">
      <div className="h-1.5 bg-haiti-blue" />
      <div className="p-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-md bg-haiti-blue/10 text-haiti-blue grid place-items-center text-[12px] font-semibold tabular-nums ring-1 ring-blue-100">
            {s.number}
          </div>
          <StatusBadge status={s.status} />
        </div>
        <span className="text-[11px] text-muted">{s.revelation}</span>
      </div>
      <div className="mt-3">
        <div className="arabic text-2xl text-ink leading-tight" lang="ar">{s.arabic}</div>
        <div className="text-[14px] font-semibold text-ink mt-1">{s.transliteration}</div>
        <div className="text-[12px] text-muted">{s.english} · {s.ayahs} ayahs</div>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <Progress value={s.progress} className="h-1.5" />
        <span className="text-[11.5px] tabular-nums text-muted">{s.progress}%</span>
      </div>
      <div className="mt-4">
        <Button asChild size="sm" className="w-full">
          <Link href={`/surahs/${s.id}`}>Open Surah</Link>
        </Button>
      </div>
      </div>
    </div>
  );
}

export function SurahLibraryClient({ surahs, initialQuery = "" }: { surahs: Surah[]; initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState<"all" | Status>("all");
  const [revelation, setRevelation] = useState<"all" | Surah["revelation"]>("all");
  const [sort, setSort] = useState<"number" | "progress" | "name">("number");
  const [view, setView] = useState<"grid" | "table">("grid");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...surahs]
      .filter((s) => {
        const matchesQuery =
          q.length === 0 ||
          String(s.number).includes(q) ||
          s.transliteration.toLowerCase().includes(q) ||
          s.english.toLowerCase().includes(q) ||
          s.arabic.includes(query.trim());
        const matchesStatus = status === "all" || s.status === status;
        const matchesRevelation = revelation === "all" || s.revelation === revelation;
        return matchesQuery && matchesStatus && matchesRevelation;
      })
      .sort((a, b) => {
        if (sort === "progress") return b.progress - a.progress || a.number - b.number;
        if (sort === "name") return a.transliteration.localeCompare(b.transliteration);
        return a.number - b.number;
      });
  }, [query, revelation, sort, status, surahs]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 bg-card rounded-xl border border-line shadow-card p-3">
        <div className="relative min-w-[220px] flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search surah name, Arabic, or number..."
            className="h-9 w-full rounded-md border border-line bg-white pl-9 pr-3 text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-ring/40"
          />
        </div>

        <label className="sr-only" htmlFor="surah-sort">Sort surahs</label>
        <select
          id="surah-sort"
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
          className="h-9 rounded-md border border-line bg-white px-3 text-[12.5px] text-ink focus:outline-none focus:ring-2 focus:ring-ring/40"
        >
          <option value="number">Sort: Surah Number</option>
          <option value="name">Sort: Name</option>
          <option value="progress">Sort: Progress</option>
        </select>

        <label className="sr-only" htmlFor="surah-status">Filter by status</label>
        <select
          id="surah-status"
          value={status}
          onChange={(e) => setStatus(e.target.value as typeof status)}
          className="h-9 rounded-md border border-line bg-white px-3 text-[12.5px] text-ink focus:outline-none focus:ring-2 focus:ring-ring/40"
        >
          {statusOptions.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>

        <label className="sr-only" htmlFor="surah-revelation">Filter by revelation place</label>
        <select
          id="surah-revelation"
          value={revelation}
          onChange={(e) => setRevelation(e.target.value as typeof revelation)}
          className="h-9 rounded-md border border-line bg-white px-3 text-[12.5px] text-ink focus:outline-none focus:ring-2 focus:ring-ring/40"
        >
          <option value="all">Revelation: All</option>
          <option value="Meccan">Meccan</option>
          <option value="Medinan">Medinan</option>
        </select>

        <div className="ml-auto inline-flex rounded-md border border-line bg-white overflow-hidden">
          <button
            type="button"
            onClick={() => setView("grid")}
            className={cn(
              "px-3 h-9 text-[12.5px] inline-flex items-center gap-1.5",
              view === "grid" ? "bg-haiti-blue text-white" : "text-ink hover:bg-slate-50",
            )}
            aria-pressed={view === "grid"}
          >
            <Grid3x3 className="h-3.5 w-3.5" /> Grid View
          </button>
          <button
            type="button"
            onClick={() => setView("table")}
            className={cn(
              "px-3 h-9 text-[12.5px] inline-flex items-center gap-1.5",
              view === "table" ? "bg-haiti-blue text-white" : "text-ink hover:bg-slate-50",
            )}
            aria-pressed={view === "table"}
          >
            <TableIcon className="h-3.5 w-3.5" /> Table View
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card p-8 text-center">
          <div className="text-sm font-semibold text-ink">No surahs match these filters.</div>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setStatus("all");
              setRevelation("all");
            }}
            className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-haiti-blue"
          >
            Clear filters <ChevronDown className="h-3.5 w-3.5 rotate-90" />
          </button>
        </div>
      ) : view === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((s) => <SurahCard key={s.id} s={s} />)}
        </div>
      ) : (
        <div className="bg-card rounded-xl border border-line shadow-card overflow-hidden">
          <header className="px-5 py-4 border-b border-line/70">
            <h2 className="text-sm font-semibold text-ink">All Surahs</h2>
            <p className="text-[12px] text-muted mt-0.5">{filtered.length} matching surahs</p>
          </header>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-haiti-navy text-[11.5px] uppercase tracking-wider text-white/75">
                <tr>
                  <th className="text-left font-medium px-5 py-2.5">#</th>
                  <th className="text-left font-medium px-2 py-2.5">Surah (Arabic)</th>
                  <th className="text-left font-medium px-2 py-2.5">Name (English)</th>
                  <th className="text-left font-medium px-2 py-2.5">Ayahs</th>
                  <th className="text-left font-medium px-2 py-2.5">Status</th>
                  <th className="text-left font-medium px-2 py-2.5 w-[200px]">Progress</th>
                  <th className="text-left font-medium px-2 py-2.5">Awaiting</th>
                  <th className="text-left font-medium px-2 py-2.5">Last Updated</th>
                  <th className="text-right font-medium px-5 py-2.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/80">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 text-muted tabular-nums">{s.number}</td>
                    <td className="px-2 py-3 arabic text-base" lang="ar">{s.arabic}</td>
                    <td className="px-2 py-3">
                      <div className="font-medium text-ink">{s.transliteration}</div>
                      <div className="text-[11.5px] text-muted">{s.english}</div>
                    </td>
                    <td className="px-2 py-3 tabular-nums">{s.ayahs}</td>
                    <td className="px-2 py-3"><StatusBadge status={s.status} /></td>
                    <td className="px-2 py-3">
                      <div className="flex items-center gap-2">
                        <Progress value={s.progress} className="h-1.5 w-32" />
                        <span className="text-[12px] tabular-nums text-muted">{s.progress}%</span>
                      </div>
                    </td>
                    <td className="px-2 py-3 tabular-nums text-muted">{s.awaiting || "-"}</td>
                    <td className="px-2 py-3 text-[12px] text-muted">{s.lastUpdated}</td>
                    <td className="px-5 py-3 text-right">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/surahs/${s.id}`}>Open</Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
