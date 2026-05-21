import Link from "next/link";
import { ArrowLeft, Users } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface ProfileRow {
  id: string;
  display_name: string;
  email: string;
  is_active: boolean;
  default_role: string | null;
  created_at: string;
}

interface RoleRow {
  id: string;
  name: string;
  description: string | null;
}

export default async function AdminUsersPage() {
  let profiles: ProfileRow[] = [];
  let roles: RoleRow[] = [];
  if (SUPABASE_ENABLED) {
    const svc = createServiceRoleClient();
    const [{ data: ps }, { data: rs }] = await Promise.all([
      svc.from("profiles").select("id, display_name, email, is_active, default_role, created_at").order("created_at"),
      svc.from("roles").select("id, name, description").order("name"),
    ]);
    profiles = (ps as unknown as ProfileRow[]) ?? [];
    roles = (rs as unknown as RoleRow[]) ?? [];
  }

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="text-muted">
        <Link href="/admin"><ArrowLeft className="h-4 w-4" /> Back to Admin</Link>
      </Button>
      <PageHeader
        title={<span className="inline-flex items-center gap-2"><Users className="h-5 w-5" /> User Management</span>}
        subtitle="Profiles and roles. Read-only in the shared-password gate model — switch to Supabase Auth (Gap 14) to enable invites and per-user roles."
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <SectionCard className="xl:col-span-2" title={`Profiles (${profiles.length})`} bodyClassName="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50/70 text-[11.5px] uppercase tracking-wider text-muted">
                <tr>
                  <th className="text-left font-medium px-5 py-2.5">Name</th>
                  <th className="text-left font-medium px-2 py-2.5">Email</th>
                  <th className="text-left font-medium px-2 py-2.5">Default role</th>
                  <th className="text-left font-medium px-2 py-2.5">Active</th>
                  <th className="text-right font-medium px-5 py-2.5">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/80">
                {profiles.length === 0 ? (
                  <tr><td className="px-5 py-6 text-center text-muted text-[13px]" colSpan={5}>No profiles yet — Supabase Auth is not wired (Gap 14).</td></tr>
                ) : profiles.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-2.5 text-[13px] font-medium">{p.display_name}</td>
                    <td className="px-2 py-2.5 text-[12.5px] text-muted">{p.email}</td>
                    <td className="px-2 py-2.5">{p.default_role ? <Badge tone="blue">{p.default_role}</Badge> : <span className="text-muted">—</span>}</td>
                    <td className="px-2 py-2.5">{p.is_active ? <Badge tone="green">Yes</Badge> : <Badge tone="gray">No</Badge>}</td>
                    <td className="px-5 py-2.5 text-[12px] text-muted">{new Date(p.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard title={`Roles (${roles.length})`}>
          <ul className="space-y-2">
            {roles.length === 0 ? (
              <li className="text-[12.5px] text-muted">No roles defined.</li>
            ) : roles.map((r) => (
              <li key={r.id} className="rounded-md border border-line p-2.5">
                <div className="text-[13px] font-medium">{r.name}</div>
                <div className="text-[11.5px] text-muted">{r.description ?? "—"}</div>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    </div>
  );
}
