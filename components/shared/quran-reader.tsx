"use client";

import { useState } from "react";
import Link from "next/link";
import { SquarePen } from "lucide-react";
import { cn } from "@/lib/utils";
import { StatusBadge, type Status } from "@/components/shared/status-badge";
import { useT } from "@/components/i18n/i18n-provider";
import {
  ReferenceToggles,
  useReference,
} from "@/components/shared/reference-provider";
import { AnnotatableAyah } from "@/components/shared/annotatable-ayah";
import type { AyahAnnotation } from "@/lib/db/annotations";

export type ReaderMode = "both" | "arabic" | "creole";

export interface ReaderAyahView {
  surahNumber: number;
  ayahNumber: number;
  arabic: string;
  creole: string;
  french: string;
  english: string;
  status: Status;
}

export interface ReaderGroupView {
  surahNumber: number;
  nameArabic: string;
  nameTransliteration: string;
  nameEnglish: string;
  revelationPlace: string | null;
  ayahCount: number;
  /** Whether to render a bismillah line above ayah 1 (false for Al-Fatihah & At-Tawbah). */
  showBismillah: boolean;
  ayahs: ReaderAyahView[];
}

const MODES: { value: ReaderMode; labelKey: string }[] = [
  { value: "both", labelKey: "reader.mode.both" },
  { value: "arabic", labelKey: "reader.mode.arabic" },
  { value: "creole", labelKey: "reader.mode.creole" },
];

const SIZES: { value: "normal" | "large"; label: string }[] = [
  { value: "normal", label: "A" },
  { value: "large", label: "A+" },
];

