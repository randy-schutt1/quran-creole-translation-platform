import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  Loader2,
  Clock,
  AlertTriangle,
  Hash,
  Grid3x3,
  Table as TableIcon,
  ChevronDown,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { KpiCard } from "@/components/shared/kpi-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { getSurahs, getSurahTotals, type Surah } from "@/lib/db";

function SurahCard({ s }: { s: Surah }) {
  return (
    <div className="bg-card rounded-xl border border-line shadow-card p-4 hover:shadow-pop transition-shadow">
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
  );
}

function FilterPill({ label }: { label: string }) {
  return (
    <button className="h-9 px-3 rounded-md border border-line bg-white text-[12.5px] text-ink hover:bg-slate-50 inline-flex items-center gap-1.5">
      {label}
      <ChevronDown className="h-3.5 w-3.5 text-muted" />
    </button>
  );
}

export default async function SurahsPage() {
  const [surahs, totals] = await Promise.all([getSurahs(), getSurahTotals()]);
  return (
    <div className="space-y-6">
      <PageHeader
        title="Surah Library"
        subtitle="Browse all 114 surahs of the Holy Qur'an."
      />

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <KpiCard label="Surahs"          value={totals.surahs}         icon={BookOpen}      tone="blue" />
        <KpiCard label="Completed"       value={totals.approved}        icon={CheckCircle2}  tone="green" hint="Surahs" />
        <KpiCard label="In Progress"     value={totals.inReview}        icon={Loader2}       tone="blue"  hint="Surahs" />
        <KpiCard label="Awaiting Review" value={totals.awaitingReview}  icon={Clock}         tone="amber"  hint="Segments" />
        <KpiCard label="Needs Revision"  value={totals.needsRevision}   icon={AlertTriangle} tone="red"    hint="Segments" />
        <KpiCard label="Total Ayahs"     value={totals.totalAyahs.toLocaleString()} icon={Hash} tone="gold" />
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 bg-card rounded-xl border border-line shadow-card p-3">
        <FilterPill label="Sort By" />
        <FilterPill label="Status: All Statuses" />
        <FilterPill label="Juz (Optional)" />
        <div className="ml-auto inline-flex rounded-md border border-line bg-white overflow-hidden">
          <button className="px-3 h-9 text-[12.5px] inline-flex items-center gap-1.5 bg-haiti-blue text-white">
            <Grid3x3 className="h-3.5 w-3.5" /> Grid View
          </button>
          <button className="px-3 h-9 text-[12.5px] inline-flex items-center gap-1.5 text-ink hover:bg-slate-50">
            <TableIcon className="h-3.5 w-3.5" /> Table View
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
        {surahs.map((s) => (
          <SurahCard key={s.id} s={s} />
        ))}
      </div>

      {/* Table fallback */}
      <div className="bg-card rounded-xl border border-line shadow-card overflow-hidden">
        <header className="px-5 py-4 border-b border-line/70">
          <h2 className="text-sm font-semibold text-ink">All Surahs</h2>
          <p className="text-[12px] text-muted mt-0.5">Detailed table view</p>
        </header>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/70 text-[11.5px] uppercase tracking-wider text-muted">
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
              {surahs.map((s) => (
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
                  <td className="px-2 py-3 tabular-nums text-muted">{s.awaiting || "—"}</td>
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
    </div>
  );
}
