import { cn } from "@/lib/utils";

const palette = [
  "bg-haiti-blue text-white",
  "bg-purple-accent text-white",
  "bg-approval text-white",
  "bg-warning text-white",
  "bg-haiti-red text-white",
  "bg-gold text-haiti-navy",
  "bg-slate-600 text-white",
];

function hash(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return h;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const sizes = {
  xs: "h-5 w-5 text-[9px]",
  sm: "h-6 w-6 text-[10px]",
  md: "h-8 w-8 text-[11.5px]",
  lg: "h-10 w-10 text-sm",
} as const;

export function Avatar({
  name,
  size = "sm",
  className,
  ring = false,
}: {
  name: string;
  size?: keyof typeof sizes;
  className?: string;
  ring?: boolean;
}) {
  const color = palette[hash(name) % palette.length];
  return (
    <span
      title={name}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold leading-none select-none",
        sizes[size],
        color,
        ring && "ring-2 ring-white",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

export function AvatarStack({
  names,
  size = "sm",
  max = 4,
  className,
}: {
  names: string[];
  size?: keyof typeof sizes;
  max?: number;
  className?: string;
}) {
  const visible = names.slice(0, max);
  const overflow = names.length - visible.length;
  return (
    <span className={cn("inline-flex items-center -space-x-1.5", className)}>
      {visible.map((n) => (
        <Avatar key={n} name={n} size={size} ring />
      ))}
      {overflow > 0 && (
        <span
          className={cn(
            "inline-flex shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700 ring-2 ring-white font-semibold leading-none",
            sizes[size],
          )}
        >
          +{overflow}
        </span>
      )}
    </span>
  );
}
