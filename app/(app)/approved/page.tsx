import Link from "next/link";
import { CheckCircle2, Lock, Download } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { getSurahs } from "@/lib/db";

export default async function ApprovedListPage() {
  const surahs = await getSurahs();
  const approved = surahs.filter((s) => s.status === "approved");
  return (
    <div className="space-y-6">
      <PageHeader
        title="Approved Sections"
        subtitle="Surahs that have completed the review and approval workflow."
        actions={
          <Button variant="outline" size="sm">
            <Download className="h-3.5 w-3.5" /> Export Approved (PDF)
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {approved.map((s) => (
          <Link
            key={s.id}
            href={`/approved/${s.id}`}
            className="bg-card rounded-xl border border-line shadow-card p-5 hover:shadow-pop transition-shadow"
          >
            <div className="flex items-center justify-between">
              <div className="h-9 w-9 rounded-md bg-gold/15 text-gold-ink grid place-items-center ring-1 ring-amber-200 text-[13px] font-semibold tabular-nums">
                {s.number}
              </div>
              <StatusBadge status={s.status} />
            </div>
            <div className="arabic text-2xl text-ink mt-3" lang="ar">{s.arabic}</div>
            <div className="text-[14px] font-semibold mt-1">{s.transliteration}</div>
            <div className="text-[12px] text-muted">{s.english} · {s.ayahs} ayahs</div>
            <div className="mt-4 inline-flex items-center gap-1.5 text-[11.5px] text-approval-ink">
              <CheckCircle2 className="h-3.5 w-3.5" /> Approved May 20, 2026
              <Lock className="h-3.5 w-3.5 ml-2 text-gold-ink" /> Final Locked
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
