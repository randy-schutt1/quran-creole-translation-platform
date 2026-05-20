import * as React from "react";
import { cn } from "@/lib/utils";

type Tone =
  | "blue"
  | "green"
  | "amber"
  | "red"
  | "purple"
  | "gold"
  | "gray";

const tones: Record<Tone, string> = {
  blue: "bg-blue-50 text-haiti-blue ring-1 ring-blue-100",
  green: "bg-approval-soft text-approval-ink ring-1 ring-emerald-100",
  amber: "bg-warning-soft text-warning-ink ring-1 ring-amber-100",
  red: "bg-red-50 text-haiti-red ring-1 ring-red-100",
  purple: "bg-purple-soft text-purple-accent ring-1 ring-violet-100",
  gold: "bg-gold-soft text-gold-ink ring-1 ring-amber-200",
  gray: "bg-slate-100 text-slate-600 ring-1 ring-slate-200",
};

export function Badge({
  tone = "gray",
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
