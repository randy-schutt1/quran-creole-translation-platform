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

type Variant = "soft" | "solid";

const soft: Record<Tone, string> = {
  blue: "bg-blue-50 text-haiti-blue ring-1 ring-blue-100",
  green: "bg-approval-soft text-approval-ink ring-1 ring-emerald-100",
  amber: "bg-warning-soft text-warning-ink ring-1 ring-amber-100",
  red: "bg-red-50 text-haiti-red ring-1 ring-red-100",
  purple: "bg-purple-soft text-purple-accent ring-1 ring-violet-100",
  gold: "bg-gold-soft text-gold-ink ring-1 ring-amber-200",
  gray: "bg-slate-100 text-slate-600 ring-1 ring-slate-200",
};

const solid: Record<Tone, string> = {
  blue: "bg-haiti-blue text-white ring-1 ring-haiti-blue/20",
  green: "bg-approval text-white ring-1 ring-approval/20",
  amber: "bg-warning text-white ring-1 ring-warning/20",
  red: "bg-haiti-red text-white ring-1 ring-haiti-red/20",
  purple: "bg-purple-accent text-white ring-1 ring-purple-accent/20",
  gold: "bg-gold text-haiti-navy ring-1 ring-gold/30",
  gray: "bg-slate-600 text-white ring-1 ring-slate-600/20",
};

export function Badge({
  tone = "gray",
  variant = "soft",
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone; variant?: Variant }) {
  const styles = variant === "solid" ? solid[tone] : soft[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
        styles,
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
