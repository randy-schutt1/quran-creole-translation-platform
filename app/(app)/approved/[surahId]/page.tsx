import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  BookOpen,
  Download,
  Hash,
  ChevronDown,
  ChevronRight,
  Type,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getSurahs, getSurahAyahs } from "@/lib/db";
import { BookmarkButton } from "@/components/shared/bookmark-button";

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
          <Button variant="outline" size="sm"><Type className="h-3.5 w-3.5" /> Text Size</Button>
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
        {/* Two-column reader */}
        <SectionCard
          className="xl:col-span-3"
          title={<span className="inline-flex items-center gap-2"><BookOpen className="h-4 w-4" /> Reader</span>}
          subtitle="Arabic text · Haitian Creole approved translation"
          bodyClassName="p-0"
        >
          <div className="divide-y divide-line/80">
            {ayahs.map((a) => (
              <div key={a.id} className="grid grid-cols-1 md:grid-cols-2 gap-6 px-6 py-5">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-muted text-right">آية {a.id}</div>
                  <div className="arabic text-[26px] leading-[2] text-ink mt-1" lang="ar">
                    {a.arabic}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-muted">Ayah {a.id}</div>
                  <p className="text-[15px] text-ink leading-relaxed mt-1">{a.creole}</p>
                </div>
              </div>
            ))}
          </div>
          <footer className="px-6 py-4 border-t border-line/70 flex items-center justify-between text-[12.5px] text-muted">
            <Button variant="ghost" size="sm"><ChevronDown className="h-3.5 w-3.5" /> Previous Surah</Button>
            <span>Surah {surah.number} of 114</span>
            <Button variant="ghost" size="sm">Next Surah <ChevronRight className="h-3.5 w-3.5" /></Button>
          </footer>
        </SectionCard>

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
            <ul className="grid grid-cols-4 gap-2">
              {ayahs.map((a) => (
                <li key={a.id}>
                  <button className="h-8 w-full rounded-md border border-line bg-white text-[12px] hover:bg-slate-50 inline-flex items-center justify-center gap-1">
                    <Hash className="h-3 w-3" /> {a.id}
                  </button>
                </li>
              ))}
            </ul>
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
