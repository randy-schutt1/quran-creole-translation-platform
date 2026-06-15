import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  Loader2,
  Clock,
  AlertTriangle,
  Sparkles,
  Hash,
  ArrowRight,
  Calendar,
  Pencil,
  Trophy,
  BookMarked,
  ListChecks,
} from "lucide-react";
import { KpiCard } from "@/components/shared/kpi-card";
import { SectionCard } from "@/components/shared/section-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  getSurahs,
  getSurahTotals,
  getAlFatihah,
  getRecentActivity,
  getMilestones,
  getQueueSnapshot,
} from "@/lib/db";
import { getActorLabel } from "@/lib/auth/actor";
import {
  calculateOverallAyahProgress,
  formatCompletedAyahs,
  formatProgressPercent,
} from "@/lib/progress";
import { getT } from "@/lib/i18n/server";

const activityIcon = {
  approved: { Icon: CheckCircle2, tone: "text-approval bg-approval-soft" },
  edited:   { Icon: Pencil,       tone: "text-haiti-blue bg-blue-50" },
  ai:       { Icon: Sparkles,     tone: "text-purple-accent bg-purple-soft" },
  needs_revision: { Icon: AlertTriangle, tone: "text-haiti-red bg-red-50" },
  discussion: { Icon: BookMarked, tone: "text-purple-accent bg-purple-soft" },
  version:    { Icon: Hash,       tone: "text-warning bg-warning-soft" },
} as const;

const milestoneIcon = { edit: Pencil, review: ListChecks, book: BookMarked, trophy: Trophy } as const;

