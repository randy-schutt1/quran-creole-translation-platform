import {
  BookOpen,
  Bell,
  ChevronLeft,
  ChevronRight,
  Copy,
  Sparkles,
  LayoutDashboard,
  ListChecks,
  History,
  MoreHorizontal,
  ShieldCheck,
  MessageSquareText,
  Save,
} from "lucide-react";
import Link from "next/link";
import { ReviewActionButtons } from "@/components/shared/review-action-buttons";
import { SaveDraftForm } from "@/components/shared/save-draft-form";
import { getSurahs, getSurahAyahs } from "@/lib/db";
import { resolveSegmentForAyah, listSegmentVersions } from "@/lib/db/segment";
import { hasWriteAccess } from "@/lib/auth/roles";

export const dynamic = "force-dynamic";

export default async function MobileReviewerPage({
  searchParams,
}: {
  searchParams?: Promise<{ surah?: string; ayah?: string }>;
}) {
  const { surah: surahParam, ayah: ayahParam } = (await searchParams) ?? {};
  const surahNumber = Math.max(1, Math.min(114, Number(surahParam) || 1));
  const ayahNumber = Math.max(1, Number(ayahParam) || 1);

  const [surahs, surahPayload, resolved, versions, canWrite] = await Promise.all([
    getSurahs(),
    getSurahAyahs(surahNumber),
    resolveSegmentForAyah(surahNumber, ayahNumber),
    listSegmentVersions(surahNumber, ayahNumber),
    hasWriteAccess(),
  ]);
  const surah = surahs.find((s) => s.number === surahNumber) ?? surahs[0];
  const ayah =
    surahPayload.ayahs.find((a) => a.id === ayahNumber) ?? surahPayload.ayahs[0];
  const prevAyah = ayahNumber > 1 ? ayahNumber - 1 : null;
  const nextAyah = ayah && ayah.id < surahPayload.ayahs.length ? ayah.id + 1 : null;

  const latestAI = versions.find((v) => v.sourceType === "ai_generated");
  const progressPct = surah?.progress ?? 0;

  return (
    <div className="min-h-screen bg-haiti-navy/95 flex justify-center">
      <div className="w-full max-w-md bg-bg min-h-screen shadow-pop">
        <header className="sticky top-0 z-20 bg-haiti-navy text-white">
          <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-gold text-haiti-navy grid place-items-center">
              <BookOpen className="h-4 w-4" />
            </div>
            <div className="leading-tight">
              <div className="text-[13px] font-semibold">Haitian Creole</div>
              <div className="text-[11px] text-white/65 -mt-0.5">Qur&apos;an Meanings Review</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href={`/surahs/${surahNumber}`} className="h-8 px-3 rounded-md border border-white/15 bg-white/10 text-[11.5px] inline-flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5" /> Open
            </Link>
            <Link href="/review-queue" className="h-8 w-8 grid place-items-center rounded-md border border-white/15 bg-white/10">
              <Bell className="h-3.5 w-3.5" />
            </Link>
          </div>
          </div>
        </header>

        <main className="px-4 py-4 space-y-4">
          <div className="rounded-xl bg-white border border-line shadow-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider font-semibold text-haiti-blue">Mobile Reviewer</p>
                <h1 className="mt-1 text-[20px] font-semibold text-ink">
                  {surah?.transliteration ?? "Surah"} · Ayah {surahNumber}:{ayah?.id ?? "—"}
                </h1>
                <p className="text-[12px] text-muted">Arabic source, AI draft, final translation, and review decision.</p>
              </div>
              <span className="rounded-full bg-approval-soft px-2.5 py-1 text-[11px] font-semibold text-approval-ink inline-flex items-center gap-1">
                <ShieldCheck className="h-3 w-3" /> Human
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-white p-3 shadow-card">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-medium">
                Surah {surahNumber} ({surah?.transliteration ?? "—"}) Progress
              </span>
              <span className="tabular-nums text-muted">{progressPct}%</span>
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div className="h-full bg-haiti-blue" style={{ width: `${progressPct}%` }} />
            </div>
          </div>

          <div className="flex items-center justify-between text-[12.5px] rounded-lg border border-line bg-white px-3 py-2">
            {prevAyah ? (
              <Link href={`/m/review?surah=${surahNumber}&ayah=${prevAyah}`} className="inline-flex items-center gap-1 text-muted">
                <ChevronLeft className="h-3.5 w-3.5" /> Prev · {surahNumber}:{prevAyah}
              </Link>
            ) : (
              <span className="text-muted/50">—</span>
            )}
            <span className="text-ink font-medium">Ayah {surahNumber}:{ayah?.id ?? "—"}</span>
            {nextAyah ? (
              <Link href={`/m/review?surah=${surahNumber}&ayah=${nextAyah}`} className="inline-flex items-center gap-1 text-muted">
                Next · {surahNumber}:{nextAyah} <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <span className="text-muted/50">—</span>
            )}
          </div>

          <section className="rounded-xl border border-line bg-white p-4 shadow-card">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-wider text-muted font-medium">Arabic Text</span>
              <button className="text-[11px] text-haiti-blue inline-flex items-center gap-1" disabled title="Copy">
                <Copy className="h-3 w-3" /> Copy
              </button>
            </div>
            <div className="arabic text-[24px] leading-[2] mt-2 text-center text-ink" lang="ar">
              {ayah?.arabic ?? ""}
            </div>
          </section>

          <section className="rounded-xl border border-purple-100 bg-white p-4 shadow-card">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-purple-accent font-medium inline-flex items-center gap-1">
                  <Sparkles className="h-3 w-3" /> AI Draft v{latestAI?.versionNumber ?? "—"}
                </span>
              </div>
              <p className="text-[13.5px] text-ink mt-1.5 leading-relaxed">
                {latestAI?.haitianCreoleText || "No AI draft has been generated for this ayah yet."}
              </p>
          </section>

          {!canWrite && (
            <section className="rounded-xl border border-amber-200 bg-amber-50 p-4 shadow-card">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-amber-800">
                <ShieldCheck className="h-4 w-4" />
                Read-only access
              </div>
              <p className="mt-1 text-[12.5px] text-amber-800/90">
                You can review translations and add discussion-note comments, but
                cannot edit or approve.
              </p>
            </section>
          )}

          {/* Reviewer save draft */}
          {ayah && canWrite && (
            <SaveDraftForm
              surahNumber={surahNumber}
              ayahNumber={ayah.id}
              defaultText={resolved?.currentText ?? ""}
              defaultNotes={resolved?.translatorNotes ?? ""}
              versionLabel={resolved?.currentVersionNumber ? `v${resolved.currentVersionNumber}` : undefined}
            />
          )}

          {canWrite && (
          <section className="rounded-xl border border-line bg-white p-4 shadow-card">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-ink">
              <MessageSquareText className="h-4 w-4 text-haiti-blue" />
              Reviewer Comment
            </div>
            <textarea
              className="mt-3 min-h-[82px] w-full rounded-md border border-line bg-white px-3 py-2 text-[13.5px] outline-none focus:ring-2 focus:ring-ring"
              placeholder="Add a short review note before approval..."
              defaultValue={resolved?.translatorNotes ?? ""}
              aria-label="Reviewer comment"
            />
            <div className="mt-2 inline-flex items-center gap-1.5 text-[11.5px] text-muted">
              <Save className="h-3 w-3" />
              Notes are preserved with the next saved draft.
            </div>
          </section>
          )}

          {/* Action buttons — real segment + version */}
          {canWrite && (
          <div className="rounded-xl border border-line bg-white p-3 shadow-card">
            {resolved?.segmentId && resolved?.currentVersionId ? (
              <ReviewActionButtons
                segmentId={resolved.segmentId}
                versionId={resolved.currentVersionId}
              />
            ) : (
              <p className="text-[12px] text-muted">
                Save a draft before approving.
              </p>
            )}
          </div>
          )}

          <nav className="grid grid-cols-5 gap-1 py-2 border-t border-line mt-4 -mx-4 px-4 bg-white">
            {[
              { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
              { icon: BookOpen, label: "Surahs", href: "/surahs" },
              { icon: ListChecks, label: "Review Queue", href: "/review-queue", active: true },
              { icon: History, label: "History", href: "/version-history" },
              { icon: MoreHorizontal, label: "More", href: "/admin" },
            ].map((t) => (
              <Link
                key={t.label}
                href={t.href}
                className={`flex flex-col items-center gap-0.5 py-1.5 rounded-md text-[10.5px] ${
                  t.active ? "text-haiti-blue" : "text-muted"
                }`}
              >
                <t.icon className="h-4 w-4" />
                {t.label}
              </Link>
            ))}
          </nav>
        </main>
      </div>
    </div>
  );
}
