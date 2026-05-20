import { Clock, AlertTriangle, MessagesSquare, CheckCircle2, Filter } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { KpiCard } from "@/components/shared/kpi-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Status } from "@/components/shared/status-badge";

type Row = {
  id: number;
  priority: "High" | "Medium" | "Low";
  surah: string;
  segment: string;
  preview: string;
  status: Status;
  lastUpdated: string;
};

const rows: Row[] = [
  { id: 1, priority: "High",   surah: "Al-Baqarah (البقرة)",  segment: "Segment 5",  preview: "Yon noun nan men Allah ki gen plis...",                  status: "awaiting_review",  lastUpdated: "May 20, 2026" },
  { id: 2, priority: "High",   surah: "Al-Baqarah (البقرة)",  segment: "Segment 8",  preview: "Sa se moun ki gen lafwa nan Bondye...",                  status: "needs_discussion", lastUpdated: "May 20, 2026" },
  { id: 3, priority: "High",   surah: "Al-Fatihah (الفاتحة)", segment: "Segment 7",  preview: "Met nou mawelitsi a, ki gen pitye anpil...",             status: "needs_revision",   lastUpdated: "May 19, 2026" },
  { id: 4, priority: "Medium", surah: "Aal-Imran (آل عمران)", segment: "Segment 3",  preview: "Yo ki rete fèm, ki gen lafwa nan Bondye...",             status: "awaiting_review",  lastUpdated: "May 19, 2026" },
  { id: 5, priority: "Medium", surah: "Al-Ma'idah (المائدة)", segment: "Segment 1",  preview: "Yo kwè, respekte tout angajman yo...",                   status: "needs_revision",   lastUpdated: "May 19, 2026" },
  { id: 6, priority: "Medium", surah: "An-Nisa (النساء)",     segment: "Segment 2",  preview: "Ka, peyi nou yo, peyi Bondye a...",                      status: "awaiting_review",  lastUpdated: "May 18, 2026" },
  { id: 7, priority: "Low",    surah: "Al-A'raf (الأعراف)",   segment: "Segment 4",  preview: "Yo gade kreyasyon syèl la avèk tè a...",                 status: "needs_discussion", lastUpdated: "May 18, 2026" },
  { id: 8, priority: "Low",    surah: "Yusuf (يوسف)",         segment: "Segment 1",  preview: "Nou ap rakonte istwa pi bèl yo...",                      status: "approved_pending_lock", lastUpdated: "May 17, 2026" },
];

const priTone = { High: "red", Medium: "amber", Low: "gray" } as const;

const tabs = [
  { id: "all", label: "All", count: 62 },
  { id: "awaiting", label: "Awaiting Review", count: 42 },
  { id: "revision", label: "Needs Revision", count: 8 },
  { id: "discussion", label: "Needs Discussion", count: 5 },
  { id: "pending", label: "Approved Pending Lock", count: 12 },
];

export default function ReviewQueuePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Review Queue"
        subtitle="Sections that need your review, revision, or discussion."
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Awaiting Review"        value={42} icon={Clock}          tone="amber" />
        <KpiCard label="Needs Revision"         value={8}  icon={AlertTriangle}  tone="red" />
        <KpiCard label="Needs Discussion"       value={5}  icon={MessagesSquare} tone="purple" />
        <KpiCard label="Approved Pending Lock"  value={12} icon={CheckCircle2}   tone="green" />
      </div>

      {/* Tabs + filters */}
      <div className="bg-card rounded-xl border border-line shadow-card">
        <div className="flex flex-wrap items-center gap-1 px-3 pt-2 border-b border-line/70">
          {tabs.map((t, i) => (
            <button
              key={t.id}
              className={`px-3 h-9 text-[12.5px] rounded-md inline-flex items-center gap-1.5 ${
                i === 0
                  ? "bg-haiti-blue text-white"
                  : "text-muted hover:bg-slate-50"
              }`}
            >
              {t.label}
              <span
                className={`tabular-nums text-[10.5px] px-1.5 rounded-full ${
                  i === 0 ? "bg-white/20 text-white" : "bg-slate-100 text-muted"
                }`}
              >
                {t.count}
              </span>
            </button>
          ))}
          <Button variant="outline" size="sm" className="ml-auto mb-2">
            <Filter className="h-3.5 w-3.5" /> Filters
          </Button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/70 text-[11.5px] uppercase tracking-wider text-muted">
              <tr>
                <th className="text-left font-medium px-5 py-2.5">Priority</th>
                <th className="text-left font-medium px-2 py-2.5">Surah / Ayah</th>
                <th className="text-left font-medium px-2 py-2.5">Segment</th>
                <th className="text-left font-medium px-2 py-2.5">Preview (Haitian Creole)</th>
                <th className="text-left font-medium px-2 py-2.5">Status</th>
                <th className="text-left font-medium px-2 py-2.5">Last Updated</th>
                <th className="text-right font-medium px-5 py-2.5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/80">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3">
                    <Badge tone={priTone[r.priority]} variant="solid">{r.priority}</Badge>
                  </td>
                  <td className="px-2 py-3 font-medium text-ink">{r.surah}</td>
                  <td className="px-2 py-3 text-muted">{r.segment}</td>
                  <td className="px-2 py-3 text-ink/90 max-w-[360px] truncate">{r.preview}</td>
                  <td className="px-2 py-3"><StatusBadge status={r.status} /></td>
                  <td className="px-2 py-3 text-[12px] text-muted">{r.lastUpdated}</td>
                  <td className="px-5 py-3 text-right">
                    <Button size="sm">Review Now</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-line/70 text-[12.5px] text-muted">
          <span>Showing 1 to 8 of 67 sections</span>
          <div className="inline-flex items-center gap-1">
            {["‹", "1", "2", "3", "4", "5", "›"].map((p, i) => (
              <button
                key={p + i}
                className={`min-w-7 h-7 px-2 rounded-md text-[12px] ${
                  p === "1"
                    ? "bg-haiti-blue text-white"
                    : "border border-line bg-white text-ink hover:bg-slate-50"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
