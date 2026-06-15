"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, LayoutGrid } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/components/i18n/i18n-provider";

export type AyahCellStatus =
  | "not_started"
  | "ai_drafted"
  | "awaiting_review"
  | "in_review"
  | "needs_revision"
  | "needs_discussion"
  | "approved"
  | "approved_pending_lock"
  | "final_locked"
  | "published";

export interface AyahCell {
  ayahNumber: number;
  status: AyahCellStatus;
}

// Bucket the many statuses into the colours the user asked for.
type Bucket = "approved" | "awaiting" | "revision" | "discussion" | "drafted" | "none";

function bucketOf(status: AyahCellStatus): Bucket {
  switch (status) {
    case "approved":
    case "approved_pending_lock":
    case "final_locked":
    case "published":
      return "approved";
    case "awaiting_review":
    case "in_review":
      return "awaiting";
    case "needs_revision":
      return "revision";
    case "needs_discussion":
      return "discussion";
    case "ai_drafted":
      return "drafted";
    default:
      return "none";
  }
}

const bucketStyle: Record<Bucket, string> = {
  approved: "bg-emerald-500 text-white ring-emerald-600 hover:bg-emerald-600",
  awaiting: "bg-amber-400 text-amber-950 ring-amber-500 hover:bg-amber-500",
  revision: "bg-red-500 text-white ring-red-600 hover:bg-red-600",
  discussion: "bg-violet-500 text-white ring-violet-600 hover:bg-violet-600",
  drafted: "bg-blue-500 text-white ring-blue-600 hover:bg-blue-600",
  none: "bg-slate-200 text-slate-600 ring-slate-300 hover:bg-slate-300",
};

const legend: { bucket: Bucket; key: string }[] = [
  { bucket: "approved", key: "grid.legend.approved" },
  { bucket: "awaiting", key: "grid.legend.awaiting" },
  { bucket: "revision", key: "grid.legend.revision" },
  { bucket: "discussion", key: "grid.legend.discussion" },
  { bucket: "drafted", key: "grid.legend.drafted" },
  { bucket: "none", key: "grid.legend.none" },
];

export function AyahStatusGrid({
  surahNumber,
  cells,
  currentAyah,
  from = "grid",
  defaultOpen = true,
}: {
  surahNumber: number;
  cells: AyahCell[];
  currentAyah?: number;
  from?: string;
  defaultOpen?: boolean;
}) {
  const t = useT();
  const [open, setOpen] = useState(defaultOpen);

  const counts = cells.reduce<Record<Bucket, number>>(
    (acc, c) => {
      acc[bucketOf(c.status)] += 1;
      return acc;
    },
    { approved: 0, awaiting: 0, revision: 0, discussion: 0, drafted: 0, none: 0 },
  );
  const incomplete = cells.length - counts.approved;

  return (
    <div className="rounded-xl border border-line bg-white shadow-card">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-3 px-5 py-3.5"
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-ink">
          <LayoutGrid className="h-4 w-4 text-haiti-blue" />
          {t("grid.title")}
        </span>
        <span className="flex items-center gap-3">
          <span className="text-[12px] font-medium text-muted">
            {incomplete > 0
              ? `${counts.approved}/${cells.length} · ${incomplete} ${t("grid.leftToApprove")}`
              : t("grid.allApproved")}
          </span>
          <ChevronDown className={cn("h-4 w-4 text-muted transition-transform", open && "rotate-180")} />
        </span>
      </button>

      {open ? (
        <div className="border-t border-line/70 px-5 py-4">
          {/* Legend */}
          <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1.5">
            {legend.map((l) => (
              <span key={l.bucket} className="inline-flex items-center gap-1.5 text-[11.5px] text-muted">
                <span className={cn("h-3 w-3 rounded-sm", bucketStyle[l.bucket].split(" ")[0])} />
                {t(l.key)}
                <span className="tabular-nums text-slate-400">({counts[l.bucket]})</span>
              </span>
            ))}
          </div>

          {/* Grid */}
          <div className="flex flex-wrap gap-1.5">
            {cells.map((c) => (
              <Link
                key={c.ayahNumber}
                href={`/surahs/${surahNumber}?ayah=${c.ayahNumber}&from=${from}`}
                title={`${t("ws.ayah")} ${c.ayahNumber} — ${t(legend.find((l) => l.bucket === bucketOf(c.status))!.key)}`}
                className={cn(
                  "grid h-8 w-8 place-items-center rounded-md text-[11px] font-semibold tabular-nums ring-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                  bucketStyle[bucketOf(c.status)],
                  currentAyah === c.ayahNumber && "ring-2 ring-offset-2 ring-haiti-navy",
                )}
              >
                {c.ayahNumber}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
