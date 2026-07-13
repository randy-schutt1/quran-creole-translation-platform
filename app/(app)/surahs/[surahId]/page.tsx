import Link from "next/link";
import { notFound } from "next/navigation";
import { TrendingUp, ArrowLeft, ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/shared/status-badge";
import { BismillahHeader } from "@/components/shared/bismillah-header";
import { AyahPicker } from "@/components/shared/ayah-picker";
import { AyahWorkbench } from "@/components/shared/ayah-workbench";
import { AyahStatusGrid, type AyahCellStatus } from "@/components/shared/ayah-status-grid";
import { getSurahs, getSurahAyahs } from "@/lib/db";
import { resolveSegmentForAyah } from "@/lib/db/segment";
import { getBismillahTranslation, surahHasBismillahHeader } from "@/lib/db/bismillah";
import { getRefAyah } from "@/lib/reference";
import { hasWriteAccess } from "@/lib/auth/roles";
import {
  isAIConfigured,
  resolveAITextGenerationConfig,
} from "@/lib/ai/provider";
import { getT } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

/**
 * Simplified Surah Review Workspace.
 *
 * Intentionally lean: one ayah at a time, one decision flow. Surah-level
 * data (full ayah list, glossary, version history, approve / reject) is
 * accessible from the dedicated pages in the sidebar; this page exists to
 * read the Arabic, generate / accept / edit the Haitian Creole, and move
 * on to the next ayah.
 */
export default async function SurahReviewWorkspace({
  params,
  searchParams,
}: {
  params: Promise<{ surahId: string }>;
  searchParams?: Promise<{ ayah?: string; from?: string }>;
}) {
  const { surahId } = await params;
  const { ayah: ayahParam, from } = (await searchParams) ?? {};

  const surahs = await getSurahs();
  const surah =
    surahs.find((s) => String(s.id) === surahId || String(s.number) === surahId) ?? surahs[0];
  if (!surah) return notFound();

  const surahPayload = await getSurahAyahs(surah.number);
  const ayahs = surahPayload.ayahs;
  const requestedAyahNumber = Number(ayahParam);
  const ayah =
    ayahs.find((a) => a.id === requestedAyahNumber) ?? ayahs[0] ?? null;
  if (!ayah) return notFound();

  const [resolved, aiConfig, aiEnabled, bismillahTranslation, canWrite] = await Promise.all([
    resolveSegmentForAyah(surah.number, ayah.id),
    resolveAITextGenerationConfig(),
    isAIConfigured(),
    getBismillahTranslation(),
    hasWriteAccess(),
  ]);

  // KNOWN status set for the badge
  const KNOWN = new Set([
    "not_started", "ai_drafted", "awaiting_review", "in_review", "needs_revision",
    "needs_discussion", "approved", "approved_pending_lock", "final_locked", "published",
  ]);
  const rawStatus = resolved?.segmentStatus ?? ayah.status;
  const status = (KNOWN.has(rawStatus as string)
    ? rawStatus
    : "not_started") as import("@/components/shared/status-badge").Status;

  const showBismillah = surahHasBismillahHeader(surah.number) && ayah.id === 1;

  const prevSurah = surah.number > 1 ? surah.number - 1 : null;
  const nextSurah = surah.number < 114 ? surah.number + 1 : null;

  const t = await getT();

  // Contextual back target — depends on where the reviewer arrived from.
  const back =
    from === "queue"
      ? { href: "/review-queue", label: t("ws.backToQueue") }
      : from === "read"
        ? { href: `/read/surah/${surah.number}`, label: t("ws.backToReading") }
        : { href: "/surahs", label: t("ws.back") };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Back to surah list + surah-to-surah navigation */}
      <div className="flex items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted">
          <Link href={back.href}><ArrowLeft className="h-4 w-4" /> {back.label}</Link>
        </Button>
        <div className="inline-flex items-center gap-2">
          {prevSurah ? (
            <Button asChild variant="outline" size="sm">
              <Link href={`/surahs/${prevSurah}`} title={`${t("ws.surah")} ${prevSurah}`}>
                <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">{t("ws.previous")}</span> {t("ws.surah")}
              </Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">{t("ws.previous")}</span> {t("ws.surah")}
            </Button>
          )}
          {nextSurah ? (
            <Button asChild variant="outline" size="sm">
              <Link href={`/surahs/${nextSurah}`} title={`${t("ws.surah")} ${nextSurah}`}>
                <span className="hidden sm:inline">{t("ws.next")}</span> {t("ws.surah")} <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              <span className="hidden sm:inline">{t("ws.next")}</span> {t("ws.surah")} <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Surah header */}
      <PageHeader
        title={
          <span className="inline-flex items-center gap-3">
            <span className="text-haiti-blue">{surah.number}.</span>
            <span>{surah.transliteration}</span>
            <span className="arabic text-[20px] text-muted" lang="ar">
              {surah.arabic}
            </span>
          </span>
        }
        subtitle={`${surah.english} · ${surah.ayahs} ${t("common.ayahs")}`}
        actions={
          <div className="inline-flex items-center gap-2">
            <Badge tone="blue">
              <TrendingUp className="h-3 w-3 mr-1" />
              {t("ws.complete", { n: surah.progress })}
            </Badge>
            <StatusBadge status={status} />
          </div>
        }
      />

      {/* Surah progress bar */}
      <div className="rounded-xl border border-line bg-white px-5 py-3.5 shadow-card">
        <div className="flex items-center justify-between text-[12px] mb-1.5">
          <span className="text-muted">{t("ws.surahProgress")}</span>
          <span className="font-semibold tabular-nums">{surah.progress}%</span>
        </div>
        <Progress value={surah.progress} className="h-2" />
      </div>

      {/* Ayah completion grid — see at a glance which ayahs are still incomplete */}
      <AyahStatusGrid
        surahNumber={surah.number}
        currentAyah={ayah.id}
        from={from ?? "surahs"}
        defaultOpen={false}
        cells={ayahs.map((a) => ({
          ayahNumber: a.id,
          status: (a.status ?? "not_started") as AyahCellStatus,
        }))}
      />

      {/* Ayah picker */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <AyahPicker
          surahNumber={surah.number}
          currentAyah={ayah.id}
          totalAyahs={ayahs.length}
        />
        <div className="text-[12px] text-muted">
          {t("ws.translatingAyah", { n: ayah.id, total: ayahs.length })}
        </div>
      </div>

      {/* Bismillah header — fixed across all surahs except 1 and 9 */}
      {showBismillah && (
        <BismillahHeader
          surahNumber={surah.number}
          translation={bismillahTranslation}
        />
      )}

      {/* The workbench */}
      <AyahWorkbench
        surahNumber={surah.number}
        ayahNumber={ayah.id}
        arabic={ayah.arabic}
        frenchReference={getRefAyah("fr", surah.number, ayah.id)}
        englishReference={getRefAyah("en", surah.number, ayah.id)}
        status={String(status)}
        latestAIText={resolved?.latestAIText ?? null}
        currentText={resolved?.currentText ?? null}
        currentSourceType={resolved?.currentSourceType ?? null}
        currentNotes={resolved?.translatorNotes ?? null}
        aiEnabled={aiEnabled}
        defaultModel={aiConfig.model}
        canWrite={canWrite}
      />

      {/* Surah-to-surah navigation (bottom) */}
      <nav className="flex items-center justify-between gap-2 border-t border-line/70 pt-4">
        {prevSurah ? (
          <Button asChild variant="outline" size="sm">
            <Link href={`/surahs/${prevSurah}`}><ArrowLeft className="h-4 w-4" /> {t("ws.prevSurah")}</Link>
          </Button>
        ) : <span />}
        <Button asChild variant="ghost" size="sm" className="text-muted">
          <Link href={back.href}>{back.label}</Link>
        </Button>
        {nextSurah ? (
          <Button asChild variant="outline" size="sm">
            <Link href={`/surahs/${nextSurah}`}>{t("ws.nextSurah")} <ArrowRight className="h-4 w-4" /></Link>
          </Button>
        ) : <span />}
      </nav>
    </div>
  );
}
