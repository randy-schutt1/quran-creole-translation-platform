import { BookMarked, CheckCircle2, Clock, AlertTriangle, Download, Upload, Plus, Filter } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { KpiCard } from "@/components/shared/kpi-card";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { glossary, glossaryTotals } from "@/lib/mock/glossary";

const tabs = [
  { id: "all", label: "All Terms", count: glossaryTotals.total },
  { id: "approved", label: "Approved", count: glossaryTotals.approved },
  { id: "pending", label: "Pending Review", count: glossaryTotals.pending },
  { id: "discussion", label: "Needs Discussion", count: glossaryTotals.needsDiscussion },
  { id: "hidden", label: "Hidden", count: 0 },
];

const statusTone = {
  approved: "green",
  pending: "amber",
  needs_discussion: "purple",
  hidden: "gray",
} as const;

const statusLabel = {
  approved: "Approved",
  pending: "Pending",
  needs_discussion: "Needs Discussion",
  hidden: "Hidden",
} as const;

export default function GlossaryPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Glossary / Terminology Control"
        subtitle="Standardized terms for consistent and accurate Haitian Creole translation."
        actions={
          <div className="inline-flex gap-2">
            <Button variant="outline" size="sm"><Upload className="h-3.5 w-3.5" /> Import Terms</Button>
            <Button variant="outline" size="sm"><Download className="h-3.5 w-3.5" /> Export Glossary (CSV)</Button>
            <Button size="sm"><Plus className="h-3.5 w-3.5" /> Add Term</Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Total Terms"       value={glossaryTotals.total}            icon={BookMarked}    tone="blue" />
        <KpiCard label="Approved Terms"    value={glossaryTotals.approved}         icon={CheckCircle2}  tone="green" />
        <KpiCard label="Pending Review"    value={glossaryTotals.pending}          icon={Clock}         tone="amber" />
        <KpiCard label="Needs Discussion"  value={glossaryTotals.needsDiscussion}  icon={AlertTriangle} tone="red" />
      </div>

      <div className="bg-card rounded-xl border border-line shadow-card">
        <div className="flex items-center gap-1 px-3 pt-2 border-b border-line/70 flex-wrap">
          {tabs.map((t, i) => (
            <button
              key={t.id}
              className={`px-3 h-9 text-[12.5px] rounded-md inline-flex items-center gap-1.5 ${
                i === 0 ? "bg-haiti-blue text-white" : "text-muted hover:bg-slate-50"
              }`}
            >
              {t.label}
              <span className={`tabular-nums text-[10.5px] px-1.5 rounded-full ${
                i === 0 ? "bg-white/20 text-white" : "bg-slate-100 text-muted"
              }`}>{t.count}</span>
            </button>
          ))}
          <Button variant="outline" size="sm" className="ml-auto mb-2">
            <Filter className="h-3.5 w-3.5" /> Filters
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/70 text-[11.5px] uppercase tracking-wider text-muted">
              <tr>
                <th className="text-left font-medium px-5 py-2.5">Arabic</th>
                <th className="text-left font-medium px-2 py-2.5">Transliteration</th>
                <th className="text-left font-medium px-2 py-2.5">Haitian Creole</th>
                <th className="text-left font-medium px-2 py-2.5">Category</th>
                <th className="text-left font-medium px-2 py-2.5">Usage</th>
                <th className="text-left font-medium px-2 py-2.5">Status</th>
                <th className="text-left font-medium px-2 py-2.5">Last Updated</th>
                <th className="text-right font-medium px-5 py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/80">
              {glossary.map((g) => (
                <tr key={g.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3 arabic text-[18px]" lang="ar">{g.arabic}</td>
                  <td className="px-2 py-3 text-muted">{g.translit}</td>
                  <td className="px-2 py-3 text-ink">
                    {g.creole}
                    {g.notes ? <div className="text-[11.5px] text-muted">{g.notes}</div> : null}
                  </td>
                  <td className="px-2 py-3"><Badge tone="blue">{g.category}</Badge></td>
                  <td className="px-2 py-3 tabular-nums text-muted">{g.usage}</td>
                  <td className="px-2 py-3"><Badge tone={statusTone[g.status]}>{statusLabel[g.status]}</Badge></td>
                  <td className="px-2 py-3 text-[12px] text-muted">{g.lastUpdated}</td>
                  <td className="px-5 py-3 text-right">
                    <Button size="sm" variant="outline">Edit</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom: category overview + recent activity + usage chart */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <SectionCard title="Category Overview">
          <ul className="space-y-3">
            {[
              { name: "Names of Allah", count: 99, dot: "bg-haiti-blue" },
              { name: "Theology",       count: 64, dot: "bg-purple-accent" },
              { name: "Worship",        count: 48, dot: "bg-approval" },
              { name: "Eschatology",    count: 32, dot: "bg-warning" },
              { name: "Ethics",         count: 25, dot: "bg-gold" },
              { name: "Prophets",       count: 18, dot: "bg-haiti-red" },
            ].map((c) => (
              <li key={c.name} className="flex items-center justify-between">
                <span className="text-[13px] inline-flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${c.dot}`} />
                  {c.name}
                </span>
                <span className="tabular-nums text-[12.5px] text-muted">{c.count}</span>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard title="Recent Activity">
          <ul className="space-y-3 text-[13px]">
            <li><span className="font-medium">Imam Reviewer</span> approved &quot;Ar-Rahim&quot; · <span className="text-muted">12m ago</span></li>
            <li><span className="font-medium">Abdar</span> added discussion on &quot;shirk&quot; · <span className="text-muted">2h ago</span></li>
            <li><span className="font-medium">Imam Reviewer</span> updated &quot;taqwa&quot; wording · <span className="text-muted">yesterday</span></li>
            <li><span className="font-medium">Abdar</span> imported 24 new candidates · <span className="text-muted">2d ago</span></li>
          </ul>
        </SectionCard>

        <SectionCard title="Glossary Usage Impact" subtitle="Terms applied across translations (last 30 days)">
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <div className="text-3xl font-semibold tabular-nums">4,812</div>
              <span className="text-[12px] text-muted">term usages</span>
            </div>
            <div className="h-32 rounded-md border border-line bg-gradient-to-t from-blue-50 to-white grid place-items-center text-[12px] text-muted">
              [usage trend sparkline]
            </div>
            <div className="text-[12px] text-muted">
              92% consistency rate · 16 terms ↑ usage · 3 terms ↓ usage
            </div>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
