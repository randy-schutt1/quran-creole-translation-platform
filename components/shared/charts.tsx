import { cn } from "@/lib/utils";

export type DonutSlice = { label: string; value: number; color: string };

/** Compact SVG donut chart with optional center label. */
export function Donut({
  slices,
  size = 140,
  thickness = 18,
  centerTop,
  centerBottom,
  className,
}: {
  slices: DonutSlice[];
  size?: number;
  thickness?: number;
  centerTop?: string | number;
  centerBottom?: string;
  className?: string;
}) {
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className={cn("relative inline-block", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth={thickness}
        />
        {slices.map((s) => {
          const len = (s.value / total) * c;
          const el = (
            <circle
              key={s.label}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={thickness}
              strokeDasharray={`${len} ${c - len}`}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
            />
          );
          offset += len;
          return el;
        })}
      </svg>
      {(centerTop !== undefined || centerBottom) && (
        <div className="absolute inset-0 grid place-items-center">
          <div className="text-center leading-tight">
            {centerTop !== undefined && (
              <div className="text-xl font-semibold text-ink">{centerTop}</div>
            )}
            {centerBottom && (
              <div className="text-[10.5px] uppercase tracking-wider text-muted mt-0.5">
                {centerBottom}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function DonutLegend({
  slices,
  className,
}: {
  slices: DonutSlice[];
  className?: string;
}) {
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  return (
    <ul className={cn("space-y-1.5 text-[12.5px]", className)}>
      {slices.map((s) => (
        <li key={s.label} className="flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 rounded-sm shrink-0"
            style={{ backgroundColor: s.color }}
          />
          <span className="text-ink flex-1 truncate">{s.label}</span>
          <span className="text-muted tabular-nums">
            {Math.round((s.value / total) * 100)}%
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Smooth ascending/trend sparkline. */
export function Sparkline({
  data,
  width = 220,
  height = 56,
  stroke = "#00209F",
  fill = "rgba(0,32,159,0.08)",
  className,
}: {
  data: number[];
  width?: number;
  height?: number;
  stroke?: string;
  fill?: string;
  className?: string;
}) {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const pad = 4;
  const step = (width - pad * 2) / (data.length - 1);
  const pts = data.map((v, i) => {
    const x = pad + i * step;
    const y = height - pad - ((v - min) / span) * (height - pad * 2);
    return [x, y] as const;
  });
  const linePath = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x},${y}`).join(" ");
  const areaPath = `${linePath} L${pts[pts.length - 1][0]},${height - pad} L${pts[0][0]},${height - pad} Z`;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={className}>
      <path d={areaPath} fill={fill} />
      <path d={linePath} fill="none" stroke={stroke} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      {pts.map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={i === pts.length - 1 ? 3 : 0}
          fill={stroke}
        />
      ))}
    </svg>
  );
}

/** Horizontal mini-bar with label and value (used in milestone progress lists). */
export function MiniBar({
  label,
  value,
  max = 100,
  color = "#00209F",
  className,
}: {
  label: string;
  value: number;
  max?: number;
  color?: string;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex items-center justify-between text-[12px]">
        <span className="text-ink/90 truncate">{label}</span>
        <span className="text-muted tabular-nums">{Math.round(pct)}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
