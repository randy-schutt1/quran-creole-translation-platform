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
import { getT } from "@/lib/i18n/server";

export default async function SurahsPage({
  searchParams,
}: {
  searchParams?: Promise<{ query?: string }>;
}) {
  const { query } = (await searchParams) ?? {};
  const [surahs, totals, t] = await Promise.all([getSurahs(), getSurahTotals(), getT()]);
  return (
    <div className="space-y-6">
      <PageHeader
        title={t("surahs.title")}
        subtitle={t("surahs.subtitle")}
      />

      <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3">
        <KpiCard label={t("kpi.surahs")}         value={totals.surahs}         icon={BookOpen}      tone="blue" />
        <KpiCard label={t("kpi.completed")}      value={totals.approved}        icon={CheckCircle2}  tone="green" hint={t("kpi.approved.hint")} />
        <KpiCard label={t("kpi.inProgress")}     value={totals.inReview}        icon={Loader2}       tone="blue"  hint={t("kpi.approved.hint")} />
        <KpiCard label={t("kpi.awaitingReview")} value={totals.awaitingReview}  icon={Clock}         tone="amber"  hint={t("kpi.segments")} />
        <KpiCard label={t("kpi.needsRevision")}  value={totals.needsRevision}   icon={AlertTriangle} tone="red"    hint={t("kpi.segments")} />
        <KpiCard label={t("kpi.totalAyahs")}     value={totals.totalAyahs.toLocaleString()} icon={Hash} tone="gold" />
      </div>

      <SurahLibraryClient surahs={surahs} initialQuery={query ?? ""} />
    </div>
  );
}
