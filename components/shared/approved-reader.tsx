"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, Hash, Type, Columns3, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/shared/section-card";
import { cn } from "@/lib/utils";

type ReaderAyah = {
  id: number;
  arabic: string;
  creole: string;
};

export function ApprovedReader({
  surahId,
  surahNumber,
  ayahs,
}: {
  surahId: number;
  surahNumber: number;
  ayahs: ReaderAyah[];
}) {
  const [textSize, setTextSize] = useState<"comfortable" | "large">("comfortable");

  const previousSurah = Math.max(1, surahId - 1);
  const nextSurah = Math.min(114, surahId + 1);

  return (
    <SectionCard
      className="xl:col-span-3"
      title={
        <span className="inline-flex items-center gap-2">
          <Columns3 className="h-4 w-4 text-haiti-blue" />
          Approved Reader
        </span>
      }
      subtitle="Final locked Arabic source and approved Haitian Creole rendering"
      bodyClassName="p-0"
      actions={
        <Button
          variant="outline"
          size="sm"
          type="button"
          onClick={() => setTextSize((current) => current === "comfortable" ? "large" : "comfortable")}
        >
          <Type className="h-3.5 w-3.5" />
          {textSize === "comfortable" ? "Larger Text" : "Comfort Text"}
        </Button>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_86px] bg-haiti-navy px-6 py-3 text-[11.5px] font-semibold uppercase tracking-wider text-white/75">
        <div>Arabic Text</div>
        <div className="hidden md:block">Haitian Creole Translation</div>
        <div className="hidden md:block text-right">Status</div>
      </div>
      <div className="divide-y divide-line/80">
        {ayahs.map((a) => (
          <div
            key={a.id}
            id={`ayah-${a.id}`}
            className="grid grid-cols-1 md:grid-cols-[1fr_1fr_86px] gap-6 px-6 py-5 scroll-mt-24 hover:bg-blue-50/25"
          >
            <div>
              <div className="text-[11px] uppercase tracking-wider text-muted text-right">آية {a.id}</div>
              <div
                className={cn(
                  "arabic leading-[2] text-ink mt-1",
                  textSize === "large" ? "text-[32px]" : "text-[26px]",
                )}
                lang="ar"
              >
                {a.arabic}
              </div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-muted">Ayah {a.id}</div>
              <p className={cn("text-ink leading-relaxed mt-1", textSize === "large" ? "text-[18px]" : "text-[15px]")}>
                {a.creole}
              </p>
            </div>
            <div className="flex md:justify-end">
              <span className="mt-1 inline-flex h-7 items-center gap-1.5 rounded-full bg-gold-soft px-2.5 text-[11px] font-semibold text-gold-ink ring-1 ring-amber-200">
                <CheckCircle2 className="h-3 w-3" />
                Locked
              </span>
            </div>
          </div>
        ))}
      </div>
      <footer className="px-6 py-4 border-t border-line/70 flex items-center justify-between text-[12.5px] text-muted">
        <Button asChild variant="ghost" size="sm">
          <Link href={`/approved/${previousSurah}`}>
            <ChevronDown className="h-3.5 w-3.5 rotate-90" /> Previous Surah
          </Link>
        </Button>
        <span>Surah {surahNumber} of 114</span>
        <Button asChild variant="ghost" size="sm">
          <Link href={`/approved/${nextSurah}`}>
            Next Surah <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </footer>
    </SectionCard>
  );
}

export function QuickAyahNavigation({ ayahs }: { ayahs: ReaderAyah[] }) {
  return (
    <ul className="grid grid-cols-4 gap-2">
      {ayahs.map((a) => (
        <li key={a.id}>
          <a
            href={`#ayah-${a.id}`}
            className="h-8 w-full rounded-md border border-line bg-white text-[12px] hover:bg-slate-50 inline-flex items-center justify-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Hash className="h-3 w-3" /> {a.id}
          </a>
        </li>
      ))}
    </ul>
  );
}
