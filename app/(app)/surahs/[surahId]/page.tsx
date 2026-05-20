import {
  Loader2,
  Clock,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  Save,
  Check,
  Undo2,
  X,
  Sparkles,
  History,
  BookMarked,
  MessagesSquare,
  Lock,
} from "lucide-react";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { KpiCard } from "@/components/shared/kpi-card";
import { SectionCard } from "@/components/shared/section-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { surahs, alFatihah } from "@/lib/mock/surahs";
import { fatihaVersions } from "@/lib/mock/versions";

export default async function SurahReviewWorkspace({
  params,
}: {
  params: Promise<{ surahId: string }>;
}) {
  const { surahId } = await params;
  const surah = surahs.find((s) => String(s.id) === surahId) ?? surahs[0];
  if (!surah) return notFound();

  const ayah = alFatihah.ayahs[1]; // ayah 2 — used in design

  return (
    <div className="space-y-6">
      <PageHeader
        title="Surah Review Workspace"
        subtitle={`Reviewing ${surah.transliteration} (${surah.arabic}) — ${surah.english}`}
      />

      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
        <KpiCard label="Surah Progress"    value={`${surah.progress}%`} icon={TrendingUp}    tone="blue" />
        <KpiCard label="Awaiting Review"   value={5}                    icon={Clock}         tone="amber" />
        <KpiCard label="Needs Revision"    value={1}                    icon={AlertTriangle} tone="red" />
        <KpiCard label="Approved Segments" value={0}                    icon={CheckCircle2}  tone="green" />
        <KpiCard label="Surah Completion"  value="14%"                  icon={Loader2}       tone="purple" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* LEFT: ayah picker */}
        <SectionCard
          title="Surah Segments"
          subtitle={`${surah.transliteration} · ${surah.english}`}
        >
          <ul className="space-y-2">
            {alFatihah.ayahs.map((a) => (
              <li
                key={a.id}
                className={`rounded-md border px-3 py-2 cursor-pointer transition-colors ${
                  a.id === ayah.id
                    ? "border-haiti-blue/30 bg-blue-50/50"
                    : "border-line hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-medium text-ink">Ayah {a.id}</span>
                  <StatusBadge status={a.status} />
                </div>
              </li>
            ))}
          </ul>
        </SectionCard>

        {/* CENTER: workspace */}
        <div className="xl:col-span-1 space-y-6">
          {/* Arabic ayah card */}
          <SectionCard
            title={`Surah ${surah.transliteration} (${surah.arabic})`}
            subtitle={`Ayah ${ayah.id} of ${alFatihah.ayahs.length}`}
            actions={<StatusBadge status={ayah.status} />}
          >
            <div className="py-8 px-4 text-center">
              <div className="arabic text-[34px] leading-[2] text-ink" lang="ar">
                {ayah.arabic}
              </div>
            </div>
          </SectionCard>

          {/* AI Draft */}
          <SectionCard
            title={
              <span className="inline-flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-purple-accent" />
                AI Draft Translation (Haitian Creole)
              </span>
            }
            subtitle="Generated draft — not authoritative until reviewed."
          >
            <div className="rounded-md border border-line bg-slate-50/60 px-3 py-2.5 text-[14px] text-ink leading-relaxed">
              {ayah.creole}
            </div>
            <div className="mt-2 flex items-center gap-2 text-[11.5px] text-muted">
              <Sparkles className="h-3.5 w-3.5" />
              GPT-4o · v1 · 92% confidence
            </div>
          </SectionCard>

          {/* Reviewer Final Translation */}
          <SectionCard
            title="Reviewer Final Translation (Haitian Creole)"
            subtitle="Your authoritative translation. Saving creates a new version."
          >
            <Textarea
              defaultValue={ayah.creole}
              className="min-h-[110px] text-[14px]"
              placeholder="Tape tradiksyon final ou la..."
            />
            <div className="mt-2 flex items-center justify-between text-[11.5px] text-muted">
              <span>Auto-saves to draft. Approval requires explicit action.</span>
              <span>v4 · edited 12m ago</span>
            </div>
          </SectionCard>

          {/* Translator Notes */}
          <SectionCard title="Translator Notes" subtitle="Internal context for reviewers — not exported.">
            <Textarea
              className="min-h-[80px] text-[14px]"
              placeholder="Add any notes for the imam or other reviewers..."
              defaultValue="Considered 'kreyasyon' vs 'mond yo'. 'kreyasyon' covers the broader meaning of 'al-`alamin' across schools."
            />
          </SectionCard>

          {/* Action bar */}
          <div className="flex flex-wrap items-center gap-2 bg-card rounded-xl border border-line shadow-card p-3">
            <Button variant="outline" size="sm">
              <BookMarked className="h-4 w-4" /> View Surah Overview
            </Button>
            <div className="ml-auto flex flex-wrap gap-2">
              <Button variant="outline" size="sm"><Save className="h-4 w-4" /> Save Draft</Button>
              <Button variant="approve" size="sm"><Check className="h-4 w-4" /> Approve</Button>
              <Button variant="destructive" size="sm"><Undo2 className="h-4 w-4" /> Needs Revision</Button>
              <Button variant="ghost" size="sm"><X className="h-4 w-4" /> Reject</Button>
            </div>
          </div>
        </div>

        {/* RIGHT: sidebar */}
        <div className="space-y-6">
          <SectionCard
            title="Approval &amp; Status"
            actions={<StatusBadge status="in_review" />}
          >
            <ul className="text-[13px] space-y-2.5">
              <li className="flex justify-between"><span className="text-muted">Current version</span><span className="font-medium">v4</span></li>
              <li className="flex justify-between"><span className="text-muted">Last edit</span><span>May 20, 2026</span></li>
              <li className="flex justify-between"><span className="text-muted">Reviewer</span><span>Imam Reviewer</span></li>
              <li className="flex justify-between"><span className="text-muted">Locked</span><span className="inline-flex items-center gap-1"><Lock className="h-3 w-3" />No</span></li>
            </ul>
          </SectionCard>

          <SectionCard
            title={<span className="inline-flex items-center gap-2"><History className="h-4 w-4" /> Version History</span>}
            actions={<a href="/version-history" className="text-[12px] font-medium text-haiti-blue">View all</a>}
          >
            <ol className="space-y-3">
              {fatihaVersions.map((v) => (
                <li key={v.id} className="border-l-2 border-line pl-3 -ml-px relative">
                  <span className="absolute -left-[5px] top-1 h-2 w-2 rounded-full bg-haiti-blue" />
                  <div className="flex items-center justify-between">
                    <div className="text-[13px] font-medium text-ink">{v.label}</div>
                    {v.status === "current" && <Badge tone="green">Current</Badge>}
                    {v.status === "draft" && <Badge tone="purple">AI Draft</Badge>}
                    {v.status === "review" && <Badge tone="blue">Review</Badge>}
                    {v.status === "edit" && <Badge tone="amber">Edit</Badge>}
                  </div>
                  <div className="text-[11.5px] text-muted mt-0.5">
                    {v.author} · {v.date}
                  </div>
                  <div className="text-[12.5px] text-ink/85 mt-1">{v.summary}</div>
                </li>
              ))}
            </ol>
          </SectionCard>

          <SectionCard
            title={<span className="inline-flex items-center gap-2"><BookMarked className="h-4 w-4" /> Glossary Touches</span>}
            subtitle="Terms used in this ayah"
          >
            <ul className="space-y-2.5">
              <li className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[13px] font-medium text-ink">Allah</div>
                  <div className="text-[11.5px] text-muted">Untranslated · approved</div>
                </div>
                <Badge tone="green">Approved</Badge>
              </li>
              <li className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[13px] font-medium text-ink">Rabb</div>
                  <div className="text-[11.5px] text-muted">→ Senyè</div>
                </div>
                <Badge tone="green">Approved</Badge>
              </li>
              <li className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[13px] font-medium text-ink">al-`alamin</div>
                  <div className="text-[11.5px] text-muted">→ kreyasyon (vs mond yo)</div>
                </div>
                <Badge tone="amber">In Review</Badge>
              </li>
            </ul>
          </SectionCard>

          <SectionCard
            title={<span className="inline-flex items-center gap-2"><MessagesSquare className="h-4 w-4" /> Discussion / Comments</span>}
            actions={<Button size="sm" variant="outline">Add note</Button>}
          >
            <ul className="space-y-3 text-[13px]">
              <li className="rounded-md border border-line p-2.5">
                <div className="flex items-center justify-between text-[11.5px] text-muted">
                  <span className="font-medium text-ink">Imam Reviewer</span>
                  <span>1h ago</span>
                </div>
                <p className="mt-1 text-ink">
                  &quot;kreyasyon&quot; lines up better with classical tafsir.
                  Keep it; add a footnote about &quot;mond yo&quot; as alternative.
                </p>
              </li>
              <li className="rounded-md border border-line p-2.5">
                <div className="flex items-center justify-between text-[11.5px] text-muted">
                  <span className="font-medium text-ink">Abdar</span>
                  <span>2h ago</span>
                </div>
                <p className="mt-1 text-ink">
                  Updated wording for natural Creole cadence.
                </p>
              </li>
            </ul>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
