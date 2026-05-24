import { Sparkles, Check, SlidersHorizontal, ShieldAlert, BookOpen } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { getSurahAyahs } from "@/lib/db";
import { resolveSegmentForAyah, listSegmentVersions } from "@/lib/db/segment";
import { AIGenerateButton } from "@/components/shared/ai-generate-button";
import { SendToReviewButton } from "@/components/shared/send-to-review-button";
import { AIInspector } from "@/components/shared/ai-inspector";
import {
  getAIModelCandidates,
  isAIConfigured,
  resolveAITextGenerationConfig,
} from "@/lib/ai/provider";

export const dynamic = "force-dynamic";

export default async function AIDraftsPage({
  searchParams,
}: {
  searchParams?: Promise<{ surah?: string; ayah?: string }>;
}) {
  const { surah: surahParam, ayah: ayahParam } = (await searchParams) ?? {};
  const surahNumber = Math.max(1, Math.min(114, Number(surahParam) || 1));
  const ayahNumber = Math.max(1, Number(ayahParam) || 1);

  const [surahPayload, modelCandidates, aiConfig, aiEnabled] = await Promise.all([
    getSurahAyahs(surahNumber),
    getAIModelCandidates(),
    resolveAITextGenerationConfig(),
    isAIConfigured(),
  ]);
  const ayahs = surahPayload.ayahs;
  const selected =
    ayahs.find((a) => a.id === ayahNumber) ?? ayahs[0] ?? null;

  const [resolved, versions] = await Promise.all([
    selected ? resolveSegmentForAyah(surahNumber, selected.id) : Promise.resolve(null),
    selected ? listSegmentVersions(surahNumber, selected.id) : Promise.resolve([]),
  ]);
  const latestAIVersion = versions.find((v) => v.sourceType === "ai_generated");

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Drafts Workspace"
        subtitle="Generate, review, and manage AI translation drafts before sending to review."
      />

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-6">
        <SectionCard
          title={<span className="inline-flex items-center gap-2"><Sparkles className="h-4 w-4 text-purple-accent" /> Generate AI Draft</span>}
          subtitle={`Drafts use ${aiConfig.provider}; choose a model per run to compare outputs without code changes.`}
          actions={<Badge tone="purple">{aiConfig.model}</Badge>}
        >
          <AIGenerateButton
            defaultSurah={surahNumber}
            defaultAyah={ayahNumber}
            modelCandidates={modelCandidates}
            defaultModel={aiConfig.model}
            defaultTemperature={aiConfig.temperature}
            aiEnabled={aiEnabled}
          />
        </SectionCard>

        <SectionCard
          title={<span className="inline-flex items-center gap-2"><SlidersHorizontal className="h-4 w-4" /> Draft Controls</span>}
          subtitle="Reference-aligned review settings"
        >
          <div className="grid grid-cols-2 gap-3 text-[12.5px]">
            <div className="rounded-lg border border-line bg-slate-50 px-3 py-2">
              <div className="text-muted">Style</div>
              <div className="font-semibold text-ink">Clear Creole</div>
            </div>
            <div className="rounded-lg border border-line bg-slate-50 px-3 py-2">
              <div className="text-muted">Tone</div>
              <div className="font-semibold text-ink">Scholarly</div>
            </div>
            <div className="rounded-lg border border-line bg-slate-50 px-3 py-2">
              <div className="text-muted">References</div>
              <div className="font-semibold text-ink">Glossary</div>
            </div>
            <div className="rounded-lg border border-line bg-slate-50 px-3 py-2">
              <div className="text-muted">Approval</div>
              <div className="font-semibold text-ink">Human only</div>
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Drafts list */}
        <SectionCard
          className="xl:col-span-3"
          title={`Generated Drafts — ${surahPayload.surah.transliteration}`}
          subtitle="Select an ayah, compare generated output, then send only suitable drafts to review."
          actions={
            selected ? (
              <SendToReviewButton surahNumber={surahNumber} ayahNumber={selected.id} />
            ) : null
          }
          bodyClassName="p-0"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-haiti-navy text-[11.5px] uppercase tracking-wider text-white/75">
                <tr>
                  <th className="text-left font-medium px-5 py-2.5">Ayah</th>
                  <th className="text-left font-medium px-2 py-2.5">Arabic Text (Preview)</th>
                  <th className="text-left font-medium px-2 py-2.5">Status</th>
                  <th className="text-right font-medium px-5 py-2.5">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/80">
                {ayahs.map((a) => (
                  <tr
                    key={a.id}
                    className={a.id === selected?.id ? "bg-blue-50/40" : "hover:bg-slate-50/60"}
                  >
                    <td className="px-5 py-3 tabular-nums font-medium">
                      {surahNumber}:{a.id}
                    </td>
                    <td className="px-2 py-3 arabic text-[16px] max-w-[420px] truncate" lang="ar">
                      {a.arabic}
                    </td>
                    <td className="px-2 py-3"><StatusBadge status={a.status} /></td>
                    <td className="px-5 py-3 text-right">
                      <a
                        href={`?surah=${surahNumber}&ayah=${a.id}`}
                        className="inline-flex items-center justify-center h-8 px-3 rounded-md border border-line text-[12.5px] hover:bg-slate-50"
                      >
                        Open
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <footer className="px-5 py-3 border-t border-line/70 text-[12.5px] text-muted flex items-center justify-between">
            <span>Showing {ayahs.length} ayahs of Surah {surahNumber}.</span>
            <span className="inline-flex items-center gap-1.5"><ShieldAlert className="h-3.5 w-3.5" /> AI cannot approve final text.</span>
          </footer>
          {ayahs.length > 0 && (
            <div className="px-5 py-2.5 bg-approval-soft text-approval-ink text-[12.5px] inline-flex items-center gap-2 w-full border-t border-emerald-100">
              <Check className="h-3.5 w-3.5" />
              Selected: ayah {selected?.id ?? "—"} · last AI version v{latestAIVersion?.versionNumber ?? "—"}
            </div>
          )}
        </SectionCard>

        {/* Inspector */}
        <div className="xl:col-span-2 space-y-6">
          {selected ? (
            <SectionCard
              title={<span className="inline-flex items-center gap-2"><BookOpen className="h-4 w-4" /> Ayah {surahNumber}:{selected.id}</span>}
              subtitle="Draft inspector, alternatives, notes, and reviewer handoff"
              actions={
                <div className="inline-flex items-center gap-2">
                  <span className="text-[11.5px] text-muted">Latest AI version</span>
                  <Badge tone="purple">v{latestAIVersion?.versionNumber ?? "—"}</Badge>
                </div>
              }
            >
              <div className="text-center py-4">
                <div className="arabic text-[26px] leading-[2] text-ink" lang="ar">{selected.arabic}</div>
              </div>

              <AIInspector
                surahNumber={surahNumber}
                ayahNumber={selected.id}
                latestAIText={latestAIVersion?.haitianCreoleText ?? ""}
                latestAIVersionNumber={latestAIVersion?.versionNumber ?? null}
                currentText={resolved?.currentText ?? null}
                modelCandidates={modelCandidates}
                defaultModel={aiConfig.model}
                defaultTemperature={aiConfig.temperature}
                aiEnabled={aiEnabled}
              />
            </SectionCard>
          ) : (
            <SectionCard title="No ayahs">
              <p className="text-[12.5px] text-muted">
                Surah {surahNumber} has no imported ayahs yet.
              </p>
            </SectionCard>
          )}
        </div>
      </div>
    </div>
  );
}
