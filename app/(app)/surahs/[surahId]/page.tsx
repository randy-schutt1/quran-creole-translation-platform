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

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* LEFT: ayah picker */}
        <SectionCard
          title="Surah Segments"
          subtitle={`${surah.transliteration} · ${surah.english}`}
        >
          <ul className="space-y-2">
            {ayahs.map((a) => (
              <li key={a.id}>
                <a
                  href={`?ayah=${a.id}`}
                  className={`block rounded-md border px-3 py-2 transition-colors ${
                    a.id === ayah.id
                      ? "border-haiti-blue/30 bg-blue-50/50"
                      : "border-line hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-medium text-ink">Ayah {a.id}</span>
                    <StatusBadge status={a.status} />
                  </div>
                </a>
              </li>
            ))}
          </ul>
        </SectionCard>

        {/* CENTER: workspace */}
        <div className="xl:col-span-1 space-y-6">
          {/* Arabic ayah card */}
          <SectionCard
            title={`Surah ${surah.transliteration} (${surah.arabic})`}
            subtitle={`Ayah ${ayah.id} of ${ayahs.length}`}
            actions={<StatusBadge status={sidebarStatus} />}
          >
            <div className="py-8 px-4 text-center">
              <div className="arabic text-[34px] leading-[2] text-ink" lang="ar">
                {ayah.arabic}
              </div>
            </div>
          </SectionCard>

          {/* Current translation (if any) */}
          {resolved?.currentText && (
            <SectionCard
              title={
                <span className="inline-flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-purple-accent" />
                  Current Translation (Haitian Creole)
                </span>
              }
              subtitle={`Version ${resolved.currentVersionNumber} · source: ${resolved.currentSourceType ?? "—"}`}
            >
              <div className="rounded-md border border-line bg-slate-50/60 px-3 py-2.5 text-[14px] text-ink leading-relaxed">
                {resolved.currentText}
              </div>
            </SectionCard>
          )}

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
            title="Approval &amp; Status"
            actions={<StatusBadge status={sidebarStatus} />}
          >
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
            <p className="text-[12.5px] text-muted">
              Per-ayah discussion threads are tracked under the Discussion Notes page.
            </p>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
