import Link from "next/link";
import { ArrowLeft, ScrollText } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface AuditRow {
  id: string;
  action: string;
  object_type: string;
  object_id: string | null;
  metadata: { actor_label?: string } | null;
  created_at: string;
}

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string; limit?: string }>;
}) {
  const { q, limit: limitParam } = (await searchParams) ?? {};
  const limit = Math.min(500, Math.max(10, Number(limitParam) || 100));

  let rows: AuditRow[] = [];
  if (SUPABASE_ENABLED) {
    const svc = createServiceRoleClient();
    let query = svc
      .from("audit_logs")
      .select("id, action, object_type, object_id, metadata, created_at")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (q) query = query.ilike("action", `%${q}%`);
    const { data } = await query;
    rows = (data as unknown as AuditRow[]) ?? [];
  }

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="text-muted">
        <Link href="/admin"><ArrowLeft className="h-4 w-4" /> Back to Admin</Link>
      </Button>
      <PageHeader
        title={<span className="inline-flex items-center gap-2"><ScrollText className="h-5 w-5" /> Audit Logs</span>}
        subtitle={`Most recent ${rows.length} entries · who did what, when.`}
      />

      <SectionCard
        title="Filter"
      >
        <div className="flex flex-wrap gap-1.5 mb-3">
          <Link
            href="/admin/audit?q=signed_in"
            className="inline-flex items-center h-7 px-2.5 rounded-md border border-line bg-white text-[12px] hover:bg-slate-50"
          >
            Sign-ins
          </Link>
          <Link
            href="/admin/audit?q=signed_out"
            className="inline-flex items-center h-7 px-2.5 rounded-md border border-line bg-white text-[12px] hover:bg-slate-50"
          >
            Sign-outs
          </Link>
          <Link
            href="/admin/audit?q=signin_failed"
            className="inline-flex items-center h-7 px-2.5 rounded-md border border-line bg-white text-[12px] hover:bg-slate-50"
          >
            Failed sign-ins
          </Link>
          <Link
            href="/admin/audit?q=approved"
            className="inline-flex items-center h-7 px-2.5 rounded-md border border-line bg-white text-[12px] hover:bg-slate-50"
          >
            Approvals
          </Link>
          <Link
            href="/admin/audit?q=deleted"
            className="inline-flex items-center h-7 px-2.5 rounded-md border border-line bg-white text-[12px] hover:bg-slate-50"
          >
            Deletes
          </Link>
          <Link
            href="/admin/audit"
            className="inline-flex items-center h-7 px-2.5 rounded-md border border-line bg-white text-[12px] hover:bg-slate-50"
          >
            All
          </Link>
        </div>
        <form method="get" className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
              Action contains
            </label>
            <input
              name="q"
              defaultValue={q ?? ""}
              placeholder="e.g. approved, saved_draft, glossary"
              className="h-9 w-72 rounded-md border border-line bg-white px-2 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
              Limit
            </label>
            <input
              name="limit"
              type="number"
              min={10}
              max={500}
              defaultValue={limit}
              className="h-9 w-24 rounded-md border border-line bg-white px-2 text-[13px]"
            />
          </div>
          <button
            type="submit"
            className="h-9 px-3 rounded-md bg-haiti-blue text-white text-[12.5px] font-medium hover:bg-haiti-navy"
          >
            Apply
          </button>
        </form>
      </SectionCard>

      <SectionCard title="Activity" bodyClassName="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/70 text-[11.5px] uppercase tracking-wider text-muted">
              <tr>
                <th className="text-left font-medium px-5 py-2.5">When</th>
                <th className="text-left font-medium px-2 py-2.5">Actor</th>
                <th className="text-left font-medium px-2 py-2.5">Action</th>
                <th className="text-left font-medium px-2 py-2.5">Object</th>
                <th className="text-left font-medium px-5 py-2.5">Object id</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/80">
              {rows.length === 0 ? (
                <tr><td className="px-5 py-6 text-center text-muted text-[13px]" colSpan={5}>No audit entries.</td></tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-2.5 text-[12.5px] text-muted tabular-nums">
                      {new Date(r.created_at).toLocaleString()}
                    </td>
                    <td className="px-2 py-2.5 text-[13px]">
                      {r.metadata?.actor_label ?? <span className="text-muted">—</span>}
                    </td>
                    <td className="px-2 py-2.5 text-[13px]">
                      <Badge tone="blue">{r.action}</Badge>
                    </td>
                    <td className="px-2 py-2.5 text-[12.5px]">{r.object_type}</td>
                    <td className="px-5 py-2.5 text-[11px] font-mono text-muted truncate max-w-[300px]">
                      {r.object_id ?? "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
