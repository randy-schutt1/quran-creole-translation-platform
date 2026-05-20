import { Download, CheckCircle2, CalendarDays, HardDrive, FileText, FileJson, FileSpreadsheet, FileType, ChevronRight, Eye } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { KpiCard } from "@/components/shared/kpi-card";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getRecentExports, getExportTotals } from "@/lib/db";

function StepHeader({ n, title }: { n: string; title: string }) {
  return (
    <div className="flex items-center gap-3 mb-3">
      <div className="h-7 w-7 rounded-full bg-haiti-blue text-white grid place-items-center text-[12px] font-semibold">
        {n}
      </div>
      <h3 className="text-[13.5px] font-semibold text-ink">{title}</h3>
    </div>
  );
}

const formatIcon = { PDF: FileType, DOCX: FileText, JSON: FileJson, CSV: FileSpreadsheet } as const;
const formatTone = { PDF: "red", DOCX: "blue", JSON: "purple", CSV: "green" } as const;

export default async function ExportsPage() {
  const [recentExports, exportTotals] = await Promise.all([getRecentExports(), getExportTotals()]);
  return (
    <div className="space-y-6">
      <PageHeader
        title="Exports"
        subtitle="Export approved content, reports, and project data in the format you need."
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Total Exports"   value={exportTotals.totalExports} icon={Download}     tone="blue" />
        <KpiCard label="Successful"      value={exportTotals.successful}   icon={CheckCircle2} tone="green" />
        <KpiCard label="This Month"      value={exportTotals.thisMonth}    icon={CalendarDays} tone="purple" />
        <KpiCard label="Storage Used"    value={exportTotals.storageUsed}  icon={HardDrive}    tone="red" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Wizard */}
        <SectionCard className="xl:col-span-2" title="Export Builder" subtitle="Walk through 4 quick steps">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <StepHeader n="1" title="Select What to Export" />
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: "Approved Content", active: true },
                  { label: "Surah Summary" },
                  { label: "Glossary" },
                  { label: "Review Report" },
                  { label: "All Project Data" },
                ].map((opt) => (
                  <button key={opt.label} className={`text-left rounded-md border px-3 py-2 text-[12.5px] ${
                    opt.active ? "border-haiti-blue ring-1 ring-haiti-blue/30 bg-blue-50/60 text-haiti-blue" : "border-line bg-white hover:bg-slate-50"
                  }`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <StepHeader n="2" title="Choose Format" />
              <div className="grid grid-cols-2 gap-2">
                {(["PDF", "DOCX", "JSON", "CSV"] as const).map((f) => {
                  const Icon = formatIcon[f];
                  return (
                    <button key={f} className={`text-left rounded-md border px-3 py-2 inline-flex items-center gap-2 ${
                      f === "PDF" ? "border-haiti-blue ring-1 ring-haiti-blue/30 bg-blue-50/60" : "border-line bg-white hover:bg-slate-50"
                    }`}>
                      <Icon className="h-4 w-4 text-muted" />
                      <span className="text-[12.5px] font-medium">{f}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <StepHeader n="3" title="Choose Scope" />
              <div className="space-y-2 text-[13px]">
                <label className="flex items-center gap-2">
                  <input type="radio" defaultChecked /> All Approved Content
                </label>
                <label className="flex items-center gap-2">
                  <input type="radio" /> Selected Surahs
                </label>
                <label className="flex items-center gap-2">
                  <input type="radio" /> Date Range
                </label>
                <input
                  type="text"
                  placeholder="May 1 – May 20, 2026"
                  className="h-9 w-full rounded-md border border-line bg-white px-3 text-[12.5px] mt-1"
                />
              </div>
            </div>
            <div>
              <StepHeader n="4" title="Include Options" />
              <ul className="space-y-2 text-[13px]">
                <li className="flex items-center gap-2"><input type="checkbox" defaultChecked /> Include Arabic source text</li>
                <li className="flex items-center gap-2"><input type="checkbox" defaultChecked /> Include Haitian Creole translation</li>
                <li className="flex items-center gap-2"><input type="checkbox" defaultChecked /> Include footnotes &amp; references</li>
                <li className="flex items-center gap-2"><input type="checkbox" /> Compress output</li>
              </ul>
            </div>
          </div>

          <div className="mt-5 rounded-lg bg-blue-50/60 border border-blue-100 p-4 flex items-center justify-between">
            <div>
              <div className="text-[13px] font-semibold text-haiti-blue">Ready to Export</div>
              <div className="text-[12px] text-haiti-blue/80">Approved Content · PDF · 3 surahs · 1,116 ayahs</div>
            </div>
            <div className="inline-flex items-center gap-2">
              <Button variant="outline" size="sm"><Eye className="h-3.5 w-3.5" /> Preview Export</Button>
              <Button size="sm"><Download className="h-3.5 w-3.5" /> Export</Button>
            </div>
          </div>
        </SectionCard>

        {/* Quick presets + recent exports */}
        <div className="space-y-6">
          <SectionCard title="Quick Export Presets">
            <ul className="space-y-2">
              {[
                { name: "Approved Surahs (PDF)",   icon: FileType,       tone: "red" as const },
                { name: "Monthly Report (PDF)",    icon: FileText,       tone: "blue" as const },
                { name: "Project Backup (JSON)",   icon: FileJson,       tone: "purple" as const },
                { name: "Glossary (CSV)",          icon: FileSpreadsheet,tone: "green" as const },
              ].map((p) => (
                <li key={p.name} className="flex items-center justify-between rounded-md border border-line p-2.5 hover:bg-slate-50">
                  <div className="inline-flex items-center gap-2">
                    <Badge tone={p.tone}><p.icon className="h-3 w-3" /></Badge>
                    <span className="text-[13px] font-medium">{p.name}</span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted" />
                </li>
              ))}
            </ul>
          </SectionCard>

          <SectionCard title="Recent Exports">
            <ul className="space-y-2">
              {recentExports.map((r) => {
                const Icon = formatIcon[r.format];
                return (
                  <li key={r.id} className="flex items-center justify-between rounded-md border border-line p-2.5">
                    <div className="inline-flex items-center gap-2">
                      <Badge tone={formatTone[r.format] as "red" | "blue" | "purple" | "green"}>
                        <Icon className="h-3 w-3" />
                      </Badge>
                      <div>
                        <div className="text-[13px] font-medium">{r.name}</div>
                        <div className="text-[11.5px] text-muted">{r.size} · {r.date}</div>
                      </div>
                    </div>
                    <Button size="sm" variant="ghost"><Download className="h-3.5 w-3.5" /></Button>
                  </li>
                );
              })}
            </ul>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