export default async function DashboardPage() {
  const [surahs, totals, alFatihah, recentActivity, milestones, queueSnapshot, actorLabel] = await Promise.all([
    getSurahs(),
    getSurahTotals(),
    getAlFatihah(),
    getRecentActivity(),
    getMilestones(),
    getQueueSnapshot(),
    getActorLabel(),
  ]);
  const t = await getT();
  const firstName = (actorLabel ?? "").trim().split(/\s+/)[0];
  const greetingName = firstName || "friend";
  const overallProgress = calculateOverallAyahProgress({
    completedAyahs: totals.approvedAyahs,
    totalAyahs: totals.totalAyahs,
  });
  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="rounded-xl border border-line bg-white shadow-card overflow-hidden">
        <div className="bg-haiti-navy px-6 py-5 text-white">
          <div className="text-[12px] uppercase tracking-wider text-white/60">{t("dash.commandCenter")}</div>
          <h1 className="text-[24px] font-semibold tracking-tight text-white">
            {t("dash.greeting", { name: greetingName })}
          </h1>
          <p className="text-sm text-white/70 mt-1">
            {t("dash.subtitle")}
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-line/70">
          <div className="px-6 py-4">
            <div className="text-[11.5px] uppercase tracking-wider text-muted">{t("dash.todaysFocus")}</div>
            <div className="mt-1 text-[15px] font-semibold text-ink">Surah Al-Fatihah</div>
          </div>
          <div className="px-6 py-4">
            <div className="text-[11.5px] uppercase tracking-wider text-muted">{t("dash.humanReview")}</div>
            <div className="mt-1 text-[15px] font-semibold text-ink">{t("dash.awaitingSegments", { n: totals.awaitingReview })}</div>
          </div>
          <div className="px-6 py-4">
            <div className="text-[11.5px] uppercase tracking-wider text-muted">{t("dash.governance")}</div>
            <div className="mt-1 text-[15px] font-semibold text-ink">{t("dash.governanceValue")}</div>
          </div>
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3">
        <KpiCard label={t("kpi.surahs")}          value={totals.surahs}         icon={BookOpen}      tone="blue"   hint={t("common.viewAll")} href="/surahs" />
        <KpiCard label={t("kpi.approved")}        value={totals.approved}        icon={CheckCircle2}  tone="green"  hint={t("kpi.approved.hint")} />
        <KpiCard label={t("kpi.inProgress")}      value={totals.inReview}        icon={Loader2}       tone="blue"   hint={t("kpi.approved.hint")} />
        <KpiCard label={t("kpi.awaitingReview")}  value={totals.awaitingReview}  icon={Clock}         tone="amber"  hint={t("kpi.segments")} />
        <KpiCard label={t("kpi.needsRevision")}   value={totals.needsRevision}   icon={AlertTriangle} tone="red"    hint={t("kpi.segments")} />
        <KpiCard label={t("kpi.aiDrafted")}       value={totals.aiDrafted}       icon={Sparkles}      tone="purple" hint={t("kpi.segments")} />
        <KpiCard label={t("kpi.completedAyahs")}  value={formatCompletedAyahs(overallProgress)} icon={CheckCircle2} tone="green" hint={t("kpi.completedAyahs.hint")} />
        <KpiCard label={t("kpi.totalAyahs")}      value={totals.totalAyahs.toLocaleString()} icon={Hash} tone="gold" hint={t("kpi.totalAyahs.hint")} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Overall Translation Progress */}
        <SectionCard
          className="xl:col-span-2"
          title="Overall Translation Progress"
          subtitle={`${totals.approvedAyahs.toLocaleString()} of ${totals.totalAyahs.toLocaleString()} ayahs approved`}
          actions={
            <span className="text-[12px] font-medium text-haiti-blue">
              {formatProgressPercent(overallProgress.percentage)}
            </span>
          }
        >
          <div className="space-y-4">
            <Progress value={overallProgress.percentage} className="h-3" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-lg border border-line p-4 bg-bg/50">
                <div className="text-[11.5px] uppercase tracking-wider text-muted font-medium">
                  Today&apos;s Focus
                </div>
                <div className="mt-1 text-base font-semibold text-ink">
                  Surah Al-Fatihah
                </div>
                <div className="text-[12px] text-muted">Segments 1–7</div>
                <div className="text-[11.5px] text-muted mt-2">
                  Due Friday, May 22, 2026
                </div>
                <Button asChild size="sm" className="mt-3">
                  <Link href="/surahs/1?ayah=2">
                    Continue Reviewing
                  </Link>
                </Button>
              </div>
              <div className="rounded-lg border border-line p-4 bg-bg/50">
                <div className="text-[11.5px] uppercase tracking-wider text-muted font-medium">
                  Project Pace
                </div>
                <div className="mt-1 text-base font-semibold text-ink">On track</div>
                <div className="text-[12px] text-muted">~84 ayahs / week (3-week avg)</div>
                <div className="mt-3 flex items-center gap-2 text-[11.5px] text-muted">
                  <Calendar className="h-3.5 w-3.5" />
                  Next milestone: Jun 12, 2026
                </div>
              </div>
            </div>
          </div>
        </SectionCard>

        {/* Review Queue Snapshot */}
        <SectionCard
          title="Review Queue Snapshot"
          subtitle="Top items needing your attention"
          actions={
            <Link
              href="/review-queue"
              className="text-[12px] font-medium text-haiti-blue inline-flex items-center gap-1"
            >
              Go to queue <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <ul className="space-y-3">
            {queueSnapshot.map((q) => (
              <li
                key={q.id}
                className="flex items-center justify-between gap-3 rounded-md border border-line/80 px-3 py-2.5 hover:bg-slate-50"
              >
                <span className="text-[13px] text-ink truncate">{q.label}</span>
                <StatusBadge status={q.status} />
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Surah Progress Overview */}
        <SectionCard
          className="xl:col-span-2"
          title="Surah Progress Overview"
          subtitle="A quick look at how each surah is moving"
          actions={
            <Link href="/surahs" className="text-[12px] font-medium text-haiti-blue inline-flex items-center gap-1">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
          bodyClassName="p-0"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-haiti-navy text-[11.5px] uppercase tracking-wider text-white/75">
                <tr>
                  <th className="text-left font-medium px-5 py-2.5">#</th>
                  <th className="text-left font-medium px-2 py-2.5">Surah</th>
                  <th className="text-left font-medium px-2 py-2.5">Status</th>
                  <th className="text-left font-medium px-2 py-2.5 w-[200px]">Progress</th>
                  <th className="text-left font-medium px-2 py-2.5">Awaiting</th>
                  <th className="text-right font-medium px-5 py-2.5">Last Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/80">
                {surahs.slice(0, 7).map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 text-muted tabular-nums">{s.number}</td>
                    <td className="px-2 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-ink">{s.transliteration}</span>
                        <span className="text-muted text-[12px] arabic" lang="ar">({s.arabic})</span>
                      </div>
                    </td>
                    <td className="px-2 py-3"><StatusBadge status={s.status} /></td>
                    <td className="px-2 py-3">
                      <div className="flex items-center gap-2">
                        <Progress value={s.progress} className="h-1.5 w-32" />
                        <span className="text-[12px] tabular-nums text-muted">{s.progress}%</span>
                      </div>
                    </td>
                    <td className="px-2 py-3 tabular-nums text-muted">{s.awaiting || "—"}</td>
                    <td className="px-5 py-3 text-right text-[12px] text-muted">{s.lastUpdated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>

        {/* Recent Activity */}
        <SectionCard
          title="Recent Activity"
          subtitle="What just happened"
        >
          <ul className="space-y-3">
            {recentActivity.map((a) => {
              const cfg = activityIcon[a.type];
              return (
                <li key={a.id} className="flex items-start gap-3">
                  <div className={`h-7 w-7 rounded-md grid place-items-center shrink-0 ${cfg.tone}`}>
                    <cfg.Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] text-ink">
                      <span className="font-medium">{a.surah}</span> &mdash; {a.detail}
                    </div>
                    <div className="text-[11.5px] text-muted mt-0.5">
                      {a.by} · {a.time}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </SectionCard>
      </div>

      {/* Project Milestones */}
      <SectionCard title="Project Milestones" subtitle="Where the project is heading next">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {milestones.map((m) => {
            const Icon = milestoneIcon[m.icon as keyof typeof milestoneIcon];
            return (
              <div key={m.id} className="rounded-lg border border-line p-4">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-md bg-blue-50 text-haiti-blue grid place-items-center ring-1 ring-blue-100">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="text-[12px] uppercase tracking-wider text-muted font-medium">
                    Milestone
                  </div>
                </div>
                <div className="mt-2 text-[14px] font-semibold text-ink">{m.label}</div>
                <div className="text-[12px] text-muted">{m.date}</div>
                <div className="mt-3 flex items-center gap-2">
                  <Progress value={m.progress} className="h-1.5" />
                  <span className="text-[11.5px] tabular-nums text-muted">{m.progress}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>

      {/* Reference: keep Al-Fatihah import live for type-check trace */}
      <span className="sr-only">{alFatihah.surah.transliteration}</span>
    </div>
  );
}
