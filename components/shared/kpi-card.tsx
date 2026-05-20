import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

type Tone = "blue" | "green" | "amber" | "red" | "purple" | "gold" | "ink";

const toneRing: Record<Tone, string> = {
  blue:   "bg-blue-50 text-haiti-blue ring-1 ring-blue-100",
  green:  "bg-approval-soft text-approval-ink ring-1 ring-emerald-100",
  amber:  "bg-warning-soft text-warning-ink ring-1 ring-amber-100",
  red:    "bg-red-50 text-haiti-red ring-1 ring-red-100",
  purple: "bg-purple-soft text-purple-accent ring-1 ring-violet-100",
  gold:   "bg-gold-soft text-gold-ink ring-1 ring-amber-200",
  ink:    "bg-slate-100 text-ink ring-1 ring-slate-200",
};

const toneNumber: Record<Tone, string> = {
  blue:   "text-haiti-blue",
  green:  "text-approval",
  amber:  "text-warning",
  red:    "text-haiti-red",
  purple: "text-purple-accent",
  gold:   "text-gold-ink",
  ink:    "text-ink",
};

export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "blue",
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon?: LucideIcon;
  tone?: Tone;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "bg-card rounded-xl border border-line shadow-card px-5 py-4 flex items-start gap-4 min-w-0",
        className,
      )}
    >
      {Icon ? (
        <div className={cn("h-10 w-10 rounded-lg grid place-items-center shrink-0", toneRing[tone])}>
          <Icon className="h-5 w-5" />
        </div>
      ) : null}
      <div className="min-w-0">
        <div className="text-[11.5px] uppercase tracking-wider text-muted font-medium">
          {label}
        </div>
        <div className={cn("mt-1 text-2xl font-semibold tabular-nums", toneNumber[tone])}>
          {value}
        </div>
        {hint ? <div className="text-[11px] text-muted mt-0.5">{hint}</div> : null}
      </div>
    </div>
  );
}
