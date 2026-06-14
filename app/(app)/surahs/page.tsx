import {
  BookOpen,
  CheckCircle2,
  Loader2,
  Clock,
  AlertTriangle,
  Hash,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { KpiCard } from "@/components/shared/kpi-card";
import { SurahLibraryClient } from "@/components/shared/surah-library-client";
import { getSurahs, getSurahTotals } from "@/lib/db";

export default async function SurahsPage({
  searchParams,
}: {
  searchParams?: Promise<{ query?: string }>;
}) {
  const { query } = (await searchParams) ?? {};
  const [surahs, totals] = await Promise.all([getSurahs(), getSurahTotals()]);
  return (
    <div className="space-y-6">
      <PageHeader
        title="Surah Library"
        subtitle="Browse all 114 surahs of the Holy Qur'an."
      />

      <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3">
        <KpiCard label="Surahs"          value={totals.surahs}         icon={BookOpen}      tone="blue" />
        <KpiCard label="Completed"       value={totals.approved}        icon={CheckCircle2}  tone="green" hint="Surahs" />
        <KpiCard label="In Progress"     value={totals.inReview}        icon={Loader2}       tone="blue"  hint="Surahs" />
        <KpiCard label="Awaiting Review" value={totals.awaitingReview}  icon={Clock}         tone="amber"  hint="Segments" />
        <KpiCard label="Needs Revision"  value={totals.needsRevision}   icon={AlertTriangle} tone="red"    hint="Segments" />
        <KpiCard label="Total Ayahs"     value={totals.totalAyahs.toLocaleString()} icon={Hash} tone="gold" />
      </div>

      <SurahLibraryClient surahs={surahs} initialQuery={query ?? ""} />
    </div>
  );
}
