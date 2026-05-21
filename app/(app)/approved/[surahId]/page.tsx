import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  Download,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getSurahs, getSurahAyahs } from "@/lib/db";
import { BookmarkButton } from "@/components/shared/bookmark-button";
import { ApprovedReader, QuickAyahNavigation } from "@/components/shared/approved-reader";

export default async function ApprovedSurahReaderPage({
  params,
}: {
  params: Promise<{ surahId: string }>;
}) {
  const { surahId } = await params;
  const surahs = await getSurahs();
  const surah = surahs.find((s) => String(s.id) === surahId || String(s.number) === surahId) ?? surahs[0]!;
  const alFatihah = await getSurahAyahs(surah.number);
  const ayahs = alFatihah.ayahs;

  return (
    <div className="space-y-6">
      {/* Header with back + locked badge */}
      <div className="flex flex-wrap items-center gap-3">
        <Button asChild variant="ghost" size="sm" className="text-muted">
          <Link href="/approved"><ArrowLeft className="h-4 w-4" /> Back to Approved</Link>
        </Button>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-soft text-gold-ink ring-1 ring-amber-300/70 pl-1 pr-2.5 py-0.5 text-xs font-semibold">
          <span
            className="h-5 w-5 rounded-full grid place-items-center text-haiti-navy"
            style={{
              background:
                "radial-gradient(circle at 30% 30%, #F4D78A 0%, #D4AF37 55%, #9C7A1F 100%)",
            }}
          >
            <CheckCircle2 className="h-3 w-3" strokeWidth={2.5} />
          </span>
          Approved &amp; Locked
        </span>
        <div className="ml-auto inline-flex items-center gap-2">
          <BookmarkButton surahNumber={surah.number} />
          <a href={`/api/export?type=approved_content&format=pdf`} download>
            <Button variant="outline" size="sm"><Download className="h-3.5 w-3.5" /> Export</Button>
          </a>
        </div>
      </div>

      <PageHeader
        title={`${surah.number}. ${surah.transliteration}`}
        subtitle={`${surah.arabic} · ${surah.english} · ${surah.revelation} · ${surah.ayahs} ayahs`}
      />

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        <ApprovedReader surahId={surah.id} surahNumber={surah.number} ayahs={ayahs} />

        {/* Sidebar */}
        <div className="space-y-6">
          <SectionCard title="Surah Overview">
            <ul className="text-[13px] space-y-2">
              <li className="flex justify-between"><span className="text-muted">Revelation</span><span>{surah.revelation}</span></li>
              <li className="flex justify-between"><span className="text-muted">Ayahs</span><span className="tabular-nums">{surah.ayahs}</span></li>
              <li className="flex justify-between"><span className="text-muted">Order</span><span>{surah.number}</span></li>
              <li className="flex justify-between"><span className="text-muted">Juz</span><span>1 of 30</span></li>
              <li className="flex justify-between"><span className="text-muted">Approved</span><span>May 20, 2026</span></li>
            </ul>
            <div className="mt-3 text-[12.5px] text-muted">
              The Opening · al-Fatihah opens the Qur&apos;an and is recited in every unit of salah.
            </div>
          </SectionCard>

          <SectionCard title="Key Themes">
            <div className="flex flex-wrap gap-1.5">
              {["Tawhid", "Praise of Allah", "Mercy", "Guidance", "Worship", "Judgment"].map((t) => (
                <Badge key={t} tone="blue">{t}</Badge>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Quick Navigation">
            <QuickAyahNavigation ayahs={ayahs} />
          </SectionCard>

          <div className="rounded-xl border border-amber-200 bg-gold-soft p-4 text-center">
            <div className="inline-flex items-center gap-2 text-gold-ink font-semibold">
              <Lock className="h-4 w-4" /> FINAL · APPROVED
            </div>
            <p className="text-[12px] text-gold-ink/80 mt-1">
              This surah has been reviewed, approved, and locked. Edits require admin unlock.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
