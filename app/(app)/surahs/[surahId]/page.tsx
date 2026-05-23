import {
  Loader2,
  Clock,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  Sparkles,
  History,
  BookMarked,
  MessagesSquare,
  Lock,
  Unlock,
  ShieldCheck,
  BookOpenCheck,
  FileWarning,
} from "lucide-react";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { KpiCard } from "@/components/shared/kpi-card";
import { SectionCard } from "@/components/shared/section-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ReviewActionButtons } from "@/components/shared/review-action-buttons";
import { SaveDraftForm } from "@/components/shared/save-draft-form";
import { getSurahs, getSurahAyahs } from "@/lib/db";
import { resolveSegmentForAyah, listSegmentVersions } from "@/lib/db/segment";

export const dynamic = "force-dynamic";

export default async function SurahReviewWorkspace({
  params,
  searchParams,
}: {
  params: Promise<{ surahId: string }>;
  searchParams?: Promise<{ ayah?: string }>;
}) {
  const { surahId } = await params;
  const { ayah: ayahParam } = (await searchParams) ?? {};
  const surahs = await getSurahs();
  const surah =
    surahs.find((s) => String(s.id) === surahId || String(s.number) === surahId) ?? surahs[0];
  if (!surah) return notFound();

  const surahPayload = await getSurahAyahs(surah.number);
  const ayahs = surahPayload.ayahs;
  const selectedAyahNumber = Number(ayahParam);
  const ayah =
    ayahs.find((a) => a.id === selectedAyahNumber) ?? ayahs[0] ?? null;
  if (!ayah) return notFound();

  const [resolved, versions] = await Promise.all([
    resolveSegmentForAyah(surah.number, ayah.id),
    listSegmentVersions(surah.number, ayah.id),
  ]);

  // KPI counts for this surah — derive from the ayahs payload so the strip
  // reflects the real state of the loaded surah.
  const segCounts = ayahs.reduce(
    (acc, a) => {
      acc[a.status] = (acc[a.status] ?? 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  // Map any unsupported DB statuses ("imported", "rejected") to a UI-known one.
  const KNOWN = new Set([
    "not_started", "ai_drafted", "awaiting_review", "in_review", "needs_revision",
    "needs_discussion", "approved", "approved_pending_lock", "final_locked", "published",
  ]);
  const rawStatus = resolved?.segmentStatus ?? ayah.status;
  const sidebarStatus = (KNOWN.has(rawStatus as string)
    ? rawStatus
    : "in_review") as import("@/components/shared/status-badge").Status;

  const locked = sidebarStatus === "final_locked";
  const latestAI = versions.find((v) => v.sourceType === "ai_generated");
  const latestHuman = versions.find((v) => v.sourceType === "human_edit");
  const glossaryTerms = [
    { term: "Allah", guidance: "Retain Allah consistently; do not replace with a generic term." },
    { term: "Rabb", guidance: "Use Seyè when context means Lord, Sustainer, and Caregiver." },
    { term: "Rahman", guidance: "Prefer Mizerikòd in passages emphasizing mercy." },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Surah Review Workspace"
        subtitle={`Reviewing ${surah.transliteration} (${surah.arabic}) — ${surah.english}`}
      />

      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
        <KpiCard label="Surah Progress"    value={`${surah.progress}%`}                          icon={TrendingUp}    tone="blue" />
        <KpiCard label="Awaiting Review"   value={(segCounts.in_review ?? 0) + (segCounts.awaiting_review ?? 0)} icon={Clock}        tone="amber" />
        <KpiCard label="Needs Revision"    value={segCounts.needs_revision ?? 0}                 icon={AlertTriangle} tone="red" />
        <KpiCard label="Approved Segments" value={(segCounts.approved ?? 0) + (segCounts.final_locked ?? 0)}   icon={CheckCircle2} tone="green" />
        <KpiCard label="Ayahs Total"       value={ayahs.length}                                  icon={Loader2}       tone="purple" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[280px_minmax(0,1fr)_360px] gap-6">
        {/* LEFT: ayah picker */}
        <SectionCard
          title="Surah Segments"
          subtitle={`${surah.transliteration} · ${surah.english}`}
          actions={<Badge tone="blue">{ayahs.length} ayahs</Badge>}
          bodyClassName="p-0"
        >
          <div className="px-4 py-3 border-b border-line/70 bg-slate-50/70">
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-muted">Progress</span>
              <span className="font-semibold text-ink tabular-nums">{surah.progress}%</span>
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-white ring-1 ring-line overflow-hidden">
              <div className="h-full bg-haiti-blue" style={{ width: `${surah.progress}%` }} />
            </div>
          </div>
          <ul className="max-h-[720px] overflow-y-auto divide-y divide-line/70">
            {ayahs.map((a) => (
              <li key={a.id}>
                <a
                  href={`?ayah=${a.id}`}
                  className={`block px-4 py-3 transition-colors ${
                    a.id === ayah.id
                      ? "bg-blue-50/70 shadow-[inset_3px_0_0_#00209F]"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-medium text-ink">Ayah {a.id}</span>
                    <StatusBadge status={a.status} />
                  </div>
                  <div className="arabic mt-1 truncate text-[15px] text-muted" lang="ar">{a.arabic}</div>
                </a>
              </li>
            ))}
          </ul>
        </SectionCard>

        {/* CENTER: workspace */}
        <div className="xl:col-span-1 space-y-6">
          {/* Arabic ayah card */}
          <SectionCard bodyClassName="p-0">
            <div className="rounded-t-xl bg-haiti-navy px-5 py-4 text-white">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[12px] uppercase tracking-wider text-white/65">Arabic Source</div>
                  <h2 className="mt-1 text-[18px] font-semibold">
                    Surah {surah.transliteration} · Ayah {surah.number}:{ayah.id}
                  </h2>
                </div>
                <StatusBadge status={sidebarStatus} />
              </div>
            </div>
            <div className="py-9 px-6 text-center bg-white">
              <div className="arabic text-[36px] leading-[2.15] text-ink" lang="ar">
                {ayah.arabic}
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title={
              <span className="inline-flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-purple-accent" />
                AI Draft / Current Working Text
              </span>
            }
            subtitle={`Latest AI v${latestAI?.versionNumber ?? "—"} · current v${resolved?.currentVersionNumber ?? "—"}`}
            actions={<Badge tone={latestAI ? "purple" : "gray"}>{latestAI ? "AI available" : "No AI draft"}</Badge>}
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-lg border border-purple-100 bg-purple-soft/60 p-4">
                <div className="text-[11px] uppercase tracking-wider text-purple-accent font-semibold">AI Draft</div>
                <p className="mt-2 text-[14px] leading-relaxed text-ink">
                  {latestAI?.haitianCreoleText || "No AI draft has been generated for this ayah yet."}
                </p>
              </div>
              <div className="rounded-lg border border-line bg-slate-50/70 p-4">
                <div className="text-[11px] uppercase tracking-wider text-muted font-semibold">Current Translation</div>
                <p className="mt-2 text-[14px] leading-relaxed text-ink">
                  {resolved?.currentText || "Save a reviewer draft to establish the current working translation."}
                </p>
              </div>
            </div>
          </SectionCard>

          {/* Reviewer Final Translation + Translator Notes + Save Draft */}
          <SaveDraftForm
            surahNumber={surah.number}
            ayahNumber={ayah.id}
            defaultText={resolved?.currentText ?? ""}
            defaultNotes={resolved?.translatorNotes ?? ""}
            versionLabel={resolved?.currentVersionNumber ? `v${resolved.currentVersionNumber}` : undefined}
          />

          {/* Action bar */}
          <div className="flex flex-wrap items-center gap-2 bg-card rounded-xl border border-line shadow-card p-3">
            <Button variant="outline" size="sm" asChild>
              <a href={`/approved/${surah.number}`}>
                <BookMarked className="h-4 w-4" /> View Approved Reader
              </a>
            </Button>
            <div className="ml-auto">
              {resolved?.segmentId && resolved?.currentVersionId ? (
                <ReviewActionButtons
                  segmentId={resolved.segmentId}
                  versionId={resolved.currentVersionId}
                />
              ) : (
                <span className="text-[12px] text-muted">
                  No current version yet — save a draft first.
                </span>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: sidebar */}
        <div className="space-y-6">
          <SectionCard
            title="Approval & Status"
            actions={<StatusBadge status={sidebarStatus} />}
          >
            <div className="rounded-lg border border-emerald-100 bg-approval-soft/70 p-3 mb-4">
              <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-approval-ink">
                <ShieldCheck className="h-4 w-4" />
                Human approval required
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-approval-ink/75">
                AI output can assist review, but only a qualified reviewer can approve or lock final text.
              </p>
            </div>
            <ul className="text-[13px] space-y-2.5">
              <li className="flex justify-between">
                <span className="text-muted">Current version</span>
                <span className="font-medium">
                  {resolved?.currentVersionNumber ? `v${resolved.currentVersionNumber}` : "—"}
                </span>
              </li>
              <li className="flex justify-between">
                <span className="text-muted">Last update</span>
                <span>
                  {resolved?.updatedAt ? new Date(resolved.updatedAt).toLocaleString() : "—"}
                </span>
              </li>
              <li className="flex justify-between">
                <span className="text-muted">Source</span>
                <span>{resolved?.currentSourceType ?? "—"}</span>
              </li>
              <li className="flex justify-between">
                <span className="text-muted">Locked</span>
                <span className="inline-flex items-center gap-1">
                  {locked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                  {locked ? "Yes" : "No"}
                </span>
              </li>
            </ul>
          </SectionCard>

          <SectionCard
            title={<span className="inline-flex items-center gap-2"><BookOpenCheck className="h-4 w-4" /> Glossary Guidance</span>}
            subtitle="Approved terminology for this review pass"
          >
            <div className="space-y-3">
              {glossaryTerms.map((item) => (
                <div key={item.term} className="rounded-lg border border-line bg-slate-50/70 px-3 py-2.5">
                  <div className="text-[13px] font-semibold text-ink">{item.term}</div>
                  <div className="mt-1 text-[12.5px] leading-relaxed text-muted">{item.guidance}</div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard
            title={<span className="inline-flex items-center gap-2"><History className="h-4 w-4" /> Version History</span>}
            actions={
              <a href={`/version-history?surah=${surah.number}&ayah=${ayah.id}`} className="text-[12px] font-medium text-haiti-blue">
                View all
              </a>
            }
          >
            {versions.length === 0 ? (
              <p className="text-[12.5px] text-muted">No versions yet for this ayah.</p>
            ) : (
              <ol className="space-y-3">
                {versions.slice(0, 6).map((v) => (
                  <li key={v.id} className="border-l-2 border-line pl-3 -ml-px relative">
                    <span className="absolute -left-[5px] top-1 h-2 w-2 rounded-full bg-haiti-blue" />
                    <div className="flex items-center justify-between">
                      <div className="text-[13px] font-medium text-ink">v{v.versionNumber}</div>
                      {v.isCurrent && <Badge tone="green">Current</Badge>}
                      {!v.isCurrent && v.sourceType === "ai_generated" && <Badge tone="purple">AI Draft</Badge>}
                      {!v.isCurrent && v.sourceType === "human_edit" && <Badge tone="blue">Edit</Badge>}
                      {!v.isCurrent && v.sourceType === "imported" && <Badge tone="amber">Imported</Badge>}
                    </div>
                    <div className="text-[11.5px] text-muted mt-0.5">
                      {new Date(v.createdAt).toLocaleString()}
                    </div>
                    {v.changeReason && (
                      <div className="text-[12.5px] text-ink/85 mt-1">{v.changeReason}</div>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </SectionCard>

          <SectionCard
            title={<span className="inline-flex items-center gap-2"><MessagesSquare className="h-4 w-4" /> Discussion</span>}
            actions={
              <a href="/discussion-notes" className="text-[12px] font-medium text-haiti-blue">
                Open
              </a>
            }
          >
            <div className="space-y-3">
              <div className="rounded-lg border border-line bg-white px-3 py-2.5">
                <div className="text-[12.5px] font-semibold text-ink">Reviewer note</div>
                <p className="mt-1 text-[12.5px] text-muted leading-relaxed">
                  {resolved?.translatorNotes || "No translator note has been saved for this ayah."}
                </p>
              </div>
              <div className="rounded-lg border border-amber-200 bg-warning-soft px-3 py-2.5">
                <div className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-warning-ink">
                  <FileWarning className="h-3.5 w-3.5" />
                  Decision log
                </div>
                <p className="mt-1 text-[12.5px] text-warning-ink/80 leading-relaxed">
                  Record doctrinal or terminology disputes before approval.
                </p>
              </div>
              {latestHuman && (
                <div className="text-[11.5px] text-muted">
                  Last human edit: v{latestHuman.versionNumber} · {new Date(latestHuman.createdAt).toLocaleString()}
                </div>
              )}
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
