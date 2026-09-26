"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Same look as SectionCard, but the header is a toggle that collapses/expands
 * the body. Used on the reader index so the "By Juz" list can be tucked away
 * (juz start mid-surah, which confuses readers who expect ayah 1).
 */
export function CollapsibleSection({
  id,
  title,
  subtitle,
  actions,
  defaultOpen = true,
  className,
  bodyClassName,
  children,
}: {
  id?: string;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  defaultOpen?: boolean;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section id={id} className={cn("bg-card rounded-xl border border-line shadow-card", className)}>
      <header className="flex items-center justify-between gap-2 border-b border-line/70 px-5 py-4">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="group flex flex-1 items-center gap-2.5 text-left"
        >
          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 text-muted transition-transform group-hover:text-ink",
              !open && "-rotate-90",
            )}
          />
          <span className="min-w-0">
            {title ? <span className="block text-sm font-semibold text-ink">{title}</span> : null}
            {subtitle ? <span className="mt-0.5 block text-[12px] text-muted">{subtitle}</span> : null}
          </span>
        </button>
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
      </header>
      {open ? <div className={cn("p-5", bodyClassName)}>{children}</div> : null}
    </section>
  );
}
