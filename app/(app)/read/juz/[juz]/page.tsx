import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { getJuzReader, JUZ_NAMES } from "@/lib/db/reader";
import { getBismillahTranslation, surahHasBismillahHeader, BISMILLAH_ARABIC } from "@/lib/db/bismillah";
import { QuranReader, type ReaderGroupView } from "@/components/shared/quran-reader";
import type { Status } from "@/components/shared/status-badge";
import { getT } from "@/lib/i18n/server";
import { getAnnotationsForSurahs, type AyahAnnotation } from "@/lib/db/annotations";
import { hasRole } from "@/lib/auth/roles";

export const dynamic = "force-dynamic";

export default async function JuzReaderPage({ params }: { params: Promise<{ juz: string }> }) {
  const { juz: juzParam } = await params;
  const juz = Number(juzParam);
  if (!Number.isInteger(juz) || juz < 1 || juz > 30) notFound();

  const [groups, bismillahCreole, t, canModerate] = await Promise.all([
    getJuzReader(juz),
    getBismillahTranslation(),
    getT(),
    hasRole("admin", "reviewer"),
  ]);

  // Annotations for every surah that appears in this juz (one query).
  const annotationMap = await getAnnotationsForSurahs(groups.map((g) => g.surahNumber));
  const annotationsByAyah: Record<string, AyahAnnotation[]> = {};
  for (const [key, list] of annotationMap) annotationsByAyah[key] = list;

  // A juz can begin mid-surah; only show a bismillah for a surah when this juz
  // contains that surah's ayah 1.
  const groupViews: ReaderGroupView[] = groups.map((g) => {
    const startsHere = g.ayahs.some((a) => a.ayahNumber === 1);
    return {
      surahNumber: g.surahNumber,
      nameArabic: g.nameArabic,
      nameTransliteration: g.nameTransliteration,
      nameEnglish: g.nameEnglish,
      revelationPlace: g.revelationPlace,
      ayahCount: g.ayahCount,
      showBismillah: startsHere && surahHasBismillahHeader(g.surahNumber),
      ayahs: g.ayahs.map((a) => ({ ...a, status: a.status as Status })),
    };
  });

  const prev = juz > 1 ? juz - 1 : null;
  const next = juz < 30 ? juz + 1 : null;
  const totalAyahs = groups.reduce((n, g) => n + g.ayahs.length, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Button asChild variant="ghost" size="sm" className="text-muted">
          <Link href="/read"><ArrowLeft className="h-4 w-4" /> {t("reader.allQuran")}</Link>
        </Button>
      </div>

      <PageHeader
        title={`Juz ${juz} · ${JUZ_NAMES[juz]}`}
        subtitle={
          groups.length
            ? `${groups.length} ${t("nav.surahs")} · ${totalAyahs} ${t("common.ayahs")} — ${groups[0]!.nameTransliteration} → ${groups[groups.length - 1]!.nameTransliteration}`
            : t("reader.noAyahs")
        }
      />

      {groupViews.length ? (
        <QuranReader
          groups={groupViews}
          bismillahArabic={BISMILLAH_ARABIC}
          bismillahCreole={bismillahCreole}
          showGroupHeaders
          annotationsEnabled
          annotationsByAyah={annotationsByAyah}
          canModerate={canModerate}
        />
      ) : (
        <p className="rounded-xl border border-line bg-white p-6 text-center text-muted">
          {t("reader.noData")}
        </p>
      )}

      <nav className="flex items-center justify-between gap-3 pt-1">
        {prev ? (
          <Button asChild variant="outline" size="sm">
            <Link href={`/read/juz/${prev}`}><ArrowLeft className="h-4 w-4" /> Juz {prev}</Link>
          </Button>
        ) : <span />}
        <Button asChild variant="ghost" size="sm" className="text-muted">
          <Link href="/read"><BookOpen className="h-4 w-4" /> {t("reader.index")}</Link>
        </Button>
        {next ? (
          <Button asChild variant="outline" size="sm">
            <Link href={`/read/juz/${next}`}>Juz {next} <ArrowRight className="h-4 w-4" /></Link>
          </Button>
        ) : <span />}
      </nav>
    </div>
  );
}
