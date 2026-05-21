import { History, Plus, Minus, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Badge } from "@/components/ui/badge";
import { listSegmentVersions, resolveSegmentForAyah } from "@/lib/db/segment";
import { getSurahAyahs } from "@/lib/db";
import { WordDiff, diffCounts } from "@/components/shared/word-diff";

export const dynamic = "force-dynamic";

export default async function VersionHistoryPage({
  searchParams,
}: {
  searchParams?: Promise<{ surah?: string; ayah?: string }>;
}) {
  const { surah: surahParam, ayah: ayahParam } = (await searchParams) ?? {};
  const surahNumber = Math.max(1, Math.min(114, Number(surahParam) || 1));
  const ayahNumber = Math.max(1, Number(ayahParam) || 1);

  const [surahPayload, resolved, versions] = await Promise.all([
    getSurahAyahs(surahNumber),
    resolveSegmentForAyah(surahNumber, ayahNumber),
    listSegmentVersions(surahNumber, ayahNumber),
  ]);
  const ayah =
    surahPayload.ayahs.find((a) => a.id === ayahNumber) ??
    surahPayload.ayahs[0];

  const newer = versions[0];
  const older = versions[1];
  const counts = newer && older
    ? diffCounts(older.haitianCreoleText, newer.haitianCreoleText)
    : { added: 0, removed: 0, changed: 0 };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Version History"
        subtitle="Track all changes and compare different versions."
      />

      {/* Top header card */}
      <form
        method="get"
        className="bg-card rounded-xl border border-line shadow-card p-4 flex flex-wrap items-end gap-4"
      >
        <div>
          <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
            Surah
          </label>
          <input
            type="number"
            name="surah"
            min={1}
            max={114}
            defaultValue={surahNumber}
            className="h-9 w-24 rounded-md border border-line bg-white px-2 text-[13px]"
          />
        </div>
        <div>
          <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
            Ayah
          </label>
          <input
            type="number"
            name="ayah"
            min={1}
            defaultValue={ayahNumber}
            className="h-9 w-24 rounded-md border border-line bg-white px-2 text-[13px]"
          />
        </div>
        <button
          type="submit"
          className="h-9 px-3 rounded-md bg-haiti-blue text-white text-[12.5px] font-medium hover:bg-haiti-navy"
        >
          Load
        </button>
        <div className="ml-auto text-right">
          <div className="text-[11.5px] uppercase tracking-wider text-muted font-medium">Surah</div>
          <div className="text-[14px] font-semibold">
            {surahPayload.surah.transliteration} ({surahPayload.surah.arabic})
          </div>
        </div>
      </form>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Timeline */}
        <SectionCard
          title={<span className="inline-flex items-center gap-2"><History className="h-4 w-4" /> Version Timeline</span>}
          subtitle={`Ayah ${surahNumber}:${ayahNumber} — reverse chronological`}
        >
          {versions.length === 0 ? (
            <p className="text-[12.5px] text-muted">No versions yet for this ayah.</p>
          ) : (
            <ol className="space-y-4">
              {versions.map((v) => (
                <li key={v.id} className="border-l-2 border-line pl-4 -ml-px relative">
                  <span className={`absolute -left-[6px] top-1 h-2.5 w-2.5 rounded-full ${
                    v.isCurrent ? "bg-approval" : "bg-haiti-blue"
                  }`} />
                  <div className="flex items-center justify-between">
                    <div className="text-[13px] font-semibold text-ink">v{v.versionNumber}</div>
                    {v.isCurrent && <Badge tone="green">Current</Badge>}
                    {!v.isCurrent && v.sourceType === "ai_generated" && <Badge tone="purple">AI Draft</Badge>}
                    {!v.isCurrent && v.sourceType === "human_edit" && <Badge tone="blue">Edit</Badge>}
                    {!v.isCurrent && v.sourceType === "imported" && <Badge tone="amber">Imported</Badge>}
                  </div>
                  <div className="text-[11.5px] text-muted mt-0.5">{new Date(v.createdAt).toLocaleString()}</div>
                  {v.changeReason && <div className="text-[12.5px] text-ink/85 mt-1">{v.changeReason}</div>}
                </li>
              ))}
            </ol>
          )}
        </SectionCard>

        {/* Diff Panel */}
        <SectionCard
          className="xl:col-span-2"
          title={newer ? `Changes in v${newer.versionNumber}${newer.isCurrent ? " (Current)" : ""}` : "Diff"}
          subtitle={older ? `Compared to v${older.versionNumber}` : "Need at least two versions to diff"}
          actions={
            <div className="inline-flex items-center gap-2">
              <Badge tone="green"><Plus className="h-3 w-3" /> {counts.added} added</Badge>
              <Badge tone="red"><Minus className="h-3 w-3" /> {counts.removed} removed</Badge>
              <Badge tone="amber"><RefreshCw className="h-3 w-3" /> {counts.changed} changed</Badge>
            </div>
          }
        >
          <div className="space-y-4">
            <div>
              <div className="text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
                Arabic Text
              </div>
              <div className="rounded-md border border-line bg-slate-50/60 px-4 py-4 text-center arabic text-[26px] leading-[2]" lang="ar">
                {ayah?.arabic ?? ""}
              </div>
            </div>
            <div>
              <div className="text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
                Haitian Creole Translation (Diff)
              </div>
              {newer && older ? (
                <WordDiff before={older.haitianCreoleText} after={newer.haitianCreoleText} />
              ) : newer ? (
                <div className="rounded-md border border-line bg-white px-3 py-2 text-[14px] leading-relaxed">
                  {newer.haitianCreoleText}
                </div>
              ) : (
                <p className="text-[12.5px] text-muted">No translation versions yet.</p>
              )}
            </div>

            {newer && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="rounded-md border border-line p-3">
                  <div className="text-[11.5px] uppercase tracking-wider text-muted font-medium">Change Details</div>
                  <ul className="text-[13px] mt-1 space-y-1">
                    <li><span className="text-muted">Source:</span> {newer.sourceType}</li>
                    <li><span className="text-muted">Date:</span> {new Date(newer.createdAt).toLocaleString()}</li>
                    <li><span className="text-muted">Change reason:</span> {newer.changeReason ?? "—"}</li>
                  </ul>
                </div>
                <div className="rounded-md border border-line p-3">
                  <div className="text-[11.5px] uppercase tracking-wider text-muted font-medium">Translator Notes</div>
                  <p className="text-[13px] mt-1">{newer.translatorNotes ?? "—"}</p>
                </div>
              </div>
            )}

            {resolved?.segmentId && (
              <div className="text-[11.5px] text-muted pt-2">
                Segment id: <code className="text-[11px]">{resolved.segmentId}</code>
              </div>
            )}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
