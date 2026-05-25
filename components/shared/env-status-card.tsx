import { KeyRound, CheckCircle2, XCircle, ExternalLink } from "lucide-react";
import { SectionCard } from "@/components/shared/section-card";
import { Badge } from "@/components/ui/badge";
import { readEnvStatus, type EnvVarStatus } from "@/lib/settings/env-status";

const GROUP_LABELS: Record<EnvVarStatus["group"], string> = {
  supabase: "Database (Supabase)",
  auth: "Sign-in & Sessions",
  ai: "AI Drafts (optional)",
  exports: "Exports (optional)",
};

const GROUP_ORDER: EnvVarStatus["group"][] = ["supabase", "auth", "ai", "exports"];

function StatusRow({ row }: { row: EnvVarStatus }) {
  const Icon = row.configured ? CheckCircle2 : XCircle;
  const iconTone = row.configured
    ? "text-approval"
    : row.required
      ? "text-haiti-red"
      : "text-muted";
  return (
    <div className="flex items-start gap-3 rounded-md border border-line p-2.5">
      <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${iconTone}`} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <div className="text-[12.5px] font-semibold text-ink">{row.label}</div>
          {row.required && !row.configured ? (
            <Badge tone="red">Required</Badge>
          ) : row.required ? (
            <Badge tone="green">Configured</Badge>
          ) : row.configured ? (
            <Badge tone="blue">Enabled</Badge>
          ) : (
            <Badge tone="gray">Off</Badge>
          )}
        </div>
        <div className="text-[11.5px] text-muted mt-0.5">{row.description}</div>
        <div className="mt-1 flex items-center gap-2">
          <code className="text-[10.5px] tracking-tight text-slate-500">{row.key}</code>
          {row.preview && (
            <code className="text-[10.5px] tracking-tight px-1.5 rounded bg-slate-100 text-slate-700">
              {row.preview}
            </code>
          )}
        </div>
      </div>
    </div>
  );
}

export function EnvStatusCard({ vercelProjectUrl }: { vercelProjectUrl?: string | null }) {
  const rows = readEnvStatus();
  const grouped = GROUP_ORDER.map((g) => ({
    group: g,
    label: GROUP_LABELS[g],
    rows: rows.filter((r) => r.group === g),
  }));
  const anyMissingRequired = rows.some((r) => r.required && !r.configured);
  return (
    <SectionCard
      title={<span className="inline-flex items-center gap-2"><KeyRound className="h-4 w-4" /> Provider Keys & Secrets</span>}
      subtitle="Read-only status of the env vars this app depends on. Rotate keys in the Vercel dashboard."
      actions={
        vercelProjectUrl ? (
          <a
            href={vercelProjectUrl}
            target="_blank"
            rel="noreferrer"
            className="text-[12px] inline-flex items-center gap-1 text-haiti-blue hover:underline"
          >
            Open in Vercel <ExternalLink className="h-3.5 w-3.5" />
          </a>
        ) : null
      }
    >
      {anyMissingRequired && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-haiti-red mb-3">
          One or more <strong>required</strong> keys are missing. The app will fall back to
          mock mode for anything that depends on them — no real data will be written.
        </div>
      )}
      <div className="space-y-5">
        {grouped.map(({ group, label, rows }) => (
          <div key={group}>
            <div className="text-[11.5px] uppercase tracking-wider text-muted font-medium mb-2">
              {label}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {rows.map((r) => (
                <StatusRow key={r.key} row={r} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[11.5px] text-muted">
        Values are masked. Full secrets are only ever stored in Vercel env vars — never
        in the database or this UI. To change a key, use{" "}
        <code className="px-1 rounded bg-slate-100">vercel env add</code> then redeploy.
      </p>
    </SectionCard>
  );
}
