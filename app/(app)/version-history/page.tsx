import { History, Plus, Minus, RefreshCw, Undo2, GitCompare, ChevronDown } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getFatihaVersions, getFatihaDiff, getAlFatihah } from "@/lib/db";

export default async function VersionHistoryPage() {
  const [fatihaVersions, fatihaDiff, alFatihah] = await Promise.all([
    getFatihaVersions(),
    getFatihaDiff(),
    getAlFatihah(),
  ]);
  return (
    <div className="space-y-6">
      <PageHeader
        title="Version History"
        subtitle="Track all changes and compare different versions."
      />

      {/* Top header card */}
      <div className="bg-card rounded-xl border border-line shadow-card p-4 flex flex-wrap items-center gap-4">
        <div>
          <div className="text-[11.5px] uppercase tracking-wider text-muted font-medium">Surah</div>
          <div className="text-[14px] font-semibold">Al-Fatihah (الفاتحة)</div>
        </div>
        <div>
          <div className="text-[11.5px] uppercase tracking-wider text-muted font-medium">Ayah</div>
          <div className="text-[14px] font-semibold">1:2</div>
        </div>
        <div>
          <div className="text-[11.5px] uppercase tracking-wider text-muted font-medium">Segment</div>
          <div className="text-[14px] font-semibold">2 of 7</div>
        </div>
        <div>
          <div className="text-[11.5px] uppercase tracking-wider text-muted font-medium">Current Status</div>
          <StatusBadge status="needs_revision" />
        </div>
        <div className="ml-auto inline-flex items-center gap-2">
          <button className="h-9 px-3 rounded-md border border-line bg-white text-[12.5px] inline-flex items-center gap-1.5 hover:bg-slate-50">
            All Authors <ChevronDown className="h-3.5 w-3.5 text-muted" />
          </button>
          <button className="h-9 px-3 rounded-md border border-line bg-white text-[12.5px] inline-flex items-center gap-1.5 hover:bg-slate-50">
            Unified Diff <ChevronDown className="h-3.5 w-3.5 text-muted" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Timeline */}
        <SectionCard
          title={<span className="inline-flex items-center gap-2"><History className="h-4 w-4" /> Version Timeline</span>}
          subtitle="Reverse chronological"
        >
          <ol className="space-y-4">
            {fatihaVersions.map((v) => (
              <li key={v.id} className="border-l-2 border-line pl-4 -ml-px relative">
                <span className={`absolute -left-[6px] top-1 h-2.5 w-2.5 rounded-full ${
                  v.status === "current" ? "bg-approval" : "bg-haiti-blue"
                }`} />
                <div className="flex items-center justify-between">
                  <div className="text-[13px] font-semibold text-ink">{v.label}</div>
                  {v.status === "current" && <Badge tone="green">Selected</Badge>}
                  {v.status === "edit" && <Badge tone="amber">Edit</Badge>}
                  {v.status === "review" && <Badge tone="blue">Review</Badge>}
                  {v.status === "draft" && <Badge tone="purple">AI Draft</Badge>}
                </div>
                <div className="text-[11.5px] text-muted mt-0.5">{v.date}</div>
                <div className="text-[12.5px] text-ink/85 mt-1">by {v.author}</div>
                <div className="text-[12.5px] text-muted mt-0.5">{v.summary}</div>
              </li>
            ))}
          </ol>
          <Button variant="outline" size="sm" className="w-full mt-4">View Full History</Button>
        </SectionCard>

        {/* Diff Panel */}
        <SectionCard
          className="xl:col-span-2"
          title={`Changes in Version ${fatihaVersions[0].id} (Current)`}
          subtitle={`Compared to Version ${fatihaVersions[1].id}`}
          actions={
            <div className="inline-flex items-center gap-2">
              <Badge tone="green"><Plus className="h-3 w-3" /> {fatihaDiff.added} added</Badge>
              <Badge tone="red"><Minus className="h-3 w-3" /> {fatihaDiff.removed} removed</Badge>
              <Badge tone="amber"><RefreshCw className="h-3 w-3" /> {fatihaDiff.changed} changed</Badge>
            </div>
          }
        >
          <div className="space-y-4">
            <div>
              <div className="text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
                Arabic Text
              </div>
              <div className="rounded-md border border-line bg-slate-50/60 px-4 py-4 text-center arabic text-[26px] leading-[2]" lang="ar">
                {alFatihah.ayahs[1].arabic}
              </div>
            </div>
            <div>
              <div className="text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
                Haitian Creole Translation (Diff)
              </div>
              <div className="rounded-md border border-line overflow-hidden divide-y divide-line/80 text-[13.5px]">
                <div className="px-3 py-2 bg-red-50/60 text-haiti-red/95">
                  <span className="font-medium mr-2">−</span>
                  {fatihaDiff.before}
                </div>
                <div className="px-3 py-2 bg-emerald-50/60 text-approval-ink">
                  <span className="font-medium mr-2">+</span>
                  {fatihaDiff.after}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="rounded-md border border-line p-3">
                <div className="text-[11.5px] uppercase tracking-wider text-muted font-medium">Change Details</div>
                <ul className="text-[13px] mt-1 space-y-1">
                  <li><span className="text-muted">Author:</span> Imam Reviewer</li>
                  <li><span className="text-muted">Date:</span> May 20, 2026</li>
                  <li><span className="text-muted">Change reason:</span> Replaced &quot;imou&quot; with &quot;kreyasyon&quot;</li>
                </ul>
              </div>
              <div className="rounded-md border border-line p-3">
                <div className="text-[11.5px] uppercase tracking-wider text-muted font-medium">Notes</div>
                <p className="text-[13px] mt-1">
                  Reviewer applied a more inclusive translation of <em>al-`alamin</em>; consistent with project glossary v1.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Button variant="outline" size="sm"><Undo2 className="h-3.5 w-3.5" /> Restore This Version</Button>
              <Button size="sm" className="ml-auto"><GitCompare className="h-3.5 w-3.5" /> Compare Another Version</Button>
            </div>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
