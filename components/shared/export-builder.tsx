"use client";

import { useState } from "react";
import { Eye, Download, FileText, FileJson, FileSpreadsheet, FileType } from "lucide-react";
import { Button } from "@/components/ui/button";

type ExportType = "approved_content" | "surah_summary" | "glossary" | "review_report" | "all_project_data";
type ExportFormat = "pdf" | "docx" | "csv" | "json" | "markdown";

const TYPES: { value: ExportType; label: string }[] = [
  { value: "approved_content", label: "Approved Content" },
  { value: "surah_summary", label: "Surah Summary" },
  { value: "glossary", label: "Glossary" },
  { value: "review_report", label: "Review Report" },
  { value: "all_project_data", label: "All Project Data" },
];

const FORMATS: { value: ExportFormat; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { value: "pdf", label: "PDF", Icon: FileType },
  { value: "docx", label: "DOCX", Icon: FileText },
  { value: "json", label: "JSON", Icon: FileJson },
  { value: "csv", label: "CSV", Icon: FileSpreadsheet },
  { value: "markdown", label: "Markdown", Icon: FileText },
];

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

export function ExportBuilder() {
  const [exportType, setExportType] = useState<ExportType>("approved_content");
  const [format, setFormat] = useState<ExportFormat>("pdf");

  function buildHref() {
    const sp = new URLSearchParams({ type: exportType, format });
    return `/api/export?${sp.toString()}`;
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <StepHeader n="1" title="Select What to Export" />
          <div className="grid grid-cols-2 gap-2">
            {TYPES.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setExportType(opt.value)}
                className={`text-left rounded-md border px-3 py-2 text-[12.5px] ${
                  exportType === opt.value
                    ? "border-haiti-blue ring-1 ring-haiti-blue/30 bg-blue-50/60 text-haiti-blue"
                    : "border-line bg-white hover:bg-slate-50"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <StepHeader n="2" title="Choose Format" />
          <div className="grid grid-cols-2 gap-2">
            {FORMATS.map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setFormat(value)}
                className={`text-left rounded-md border px-3 py-2 inline-flex items-center gap-2 ${
                  format === value
                    ? "border-haiti-blue ring-1 ring-haiti-blue/30 bg-blue-50/60"
                    : "border-line bg-white hover:bg-slate-50"
                }`}
              >
                <Icon className="h-4 w-4 text-muted" />
                <span className="text-[12.5px] font-medium">{label}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <StepHeader n="3" title="Choose Scope" />
          <div className="space-y-2 text-[13px] text-muted">
            <label className="flex items-center gap-2">
              <input type="radio" defaultChecked /> All matching content
            </label>
            <p className="text-[11.5px]">
              Surah and date-range filtering is on the roadmap. For now, exports include all content matching the selected type.
            </p>
          </div>
        </div>
        <div>
          <StepHeader n="4" title="Include Options" />
          <ul className="space-y-2 text-[13px] text-muted">
            <li className="flex items-center gap-2"><input type="checkbox" defaultChecked disabled /> Include Arabic source text</li>
            <li className="flex items-center gap-2"><input type="checkbox" defaultChecked disabled /> Include Haitian Creole translation</li>
            <li className="flex items-center gap-2"><input type="checkbox" disabled /> Include footnotes &amp; references (roadmap)</li>
            <li className="flex items-center gap-2"><input type="checkbox" disabled /> Compress output (roadmap)</li>
          </ul>
        </div>
      </div>

      <div className="rounded-lg bg-blue-50/60 border border-blue-100 p-4 flex items-center justify-between">
        <div>
          <div className="text-[13px] font-semibold text-haiti-blue">Ready to Export</div>
          <div className="text-[12px] text-haiti-blue/80">
            {TYPES.find((t) => t.value === exportType)?.label} · {format.toUpperCase()}
          </div>
        </div>
        <div className="inline-flex items-center gap-2">
          <a href={buildHref()} target="_blank" rel="noreferrer">
            <Button variant="outline" size="sm" type="button">
              <Eye className="h-3.5 w-3.5" /> Preview
            </Button>
          </a>
          <a href={buildHref()} download>
            <Button size="sm" type="button">
              <Download className="h-3.5 w-3.5" /> Export
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
}

export function ExportPresetLink({
  type,
  format,
  label,
}: {
  type: ExportType;
  format: ExportFormat;
  label: string;
}) {
  const href = `/api/export?${new URLSearchParams({ type, format }).toString()}`;
  return (
    <a
      href={href}
      download
      className="flex items-center justify-between rounded-md border border-line p-2.5 hover:bg-slate-50"
    >
      <span className="text-[13px] font-medium">{label}</span>
      <Download className="h-4 w-4 text-muted" />
    </a>
  );
}
