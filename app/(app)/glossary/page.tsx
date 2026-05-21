import { BookMarked, CheckCircle2, Clock, AlertTriangle, Download, Upload, Filter } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { KpiCard } from "@/components/shared/kpi-card";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Donut, DonutLegend, Sparkline, type DonutSlice } from "@/components/shared/charts";
import { Avatar } from "@/components/shared/avatar";
import { GlossaryEditor } from "@/components/shared/glossary-editor";
import { DeleteButton } from "@/components/shared/delete-button";
import { getGlossary, getGlossaryTotals } from "@/lib/db";

const categories: DonutSlice[] = [
  { label: "Names of Allah", value: 99, color: "#00209F" },
  { label: "Theology",       value: 64, color: "#7C3AED" },
  { label: "Worship",        value: 48, color: "#15803D" },
  { label: "Eschatology",    value: 32, color: "#D97706" },
  { label: "Ethics",         value: 25, color: "#D4AF37" },
  { label: "Prophets",       value: 18, color: "#D21034" },
];

const usageTrend = [
  3120, 3280, 3340, 3500, 3680, 3720, 3950, 4060, 4180, 4310, 4420, 4530, 4612, 4720, 4812,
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

export default async function GlossaryPage() {
  const [glossary, glossaryTotals] = await Promise.all([getGlossary(), getGlossaryTotals()]);
  const tabs = [
    { id: "all", label: "All Terms", count: glossaryTotals.total },
    { id: "approved", label: "Approved", count: glossaryTotals.approved },
    { id: "pending", label: "Pending Review", count: glossaryTotals.pending },
    { id: "discussion", label: "Needs Discussion", count: glossaryTotals.needsDiscussion },
    { id: "hidden", label: "Hidden", count: 12 },
  ];
  return (
    <div className="space-y-6">
      <PageHeader
        title="Glossary / Terminology Control"
        subtitle="Standardized terms for consistent and accurate Haitian Creole translation."
        actions={
          <div className="inline-flex gap-2">
            <Button variant="outline" size="sm"><Upload className="h-3.5 w-3.5" /> Import Terms</Button>
            <a href="/api/export?type=glossary&format=csv" download>
              <Button variant="outline" size="sm"><Download className="h-3.5 w-3.5" /> Export Glossary (CSV)</Button>
            </a>
            <GlossaryEditor />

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
                    <div className="inline-flex items-center gap-1.5 justify-end">
                      <GlossaryEditor
                        termId={g.id}
                        buttonLabel="Edit"
                        buttonVariant="outline"
                        initial={{
                          arabicTerm: g.arabic,
                          transliteration: g.translit,
                          haitianCreoleStandard: g.creole,
                          category: g.categoryKey ?? "other",
                          status: g.statusKey ?? "pending_review",
                          notes: g.notes,
                        }}
                      />
                      {/^[0-9a-f-]{36}$/i.test(g.id) && (
                        <DeleteButton
                          table="glossary_terms"
                          id={g.id}
                          iconOnly
                          confirmMessage={`Delete glossary term "${g.arabic}"? This cannot be undone.`}
                        />
                      )}
                    </div>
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
          <div className="flex items-center gap-5">
            <Donut
              slices={categories}
              size={140}
              centerTop={categories.reduce((s, c) => s + c.value, 0)}
              centerBottom="Total"
            />
            <DonutLegend slices={categories} className="flex-1 min-w-0" />
          </div>
        </SectionCard>

        <SectionCard title="Recent Activity">
          <ul className="space-y-3 text-[13px]">
            {[
              { name: "Imam Reviewer", action: "approved “Ar-Rahim”", when: "12m ago" },
              { name: "Abdar",         action: "added discussion on “shirk”", when: "2h ago" },
              { name: "Imam Reviewer", action: "updated “taqwa” wording", when: "yesterday" },
              { name: "Abdar",         action: "imported 24 new candidates", when: "2d ago" },
            ].map((a, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <Avatar name={a.name} size="sm" />
                <div className="flex-1 min-w-0">
                  <span className="font-medium">{a.name}</span>{" "}
                  <span className="text-ink/85">{a.action}</span>
                  <div className="text-[11.5px] text-muted">{a.when}</div>
                </div>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard title="Glossary Usage Impact" subtitle="Terms applied across translations (last 30 days)">
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <div className="text-3xl font-semibold tabular-nums">4,812</div>
              <span className="text-[12px] text-muted">term usages</span>
            </div>
            <Sparkline data={usageTrend} width={280} height={72} className="w-full" />
            <div className="text-[12px] text-muted">
              92% consistency rate · 16 terms ↑ usage · 3 terms ↓ usage
            </div>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
