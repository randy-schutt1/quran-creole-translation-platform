import Link from "next/link";
import { BookOpen, Upload, Check, FileText, AlertCircle, Clock } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getRecentImports, getAyahForImport, getSurahForImport } from "@/lib/db/import";
import { ImportForm } from "@/components/shared/import-form";

function timeAgo(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.round(ms / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return `${d}d ago`;
}

export default async function ImportPage({
  searchParams,
}: {
  searchParams: Promise<{ surah?: string; ayah?: string; ok?: string; v?: string }>;
}) {
  const { surah: surahParam, ayah: ayahParam, ok, v } = await searchParams;
  const surahNumber = Math.max(1, Math.min(114, Number(surahParam) || 1));
  const ayahNumber = Math.max(1, Number(ayahParam) || 1);

  const [surah, ayah, recent] = await Promise.all([
    getSurahForImport(surahNumber),
    getAyahForImport(surahNumber, ayahNumber),
    getRecentImports(15),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Imam Import"
        subtitle="Bring in Haitian Creole translation work the imam has prepared. Import one ayah, CSV/TSV from Excel, or document text for AI-assisted mapping — every saved row becomes a preserved version."
        actions={
          <div className="inline-flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/version-history">
                <FileText className="h-3.5 w-3.5" /> Version History
              </Link>
            </Button>
          </div>
        }
      />

      {ok === "1" && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-900 flex items-start gap-2">
          <Check className="h-4 w-4 mt-0.5 shrink-0 text-emerald-700" />
          <div>
            <div className="font-semibold">Imported successfully</div>
            <div className="text-emerald-800/80">
              Saved as version {v} for Surah {surahNumber}:{ayahNumber}.
            </div>
          </div>
        </div>
      )}
      {ok === "0" && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-haiti-red flex items-start gap-2">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <div>
            <div className="font-semibold">Import failed</div>
            <div className="text-haiti-red/85">
              {decodeURIComponent(v ?? "Unknown error")}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <SectionCard
          className="xl:col-span-2"
          title={
            <span className="inline-flex items-center gap-2">
              <Upload className="h-4 w-4" /> New Import
            </span>
          }
          subtitle="Pick a surah + ayah, paste the Haitian Creole translation, and save."
        >
          {surah ? (
            <div className="rounded-md bg-slate-50 border border-line p-4 mb-4">
              <div className="flex items-baseline justify-between gap-3">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-muted font-medium">
                    Currently Selected
                  </div>
                  <div className="text-base font-semibold text-ink mt-0.5">
                    {surah.surah_number}. {surah.name_transliteration}{" "}
                    <span className="text-muted font-normal">— {surah.name_english}</span>
                  </div>
                  <div className="text-[12.5px] text-muted mt-0.5">
                    Ayah {ayahNumber} of {surah.ayah_count}
                  </div>
                </div>
                <Badge tone="blue">Surah {surahNumber}:{ayahNumber}</Badge>
              </div>
              {ayah ? (
                <div className="mt-3 arabic text-[22px] leading-[2] text-ink text-right" lang="ar">
                  {ayah.arabic_text}
                </div>
              ) : (
                <div className="mt-3 text-[12.5px] text-muted italic">
                  Arabic source for this ayah hasn&apos;t been imported yet. Save the translation
                  anyway and the ayah will be referenced once data is in.
                </div>
              )}
            </div>
          ) : null}

          <ImportForm
            defaultSurah={surahNumber}
            defaultAyah={ayahNumber}
            maxAyah={surah?.ayah_count ?? 286}
          />
        </SectionCard>

        <SectionCard
          title={<span className="inline-flex items-center gap-2"><Clock className="h-4 w-4" /> Recent Imports</span>}
          subtitle={recent.length === 0 ? "No imports yet." : `${recent.length} most recent`}
        >
          {recent.length === 0 ? (
            <div className="text-[13px] text-muted italic">
              When the imam saves a translation here, it appears in this list and in Version History.
            </div>
          ) : (
            <ul className="space-y-3">
              {recent.map((r) => (
                <li
                  key={r.id}
                  className="rounded-md border border-line p-3 hover:bg-slate-50/60"
                >
                  <div className="flex items-center justify-between text-[12px]">
                    <Link
                      href={`/import?surah=${r.surahNumber}&ayah=${r.ayahNumber}`}
                      className="font-semibold text-haiti-blue hover:underline"
                    >
                      Surah {r.surahNumber}:{r.ayahNumber}
                    </Link>
                    <div className="inline-flex items-center gap-2">
                      <Badge tone="gray">v{r.versionNumber}</Badge>
                      {r.isCurrent && <Badge tone="green">current</Badge>}
                    </div>
                  </div>
                  <p className="text-[13px] text-ink mt-1.5 line-clamp-3">
                    {r.textPreview}
                  </p>
                  <div className="text-[11.5px] text-muted mt-1.5">
                    {timeAgo(r.createdAt)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title={<span className="inline-flex items-center gap-2"><BookOpen className="h-4 w-4" /> How this works</span>}
      >
        <ol className="space-y-2 text-[13px] text-ink/85 list-decimal pl-5">
          <li>
            <strong>History is preserved.</strong> Every save creates a new version row.
            Earlier versions stay intact (the database physically blocks edits to old text).
          </li>
          <li>
            <strong>Marked as current.</strong> By default the new version becomes the current
            translation for that ayah. The Surah Library, Review Queue, and Approved views
            all pick this up.
          </li>
          <li>
            <strong>Progress is approval-based.</strong> If the imam marks a bulk import as
            completed work, each mapped ayah is saved, approved, and counted in the dashboard
            progress totals. Otherwise it stays in review.
          </li>
          <li>
            <strong>Excel and documents.</strong> Export spreadsheets from Excel as CSV/TSV, or
            paste document text into AI-assisted mapping so the platform can extract ayah rows
            before saving them.
          </li>
        </ol>
      </SectionCard>
    </div>
  );
}
