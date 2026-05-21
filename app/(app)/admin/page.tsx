import {
  Settings,
  Users,
  Bell,
  Shield,
  Database,
  BookMarked,
  ScrollText,
  Plug,
  Cog,
  Activity,
  HardDrive,
  AlertTriangle,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SettingsEditor } from "@/components/shared/settings-editor";
import { getEditableSettings } from "@/lib/actions/settings";
import { DangerZone } from "@/components/shared/danger-zone";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";

async function getCounts() {
  if (!SUPABASE_ENABLED) {
    return { profiles: 0, glossary: 0, audit: 0, exports: 0 };
  }
  const svc = createServiceRoleClient();
  const head = { count: "exact" as const, head: true };
  const [p, g, a, e] = await Promise.all([
    svc.from("profiles").select("*", head),
    svc.from("glossary_terms").select("*", head),
    svc.from("audit_logs").select("*", head),
    svc.from("exports").select("*", head),
  ]);
  return {
    profiles: p.count ?? 0,
    glossary: g.count ?? 0,
    audit: a.count ?? 0,
    exports: e.count ?? 0,
  };
}

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [settings, counts] = await Promise.all([
    getEditableSettings(),
    getCounts(),
  ]);
  const configCards = [
    { icon: Settings,    title: "General Configuration",            desc: "Project name, defaults, regional options.", count: settings.length, href: "#settings" },
    { icon: Users,       title: "User Management",                  desc: "Roles, members, reviewer permissions.",     count: counts.profiles, href: "/admin/users" },
    { icon: BookMarked,  title: "Glossary & Terminology",           desc: "Standardized terms used in the translation.", count: counts.glossary, href: "/glossary" },
    { icon: ScrollText,  title: "Audit Logs",                       desc: "Activity stream, exports, lock events.",    count: counts.audit, href: "/admin/audit" },
    { icon: Database,    title: "Exports & Backups",                desc: "Generated downloads and project backups.",  count: counts.exports, href: "/exports" },
    { icon: Plug,        title: "AI Integration",                   desc: "Provider/model string. Editable in Settings.", count: 1, href: "#settings" },
    { icon: Bell,        title: "Notification Settings",            desc: "Email + in-app digests (not yet enabled).", count: 0, href: null },
    { icon: Shield,      title: "Security & Access",                desc: "RLS, sessions, password gate.",             count: 0, href: null },
  ];
  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin / Settings"
        subtitle="Manage platform configuration, users, permissions, and system preferences."
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          <SectionCard title="Platform Configuration">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {configCards.map((c) => {
                const Inner = (
                  <>
                    <div className="h-8 w-8 rounded-md bg-blue-50 text-haiti-blue ring-1 ring-blue-100 grid place-items-center shrink-0">
                      <c.icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-[13px] font-semibold text-ink">{c.title}</div>
                        <span className="text-[10.5px] tabular-nums px-1.5 rounded-full bg-slate-100 text-muted shrink-0">
                          {c.href ? c.count : "Soon"}
                        </span>
                      </div>
                      <div className="text-[12px] text-muted mt-0.5">{c.desc}</div>
                    </div>
                  </>
                );
                return c.href ? (
                  <a
                    key={c.title}
                    href={c.href}
                    className="text-left rounded-md border border-line p-3 hover:bg-slate-50 inline-flex items-start gap-3"
                  >
                    {Inner}
                  </a>
                ) : (
                  <div
                    key={c.title}
                    className="text-left rounded-md border border-line p-3 inline-flex items-start gap-3 opacity-60"
                  >
                    {Inner}
                  </div>
                );
              })}
            </div>
          </SectionCard>

          <SectionCard title="System Overview">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div className="rounded-md border border-line p-3">
                <div className="text-[11.5px] uppercase tracking-wider text-muted font-medium">Active Users</div>
                <div className="text-2xl font-semibold mt-1">18</div>
              </div>
              <div className="rounded-md border border-line p-3">
                <div className="text-[11.5px] uppercase tracking-wider text-muted font-medium">Roles</div>
                <div className="text-2xl font-semibold mt-1">7</div>
              </div>
              <div className="rounded-md border border-line p-3">
                <div className="text-[11.5px] uppercase tracking-wider text-muted font-medium">Uptime</div>
                <div className="text-2xl font-semibold mt-1 text-approval">99.7%</div>
              </div>
              <div className="rounded-md border border-line p-3">
                <div className="text-[11.5px] uppercase tracking-wider text-muted font-medium">Storage</div>
                <div className="text-2xl font-semibold mt-1">1.2 GB</div>
              </div>
              <div className="rounded-md border border-line p-3">
                <div className="text-[11.5px] uppercase tracking-wider text-muted font-medium">Backups</div>
                <div className="text-2xl font-semibold mt-1">Daily</div>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Platform Performance" subtitle="Defaults applied across the project">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-[13px]">
              <div className="flex justify-between border-b border-line/60 pb-1.5"><span className="text-muted">Default language</span><span>Haitian Creole</span></div>
              <div className="flex justify-between border-b border-line/60 pb-1.5"><span className="text-muted">Timezone</span><span>America/Port-au-Prince</span></div>
              <div className="flex justify-between border-b border-line/60 pb-1.5"><span className="text-muted">Fiscal year</span><span>Calendar (Jan–Dec)</span></div>
              <div className="flex justify-between border-b border-line/60 pb-1.5"><span className="text-muted">Version retention</span><span>Indefinite</span></div>
              <div className="flex justify-between border-b border-line/60 pb-1.5"><span className="text-muted">AI provider</span><span>OpenRouter (gpt-4o)</span></div>
              <div className="flex justify-between border-b border-line/60 pb-1.5"><span className="text-muted">Glossary lock</span><span>Imam-only</span></div>
              <div className="flex justify-between"><span className="text-muted">Avg API latency</span><span className="text-approval">142 ms</span></div>
              <div className="flex justify-between"><span className="text-muted">Error rate (7d)</span><span className="text-approval">0.04%</span></div>
            </div>
          </SectionCard>

          <SectionCard title="Role Overview">
            <ul className="space-y-2">
              {[
                { name: "Imam Reviewer",   count: 2,  tone: "blue"   as const },
                { name: "Senior Reviewer", count: 4,  tone: "blue"   as const },
                { name: "Reviewer",        count: 6,  tone: "green"  as const },
                { name: "Translator",      count: 3,  tone: "amber"  as const },
                { name: "Observer",        count: 3,  tone: "gray"   as const },
              ].map((r) => (
                <li key={r.name} className="flex items-center justify-between rounded-md border border-line p-2.5">
                  <div className="inline-flex items-center gap-2">
                    <Badge tone={r.tone}>{r.name}</Badge>
                  </div>
                  <span className="text-[12.5px] text-muted tabular-nums">{r.count} users</span>
                </li>
              ))}
            </ul>
          </SectionCard>

          <SectionCard
            id="settings"
            title="Editable Project Settings"
            subtitle="Live values from quran_ht.settings. Saving writes back with an audit entry."
          >
            <SettingsEditor rows={settings} />
          </SectionCard>

          <SectionCard
            className="bg-red-50/60 border-red-200"
            title={<span className="inline-flex items-center gap-2 text-haiti-red"><AlertTriangle className="h-4 w-4" /> Danger Zone</span>}
            subtitle="Irreversible and project-wide actions. Use with extreme care."
          >
            <DangerZone />
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard title="Admin Information">
            <ul className="text-[13px] space-y-2">
              <li className="flex justify-between"><span className="text-muted">Name</span><span>Abdar</span></li>
              <li className="flex justify-between"><span className="text-muted">Role</span><span>Project Admin</span></li>
              <li className="flex justify-between"><span className="text-muted">Email</span><span>abdar@example.com</span></li>
              <li className="flex justify-between"><span className="text-muted">2FA</span><span className="text-approval">Enabled</span></li>
              <li className="flex justify-between"><span className="text-muted">Last login</span><span>2h ago</span></li>
            </ul>
          </SectionCard>

          <SectionCard title="Recent Activity">
            <ul className="text-[13px] space-y-2">
              <li><span className="font-medium">Approved</span> Al-Fatihah · <span className="text-muted">12m ago</span></li>
              <li><span className="font-medium">Updated</span> glossary &quot;taqwa&quot; · <span className="text-muted">2h ago</span></li>
              <li><span className="font-medium">Backup</span> created · <span className="text-muted">8h ago</span></li>
              <li><span className="font-medium">User added</span> Sheikh Y. · <span className="text-muted">1d ago</span></li>
            </ul>
          </SectionCard>

          <SectionCard
            title={<span className="inline-flex items-center gap-2"><Activity className="h-4 w-4" /> System Health</span>}
          >
            <ul className="text-[13px] space-y-2">
              <li className="flex justify-between"><span className="text-muted">Database</span><Badge tone="green">Healthy</Badge></li>
              <li className="flex justify-between"><span className="text-muted">AI Providers</span><Badge tone="green">Healthy</Badge></li>
              <li className="flex justify-between"><span className="text-muted">Storage</span><Badge tone="green">Healthy</Badge></li>
              <li className="flex justify-between"><span className="text-muted">Background Jobs</span><Badge tone="amber">1 queued</Badge></li>
            </ul>
            <Button variant="outline" size="sm" className="mt-3 w-full">
              <Cog className="h-3.5 w-3.5" /> View System Status
            </Button>
          </SectionCard>

          <SectionCard
            title={<span className="inline-flex items-center gap-2"><HardDrive className="h-4 w-4" /> Need Help?</span>}
          >
            <ul className="text-[13px] space-y-2">
              <li><a className="text-haiti-blue" href="#">Read the documentation</a></li>
              <li><a className="text-haiti-blue" href="#">Contact support</a></li>
              <li><a className="text-haiti-blue" href="#">Project handbook (BUILD_NOTES.md)</a></li>
            </ul>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
