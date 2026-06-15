import { BookOpenCheck, Layers, CheckCircle2, FileText } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { KpiCard } from "@/components/shared/kpi-card";
import { getBookConfig } from "@/lib/book/config";
import { getBookContent } from "@/lib/book/content";
import { BookBuilderClient } from "@/components/book/book-builder-client";

export const dynamic = "force-dynamic";

export default async function BookBuilderPage() {
  const [config, content] = await Promise.all([getBookConfig(), getBookContent()]);

  const pct = content.totalAyahs
    ? Math.round((content.translatedCount / content.totalAyahs) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Book Builder"
        subtitle="Compile the translation into a finished book — front matter, sections, and a live, page-by-page preview of the final form."
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiCard label="Surahs" value={content.surahs.length} icon={Layers} tone="blue" />
        <KpiCard label="Translated Ayahs" value={`${content.translatedCount}`} icon={FileText} tone="purple" />
        <KpiCard label="Approved Ayahs" value={`${content.approvedCount}`} icon={CheckCircle2} tone="green" />
        <KpiCard label="Translated" value={`${pct}%`} icon={BookOpenCheck} tone="red" />
      </div>

      <BookBuilderClient initialConfig={config} content={content} />
    </div>
  );
}
