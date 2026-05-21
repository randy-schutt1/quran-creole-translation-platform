import { cn } from "@/lib/utils";

export function SectionCard({
  id,
  title,
  subtitle,
  actions,
  className,
  bodyClassName,
  children,
}: {
  id?: string;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={cn("bg-card rounded-xl border border-line shadow-card", className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between px-5 py-4 border-b border-line/70">
          <div>
            {title ? <h2 className="text-sm font-semibold text-ink">{title}</h2> : null}
            {subtitle ? <p className="text-[12px] text-muted mt-0.5">{subtitle}</p> : null}
          </div>
          {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
        </header>
      )}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}
