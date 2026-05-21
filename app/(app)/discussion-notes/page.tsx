import { MessagesSquare, CheckCircle2, Clock, AlertTriangle, Filter } from "lucide-react";
import { NewDiscussionButton } from "@/components/shared/new-discussion-button";
import { DeleteButton } from "@/components/shared/delete-button";
import { PageHeader } from "@/components/shared/page-header";
import { KpiCard } from "@/components/shared/kpi-card";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Donut, DonutLegend, type DonutSlice } from "@/components/shared/charts";
import { Avatar, AvatarStack } from "@/components/shared/avatar";
import { getDiscussions, getDiscussionTotals } from "@/lib/db";

const typeBreakdown: DonutSlice[] = [
  { label: "Terminology", value: 48, color: "#00209F" },
  { label: "Theology",    value: 32, color: "#7C3AED" },
  { label: "Style",       value: 26, color: "#D4AF37" },
  { label: "Meaning",     value: 22, color: "#15803D" },
];

const decisionImpact: DonutSlice[] = [
  { label: "High impact",   value: 18, color: "#D21034" },
  { label: "Medium impact", value: 9,  color: "#D97706" },
  { label: "Low impact",    value: 4,  color: "#94A3B8" },
];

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

export default async function DiscussionNotesPage() {
  const [discussions, discussionTotals] = await Promise.all([
    getDiscussions(),
    getDiscussionTotals(),
  ]);
  const featured = discussions[2] ?? discussions[0];
  return (
    <div className="space-y-6">
      <PageHeader
        title="Discussion Notes / Decision Log"
        subtitle="Track discussion, capture decisions, and document rationale for clarity and consistency."
        actions={<NewDiscussionButton />}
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
                  <th className="text-right font-medium px-5 py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/80">
                {discussions.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 font-medium text-ink max-w-[260px] truncate">{d.title}</td>
                    <td className="px-2 py-3 text-muted">{d.surah}</td>
                    <td className="px-2 py-3"><Badge tone="blue">{d.type}</Badge></td>
                    <td className="px-2 py-3"><Badge tone={statusTone[d.status]}>{statusLabel[d.status]}</Badge></td>
                    <td className="px-2 py-3"><AvatarStack names={d.participants} size="sm" max={4} /></td>
                    <td className="px-2 py-3"><Badge tone={impactTone[d.decisionImpact]}>{d.decisionImpact}</Badge></td>
                    <td className="px-5 py-3 text-right text-[12px] text-muted">{d.lastActivity}</td>
                    <td className="px-5 py-3 text-right">
                      {d.dbId && (
                        <DeleteButton
                          table="discussion_notes"
                          id={d.dbId}
                          iconOnly
                          confirmMessage={`Delete discussion "${d.title}"?`}
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard
          title="Featured Discussion"
          subtitle={featured?.surah ?? "—"}
          actions={featured ? <Badge tone={statusTone[featured.status]}>{statusLabel[featured.status]}</Badge> : null}
        >
          <h3 className="text-[14px] font-semibold text-ink">{featured?.title ?? "No discussions yet"}</h3>
          <p className="text-[13px] text-ink/85 mt-1">{featured?.preview ?? "Use the New Discussion button to create one."}</p>
          <div className="mt-3 flex items-center gap-2 text-[11.5px] text-muted">
            <span className="font-medium text-ink">Participants:</span>
            <AvatarStack names={featured?.participants ?? []} size="sm" max={5} />
          </div>
          <hr className="my-4 border-line" />
          <h4 className="text-[12px] uppercase tracking-wider text-muted font-medium mb-2">
            Recent comments
          </h4>
          <ul className="space-y-3 text-[13px]">
            {[
              { name: "Imam Reviewer", when: "2h ago", body: "We agreed on the literal translation with a tafsir footnote — adding to glossary." },
              { name: "Abdar",         when: "3h ago", body: "Updating the glossary entry to reflect that decision." },
            ].map((c, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <Avatar name={c.name} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="font-medium text-ink">{c.name}</span>
                    <span className="text-muted">{c.when}</span>
                  </div>
                  <p className="text-ink/85 mt-0.5">{c.body}</p>
                </div>
              </li>
            ))}
          </ul>
          <Button size="sm" variant="outline" className="mt-4 w-full">Open Discussion</Button>
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <SectionCard title="Type Breakdown">
          <div className="flex items-center gap-5">
            <Donut
              slices={typeBreakdown}
              size={128}
              centerTop={typeBreakdown.reduce((s, x) => s + x.value, 0)}
              centerBottom="Total"
            />
            <DonutLegend slices={typeBreakdown} className="flex-1 min-w-0" />
          </div>
        </SectionCard>
        <SectionCard title="Participation Overview">
          <ul className="space-y-3 text-[13px]">
            {[
              { name: "Imam Reviewer",   count: "92 contributions" },
              { name: "Abdar",           count: "86 contributions" },
              { name: "Sheikh Y.",       count: "14 contributions" },
              { name: "Other reviewers", count: "9" },
            ].map((p) => (
              <li key={p.name} className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2">
                  <Avatar name={p.name} size="sm" />
                  <span>{p.name}</span>
                </span>
                <span className="text-muted tabular-nums text-[12px]">{p.count}</span>
              </li>
            ))}
          </ul>
        </SectionCard>
        <SectionCard title="Decision Impact">
          <div className="flex items-center gap-5">
            <Donut
              slices={decisionImpact}
              size={128}
              centerTop={decisionImpact.reduce((s, x) => s + x.value, 0)}
              centerBottom="Decisions"
            />
            <DonutLegend slices={decisionImpact} className="flex-1 min-w-0" />
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
