import { Sparkles, ChevronDown, RefreshCw, Send, Save, Settings2, Check } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { getAlFatihah } from "@/lib/db";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
        {label}
      </label>
      {children}
    </div>
  );
}

function Selectish({ value }: { value: string }) {
  return (
    <button className="h-9 w-full rounded-md border border-line bg-white px-3 text-sm text-ink text-left inline-flex items-center justify-between hover:bg-slate-50">
      <span>{value}</span>
      <ChevronDown className="h-3.5 w-3.5 text-muted" />
    </button>
  );
}

const flags = [
  { tone: "amber" as const, label: "Glossary mismatch", text: '"Ar-Rahman" wording differs from previously approved entry. Verify before approval.' },
  { tone: "purple" as const, label: "Style note",       text: 'Sentence cadence reads more naturally as "Bondye nan men ki la".' },
  { tone: "red" as const,    label: "Theological warning", text: 'Wording could imply tafsir interpretation — check against literal source.' },
];

export default async function AIDraftsPage() {
  const alFatihah = await getAlFatihah();
  const ayah = alFatihah.ayahs[1];
  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Drafts Workspace"
        subtitle="Generate, review, and manage AI translation drafts before sending to review."
      />

      {/* Generation controls */}
      <SectionCard>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
          <Field label="Select Surah"><Selectish value="1. Al-Fatihah (الفاتحة)" /></Field>
          <Field label="Ayah Range"><Selectish value="All Ayahs (1–7)" /></Field>
          <Field label="Translation Style"><Selectish value="Clear Haitian Creole" /></Field>
          <Field label="Include Options">
            <div className="flex flex-col gap-1 text-[12px] text-ink pt-1">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" defaultChecked className="h-3.5 w-3.5 rounded border-line accent-haiti-blue" />
                Alt wording
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" defaultChecked className="h-3.5 w-3.5 rounded border-line accent-haiti-blue" />
                Translator notes
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" defaultChecked className="h-3.5 w-3.5 rounded border-line accent-haiti-blue" />
                Theological flags
              </label>
            </div>
          </Field>
          <Field label="Reviewer Sources (Optional)"><Selectish value="None selected" /></Field>
        </div>
        <div className="mt-4 flex items-center gap-2">
          <Button><Sparkles className="h-4 w-4" /> Generate Drafts</Button>
          <Button variant="outline"><Settings2 className="h-4 w-4" /> Advanced Settings</Button>
          <div className="ml-auto inline-flex items-center gap-2 text-[12px] text-muted">
            <Badge tone="green"><Check className="h-3 w-3" /> 7 of 7 ayahs generated</Badge>
            <span>·</span>
            <span>Generated May 20, 2026 · 9:15 AM</span>
          </div>
        </div>
      </SectionCard>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Drafts list */}
        <SectionCard
          className="xl:col-span-3"
          title="Generated Drafts"
          subtitle="Click an ayah row to inspect the draft"
          actions={<Button size="sm"><Send className="h-3.5 w-3.5" /> Send to Review Queue</Button>}
          bodyClassName="p-0"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50/70 text-[11.5px] uppercase tracking-wider text-muted">
                <tr>
                  <th className="text-left font-medium px-5 py-2.5">Ayah</th>
                  <th className="text-left font-medium px-2 py-2.5">Arabic Text (Preview)</th>
                  <th className="text-left font-medium px-2 py-2.5">Status</th>
                  <th className="text-right font-medium px-5 py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/80">
                {alFatihah.ayahs.map((a) => (
                  <tr key={a.id} className={a.id === ayah.id ? "bg-blue-50/40" : "hover:bg-slate-50/60"}>
                    <td className="px-5 py-3 tabular-nums font-medium">1:{a.id}</td>
                    <td className="px-2 py-3 arabic text-[15px] max-w-[420px] truncate" lang="ar">
                      {a.arabic}
                    </td>
                    <td className="px-2 py-3"><StatusBadge status={a.status} /></td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <Button size="sm" variant="ghost"><RefreshCw className="h-3.5 w-3.5" /></Button>
                        <Button size="sm" variant="outline">Open</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <footer className="px-5 py-3 border-t border-line/70 text-[12.5px] text-muted flex items-center justify-between">
            <span>Showing 1 to 7 of 7 ayahs</span>
          </footer>
          <div className="px-5 py-2.5 bg-approval-soft text-approval-ink text-[12.5px] inline-flex items-center gap-2 w-full border-t border-emerald-100">
            <Check className="h-3.5 w-3.5" />
            All drafts completed successfully on May 20, 2026 · 9:15 AM
          </div>
        </SectionCard>

        {/* Inspector */}
        <div className="xl:col-span-2 space-y-6">
          <SectionCard
            title={`Ayah 1:${ayah.id}`}
            subtitle="AI draft inspector"
            actions={
              <div className="inline-flex items-center gap-2">
                <span className="text-[11.5px] text-muted">AI Confidence</span>
                <Badge tone="green">92%</Badge>
              </div>
            }
          >
            <div className="text-center py-4">
              <div className="arabic text-[26px] leading-[2] text-ink" lang="ar">{ayah.arabic}</div>
            </div>
            <Field label="AI Draft (Haitian Creole)">
              <Textarea defaultValue={ayah.creole} className="text-[14px]" />
            </Field>
            <div className="mt-3">
              <Field label="Alternative Wording (Optional)">
                <Textarea
                  className="text-[14px]"
                  defaultValue="Tout louwanj se pou Allah, Senyè mond yo. (alt: 'mond yo' instead of 'kreyasyon yo')"
                />
              </Field>
            </div>
            <div className="mt-3">
              <Field label="Translator Notes">
                <div className="text-[12.5px] text-muted">
                  • &apos;Ar-Rahman&apos; rendered: implies merciful (encompassing)<br />
                  • &apos;Ar-Rahim&apos; rendered: implies merciful (pitye specific)
                </div>
              </Field>
            </div>

            <div className="mt-4 space-y-2">
              {flags.map((f, i) => (
                <div key={i} className="rounded-md border border-line p-2.5">
                  <div className="inline-flex items-center gap-2">
                    <Badge tone={f.tone}>{f.label}</Badge>
                  </div>
                  <p className="text-[12.5px] text-ink/85 mt-1">{f.text}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center gap-2">
              <Button variant="outline" size="sm"><Save className="h-3.5 w-3.5" /> Edit Draft</Button>
              <Button variant="outline" size="sm"><RefreshCw className="h-3.5 w-3.5" /> Regenerate this Ayah</Button>
              <Button size="sm" className="ml-auto"><Send className="h-3.5 w-3.5" /> Send to Review Queue</Button>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
