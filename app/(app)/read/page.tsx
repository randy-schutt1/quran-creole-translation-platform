import Link from "next/link";
import { BookOpen, ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { CollapsibleSection } from "@/components/shared/collapsible-section";
import { Button } from "@/components/ui/button";
import { getReaderSurahIndex, JUZ_NAMES, type ReaderSurahIndexEntry } from "@/lib/db/reader";
import { getT } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

function translationTone(
  e: ReaderSurahIndexEntry,
  t: (key: string) => string,
): { label: string; cls: string } | null {
  if (e.ayahCount > 0 && e.approvedCount >= e.ayahCount) return { label: t("reader.tone.approved"), cls: "bg-green-100 text-green-800 ring-green-200" };
  if (e.translatedCount >= e.ayahCount && e.ayahCount > 0) return { label: t("reader.tone.review"), cls: "bg-amber-100 text-amber-800 ring-amber-200" };
  if (e.translatedCount > 0) return { label: `${e.translatedCount}/${e.ayahCount}`, cls: "bg-blue-100 text-blue-800 ring-blue-200" };
  return null;
}

export default async function ReaderIndexPage() {
  const [surahs, t] = await Promise.all([getReaderSurahIndex(), getT()]);

  // Build juz → overlapping surahs from each surah's juz range.
  const juzList = Array.from({ length: 30 }, (_, i) => i + 1).map((juz) => {
    const inJuz = surahs.filter((s) => s.juzStart != null && s.juzEnd != null && juz >= s.juzStart && juz <= s.juzEnd);
    const translated = inJuz.length > 0 && inJuz.every((s) => s.translatedCount >= s.ayahCount && s.ayahCount > 0);
    return {
      juz,
      name: JUZ_NAMES[juz],
      first: inJuz[0],
      last: inJuz[inJuz.length - 1],
      hasTranslation: inJuz.some((s) => s.translatedCount > 0),
      fullyTranslated: translated,
    };
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("reader.title")}
        subtitle={t("reader.subtitle")}
      />

      {/* Start from the beginning */}
      <div className="overflow-hidden rounded-xl bg-gradient-to-br from-haiti-blue to-haiti-navy text-white shadow-card">
        <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div
              className="grid h-12 w-12 shrink-0 place-items-center rounded-full ring-2 ring-white/25"
              style={{ background: "radial-gradient(circle at 30% 30%, #F4D78A 0%, #D4AF37 55%, #9C7A1F 100%)" }}
            >
              <BookOpen className="h-6 w-6 text-haiti-navy" strokeWidth={2.25} />
            </div>
            <div>
              <h2 className="text-[18px] font-semibold">{t("reader.startTitle")}</h2>
              <p className="mt-1 max-w-prose text-[13.5px] text-white/75">
                {t("reader.startBody")}
              </p>
            </div>
          </div>
          <Button asChild size="lg" className="shrink-0 bg-white text-haiti-navy hover:bg-white/90">
            <Link href="/read/surah/1">
              {t("reader.openFatiha")} <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>

      {/* By Juz — collapsed by default; juz start mid-surah, which confuses
          readers who expect ayah 1. */}
      <CollapsibleSection title={t("reader.byJuz")} subtitle={t("reader.byJuzSub")} defaultOpen={false}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {juzList.map((j) => (
            <Link
              key={j.juz}
              href={`/read/juz/${j.juz}`}
              className="group relative flex flex-col rounded-xl border border-line bg-white p-3.5 transition-colors hover:border-haiti-blue/40 hover:bg-slate-50"
            >
              <div className="flex items-center justify-between">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-haiti-navy text-[13px] font-semibold text-white">
                  {j.juz}
                </span>
                {j.fullyTranslated ? (
                  <Sparkles className="h-4 w-4 text-amber-500" />
                ) : null}
              </div>
              <div className="mt-2 text-[13.5px] font-semibold text-ink">Juz {j.juz}</div>
              <div className="text-[11.5px] text-muted">{j.name}</div>
              {j.first ? (
                <div className="mt-1 text-[11px] text-muted/80">
                  {j.first.surahNumber === j.last?.surahNumber
                    ? j.first.nameTransliteration
                    : `${j.first.nameTransliteration} – ${j.last?.nameTransliteration}`}
                </div>
              ) : null}
            </Link>
          ))}
        </div>
      </CollapsibleSection>

      {/* By Surah — the reliable path: each surah starts at ayah 1. */}
      <CollapsibleSection title={t("reader.bySurah")} subtitle={t("reader.bySurahSub")} defaultOpen>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {surahs.map((s) => {
            const tone = translationTone(s, t);
            return (
              <Link
                key={s.surahNumber}
                href={`/read/surah/${s.surahNumber}`}
                className="group flex items-center gap-3 rounded-lg border border-line bg-white px-3 py-2.5 transition-colors hover:border-haiti-blue/40 hover:bg-slate-50"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-100 text-[12.5px] font-semibold text-haiti-navy ring-1 ring-line">
                  {s.surahNumber}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-semibold text-ink">{s.nameTransliteration}</span>
                  <span className="block truncate text-[11.5px] text-muted">
                    {s.nameEnglish} · {s.ayahCount} {t("common.ayahs")}
                  </span>
                </span>
                <span className="arabic shrink-0 text-[18px] text-ink/80">{s.nameArabic}</span>
                {tone ? (
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ${tone.cls}`}>
                    {tone.label}
                  </span>
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-transparent" />
                )}
              </Link>
            );
          })}
        </div>
      </CollapsibleSection>
    </div>
  );
}
