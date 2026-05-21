import { Download, CheckCircle2, CalendarDays, HardDrive, FileText, FileJson, FileSpreadsheet, FileType } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { KpiCard } from "@/components/shared/kpi-card";
import { SectionCard } from "@/components/shared/section-card";
import { Badge } from "@/components/ui/badge";
import { ExportBuilder, ExportPresetLink } from "@/components/shared/export-builder";
import { getRecentExports, getExportTotals } from "@/lib/db";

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
        <SectionCard className="xl:col-span-2" title="Export Builder" subtitle="Pick a type and a format. Files are generated on demand.">
          <ExportBuilder />
        </SectionCard>

        {/* Quick presets + recent exports */}
        <div className="space-y-6">
          <SectionCard title="Quick Export Presets">
            <ul className="space-y-2">
              <li><ExportPresetLink type="approved_content" format="pdf" label="Approved Content (PDF)" /></li>
              <li><ExportPresetLink type="surah_summary" format="pdf" label="Surah Summary (PDF)" /></li>
              <li><ExportPresetLink type="all_project_data" format="json" label="Project Backup (JSON)" /></li>
              <li><ExportPresetLink type="glossary" format="csv" label="Glossary (CSV)" /></li>
              <li><ExportPresetLink type="glossary" format="docx" label="Glossary (DOCX)" /></li>
            </ul>
          </SectionCard>

          <SectionCard title="Recent Exports">
            <ul className="space-y-2">
              {recentExports.map((r) => {
                const Icon = formatIcon[r.format];
                const body = (
                  <div className="flex items-center justify-between rounded-md border border-line p-2.5 hover:bg-slate-50">
                    <div className="inline-flex items-center gap-2">
                      <Badge tone={formatTone[r.format] as "red" | "blue" | "purple" | "green"}>
                        <Icon className="h-3 w-3" />
                      </Badge>
                      <div>
                        <div className="text-[13px] font-medium">{r.name}</div>
                        <div className="text-[11.5px] text-muted">{r.size} · {r.date}</div>
                      </div>
                    </div>
                    {r.url && <Download className="h-4 w-4 text-muted" />}
                  </div>
                );
                return (
                  <li key={r.id}>
                    {r.url ? (
                      <a href={r.url} target="_blank" rel="noreferrer">{body}</a>
                    ) : (
                      body
                    )}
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