export function QuranReader({
  groups,
  bismillahArabic,
  bismillahCreole,
  showGroupHeaders = false,
  initialMode = "both",
  annotationsEnabled = false,
  annotationsByAyah,
  canModerate = false,
}: {
  groups: ReaderGroupView[];
  bismillahArabic: string;
  bismillahCreole: string;
  /** Show a surah header card before each group (used by the juz / continuous readers). */
  showGroupHeaders?: boolean;
  initialMode?: ReaderMode;
  /** When true, each ayah becomes a comment/highlight surface instead of a link to the workbench. */
  annotationsEnabled?: boolean;
  /** Annotations keyed by `"<surah>:<ayah>"`. */
  annotationsByAyah?: Record<string, AyahAnnotation[]>;
  /** Reviewer/admin: can resolve/delete comments and jump to the workbench. */
  canModerate?: boolean;
}) {
  const t = useT();
  const { shown } = useReference();
  const [mode, setMode] = useState<ReaderMode>(initialMode);
  const [size, setSize] = useState<"normal" | "large">("normal");

  const showArabic = mode !== "creole";
  const showCreole = mode !== "arabic";

  return (
    <div className="space-y-5">
      {/* Sticky control bar */}
      <div className="sticky top-0 z-10 -mx-1 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line/70 bg-white/90 px-4 py-2.5 backdrop-blur">
        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {MODES.map((m) => (
            <button
              key={m.value}
              onClick={() => setMode(m.value)}
              className={cn(
                "rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors",
                mode === m.value ? "bg-white text-haiti-navy shadow-sm ring-1 ring-line" : "text-muted hover:text-ink",
              )}
            >
              {t(m.labelKey)}
            </button>
          ))}
        </div>
        <div className="inline-flex items-center gap-2">
          <ReferenceToggles />
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {SIZES.map((s) => (
              <button
                key={s.value}
                onClick={() => setSize(s.value)}
                className={cn(
                  "rounded-md px-3 py-1.5 font-medium transition-colors",
                  s.value === "large" ? "text-[15px]" : "text-[12px]",
                  size === s.value ? "bg-white text-haiti-navy shadow-sm ring-1 ring-line" : "text-muted hover:text-ink",
                )}
                aria-label={s.value === "large" ? "Larger text" : "Normal text"}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {groups.map((g) => (
        <div key={g.surahNumber} className="space-y-3">
          {showGroupHeaders ? (
            <div
              id={`surah-${g.surahNumber}`}
              className="scroll-mt-20 rounded-xl bg-gradient-to-b from-haiti-blue to-haiti-navy px-5 py-4 text-white shadow-sm"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-white/60">{t("ws.surah")} {g.surahNumber}</div>
                  <div className="text-[17px] font-semibold leading-tight">{g.nameTransliteration}</div>
                  <div className="text-[12px] text-white/70">
                    {g.nameEnglish}
                    {g.revelationPlace ? ` · ${g.revelationPlace}` : ""} · {g.ayahCount} {t("common.ayahs")}
                  </div>
                </div>
                <div className="arabic text-[28px] leading-none text-gold-soft">{g.nameArabic}</div>
              </div>
            </div>
          ) : null}

          {/* Bismillah line */}
          {g.showBismillah ? (
            <div className="rounded-xl border border-line/70 bg-white px-6 py-4 text-center">
              {showArabic ? (
                <div className={cn("arabic leading-[2] text-ink", size === "large" ? "text-[30px]" : "text-[24px]")}>
                  {bismillahArabic}
                </div>
              ) : null}
              {showCreole ? (
                <div className="mt-1 text-[14px] italic text-muted">
                  {bismillahCreole || "Nan non Allah, Ki Gen Anpil Mizèrikòd, Ki Plen Mizèrikòd."}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Ayahs */}
          <div className="overflow-hidden rounded-xl border border-line/70 bg-white">
            {annotationsEnabled
              ? g.ayahs.map((a, i) => (
                  <div key={a.ayahNumber} className={cn(i > 0 && "border-t border-line/60")}>
                    <AnnotatableAyah
                      surahNumber={a.surahNumber}
                      ayahNumber={a.ayahNumber}
                      arabic={a.arabic}
                      creole={a.creole}
                      showArabic={showArabic}
                      showCreole={showCreole}
                      size={size}
                      status={a.status}
                      english={a.english}
                      french={a.french}
                      showEnglish={Boolean(shown.en)}
                      showFrench={Boolean(shown.fr)}
                      annotations={annotationsByAyah?.[`${a.surahNumber}:${a.ayahNumber}`] ?? []}
                      canModerate={canModerate}
                    />
                  </div>
                ))
              : g.ayahs.map((a, i) => {
              const pending = !a.creole || !a.creole.trim();
              return (
                <Link
                  key={a.ayahNumber}
                  id={`ayah-${a.surahNumber}-${a.ayahNumber}`}
                  href={`/surahs/${a.surahNumber}?ayah=${a.ayahNumber}&from=read`}
                  title={`Review ${a.surahNumber}:${a.ayahNumber}`}
                  className={cn(
                    "group block scroll-mt-20 px-5 py-4 sm:px-6 transition-colors hover:bg-slate-50/70 focus-visible:outline-none focus-visible:bg-slate-50",
                    i > 0 && "border-t border-line/60",
                  )}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="inline-grid h-7 min-w-7 place-items-center rounded-full bg-gold-soft px-2 text-[12px] font-semibold text-gold-ink ring-1 ring-amber-200">
                      {a.surahNumber}:{a.ayahNumber}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="hidden items-center gap-1 text-[11px] font-medium text-haiti-blue group-hover:inline-flex">
                        <SquarePen className="h-3.5 w-3.5" /> {t("reader.review")}
                      </span>
                      <StatusBadge status={a.status} />
                    </span>
                  </div>

                  {showArabic ? (
                    <p
                      dir="rtl"
                      lang="ar"
                      className={cn("arabic text-right leading-[2.1] text-ink", size === "large" ? "text-[32px]" : "text-[26px]")}
                    >
                      {a.arabic}
                    </p>
                  ) : null}

                  {showCreole ? (
                    pending ? (
                      <p className={cn("italic text-muted", showArabic && "mt-2")}>{t("reader.pending")}</p>
                    ) : (
                      <p
                        className={cn(
                          "text-ink leading-relaxed",
                          showArabic && "mt-2",
                          size === "large" ? "text-[18px]" : "text-[15.5px]",
                        )}
                      >
                        {a.creole}
                      </p>
                    )
                  ) : null}

                  {shown.en && a.english ? (
                    <div className="mt-2.5 border-l-2 border-emerald-500/30 pl-3">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700/70">
                        English · réf. (Saheeh Int’l)
                      </div>
                      <p
                        lang="en"
                        className={cn(
                          "mt-0.5 italic text-muted leading-relaxed",
                          size === "large" ? "text-[16px]" : "text-[14px]",
                        )}
                      >
                        {a.english}
                      </p>
                    </div>
                  ) : null}

                  {shown.fr && a.french ? (
                    <div className="mt-2.5 border-l-2 border-haiti-blue/30 pl-3">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-haiti-blue/70">
                        Français · réf. (Hamidullah)
                      </div>
                      <p
                        lang="fr"
                        className={cn(
                          "mt-0.5 italic text-muted leading-relaxed",
                          size === "large" ? "text-[16px]" : "text-[14px]",
                        )}
                      >
                        {a.french}
                      </p>
                    </div>
                  ) : null}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
