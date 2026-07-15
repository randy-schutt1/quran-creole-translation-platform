import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { getSurahReader } from "@/lib/db/reader";
import { getBismillahTranslation, surahHasBismillahHeader, BISMILLAH_ARABIC } from "@/lib/db/bismillah";
import { QuranReader, type ReaderGroupView } from "@/components/shared/quran-reader";
import type { Status } from "@/components/shared/status-badge";
import { getT } from "@/lib/i18n/server";
import { getAnnotationsForSurah, type AyahAnnotation } from "@/lib/db/annotations";
import { hasRole } from "@/lib/auth/roles";

export const dynamic = "force-dynamic";

export default async function SurahReaderPage({ params }: { params: Promise<{ surahId: string }> }) {
  const { surahId } = await params;
  const surahNumber = Number(surahId);
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) notFound();

  const [group, bismillahCreole, t, annotationMap, canModerate] = await Promise.all([
    getSurahReader(surahNumber),
    getBismillahTranslation(),
    getT(),
    getAnnotationsForSurah(surahNumber),
    hasRole("admin", "reviewer"),
  ]);
  if (!group) notFound();

  // Map → plain Record so it can cross into the client reader.
  const annotationsByAyah: Record<string, AyahAnnotation[]> = {};
  for (const [key, list] of annotationMap) annotationsByAyah[key] = list;

  const groupView: ReaderGroupView = {
    surahNumber: group.surahNumber,
    nameArabic: group.nameArabic,
    nameTransliteration: group.nameTransliteration,
    nameEnglish: group.nameEnglish,
    revelationPlace: group.revelationPlace,
    ayahCount: group.ayahCount,
    showBismillah: surahHasBismillahHeader(group.surahNumber),
    ayahs: group.ayahs.map((a) => ({ ...a, status: a.status as Status })),
  };

  const prev = surahNumber > 1 ? surahNumber - 1 : null;
  const next = surahNumber < 114 ? surahNumber + 1 : null;
  const revelation = group.revelationPlace ?? null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Button asChild variant="ghost" size="sm" className="text-muted">
          <Link href="/read"><ArrowLeft className="h-4 w-4" /> {t("reader.allQuran")}</Link>
        </Button>
        <span className="arabic ml-auto text-[26px] text-ink/80">{group.nameArabic}</span>
      </div>

      <PageHeader
        title={`${group.surahNumber}. ${group.nameTransliteration}`}
        subtitle={`${group.nameEnglish}${revelation ? ` · ${revelation}` : ""} · ${group.ayahCount} ${t("common.ayahs")}`}
      />

      <QuranReader
        groups={[groupView]}
        bismillahArabic={BISMILLAH_ARABIC}
        bismillahCreole={bismillahCreole}
        annotationsEnabled
        annotationsByAyah={annotationsByAyah}
        canModerate={canModerate}
      />

      {/* Prev / next surah */}
      <nav className="flex items-center justify-between gap-3 pt-1">
        {prev ? (
          <Button asChild variant="outline" size="sm">
            <Link href={`/read/surah/${prev}`}><ArrowLeft className="h-4 w-4" /> {t("ws.surah")} {prev}</Link>
          </Button>
        ) : <span />}
        <Button asChild variant="ghost" size="sm" className="text-muted">
          <Link href="/read"><BookOpen className="h-4 w-4" /> {t("reader.index")}</Link>
        </Button>
        {next ? (
          <Button asChild variant="outline" size="sm">
            <Link href={`/read/surah/${next}`}>{t("ws.surah")} {next} <ArrowRight className="h-4 w-4" /></Link>
          </Button>
        ) : <span />}
      </nav>
    </div>
  );
}
