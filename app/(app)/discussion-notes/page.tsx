import { MessagesSquare, CheckCircle2, Clock, AlertTriangle, Plus, Filter } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { KpiCard } from "@/components/shared/kpi-card";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { discussions, discussionTotals } from "@/lib/mock/discussions";

const statusTone = {
  open:      "amber",
  in_review: "blue",
  decided:   "green",
  closed:    "gray",
} as const;

const statusLabel = {
  open: "Open",
  in_review: "In Review",
  decided: "Decided",
  closed: "Closed",
} as const;

const impactTone = { high: "red", medium: "amber", low: "gray" } as const;

export default function DiscussionNotesPage() {
  const featured = discussions[2];
  return (
    <div className="space-y-6">
      <PageHeader
        title="Discussion Notes / Decision Log"
        subtitle="Track discussion, capture decisions, and document rationale for clarity and consistency."
        actions={<Button size="sm"><Plus className="h-3.5 w-3.5" /> New Discussion</Button>}
      />

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <KpiCard label="Total Discussions" value={discussionTotals.total}         icon={MessagesSquare} tone="blue" />
        <KpiCard label="Decisions Made"    value={discussionTotals.decisionsMade} icon={CheckCircle2}   tone="green" />
        <KpiCard label="Open"              value={discussionTotals.open}          icon={Clock}          tone="amber" />
        <KpiCard label="Pending"           value={discussionTotals.pending}       icon={Clock}          tone="purple" />
        <KpiCard label="High Impact"       value={discussionTotals.highImpact}    icon={AlertTriangle}  tone="red" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <SectionCard
          className="xl:col-span-2"
          title="Discussions"
          actions={<Button variant="outline" size="sm"><Filter className="h-3.5 w-3.5" /> Filters</Button>}
          bodyClassName="p-0"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50/70 text-[11.5px] uppercase tracking-wider text-muted">
                <tr>
                  <th className="text-left font-medium px-5 py-2.5">Title</th>
                  <th className="text-left font-medium px-2 py-2.5">Surah / Ayah</th>
                  <th className="text-left font-medium px-2 py-2.5">Type</th>
                  <th className="text-left font-medium px-2 py-2.5">Status</th>
                  <th className="text-left font-medium px-2 py-2.5">Participants</th>
                  <th className="text-left font-medium px-2 py-2.5">Impact</th>
                  <th className="text-right font-medium px-5 py-2.5">Last Activity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/80">
                {discussions.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 font-medium text-ink max-w-[260px] truncate">{d.title}</td>
                    <td className="px-2 py-3 text-muted">{d.surah}</td>
                    <td className="px-2 py-3"><Badge tone="blue">{d.type}</Badge></td>
                    <td className="px-2 py-3"><Badge tone={statusTone[d.status]}>{statusLabel[d.status]}</Badge></td>
                    <td className="px-2 py-3 text-[12px] text-muted">{d.participants.join(", ")}</td>
                    <td className="px-2 py-3"><Badge tone={impactTone[d.decisionImpact]}>{d.decisionImpact}</Badge></td>
                    <td className="px-5 py-3 text-right text-[12px] text-muted">{d.lastActivity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard
          title="Featured Discussion"
          subtitle={featured.surah}
          actions={<Badge tone={statusTone[featured.status]}>{statusLabel[featured.status]}</Badge>}
        >
          <h3 className="text-[14px] font-semibold text-ink">{featured.title}</h3>
          <p className="text-[13px] text-ink/85 mt-1">{featured.preview}</p>
          <div className="mt-3 flex items-center gap-2 text-[11.5px] text-muted">
            <span className="font-medium text-ink">Participants:</span> {featured.participants.join(", ")}
          </div>
          <hr className="my-4 border-line" />
          <h4 className="text-[12px] uppercase tracking-wider text-muted font-medium mb-2">
            Recent comments
          </h4>
          <ul className="space-y-3 text-[13px]">
            <li>
              <div className="flex items-center justify-between text-[11.5px]">
                <span className="font-medium text-ink">Imam Reviewer</span>
                <span className="text-muted">2h ago</span>
              </div>
              <p className="text-ink/85 mt-0.5">
                We agreed on the literal translation with a tafsir footnote — adding to glossary.
              </p>
            </li>
            <li>
              <div className="flex items-center justify-between text-[11.5px]">
                <span className="font-medium text-ink">Abdar</span>
                <span className="text-muted">3h ago</span>
              </div>
              <p className="text-ink/85 mt-0.5">
                Updating the glossary entry to reflect that decision.
              </p>
            </li>
          </ul>
          <Button size="sm" variant="outline" className="mt-4 w-full">Open Discussion</Button>
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <SectionCard title="Type Breakdown">
          <ul className="space-y-3 text-[13px]">
            <li className="flex items-center justify-between"><span>Terminology</span><span className="text-muted tabular-nums">48</span></li>
            <li className="flex items-center justify-between"><span>Theology</span><span className="text-muted tabular-nums">32</span></li>
            <li className="flex items-center justify-between"><span>Style</span><span className="text-muted tabular-nums">26</span></li>
            <li className="flex items-center justify-between"><span>Meaning</span><span className="text-muted tabular-nums">22</span></li>
          </ul>
        </SectionCard>
        <SectionCard title="Participation Overview">
          <ul className="space-y-3 text-[13px]">
            <li className="flex items-center justify-between"><span>Imam Reviewer</span><span className="text-muted tabular-nums">92 contributions</span></li>
            <li className="flex items-center justify-between"><span>Abdar</span><span className="text-muted tabular-nums">86 contributions</span></li>
            <li className="flex items-center justify-between"><span>Sheikh Y.</span><span className="text-muted tabular-nums">14 contributions</span></li>
            <li className="flex items-center justify-between"><span>Other reviewers</span><span className="text-muted tabular-nums">9</span></li>
          </ul>
        </SectionCard>
        <SectionCard title="Decision Impact">
          <ul className="space-y-3 text-[13px]">
            <li className="flex items-center justify-between"><span>High impact (locked policies)</span><span className="text-muted tabular-nums">18</span></li>
            <li className="flex items-center justify-between"><span>Medium impact</span><span className="text-muted tabular-nums">9</span></li>
            <li className="flex items-center justify-between"><span>Low impact</span><span className="text-muted tabular-nums">4</span></li>
          </ul>
        </SectionCard>
      </div>
    </div>
  );
}
