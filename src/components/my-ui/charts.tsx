"use client";

import { useId } from "react";
import { cn, safeId } from "./lib/utils";
import { smoothPath } from "./sparkline";

/*
  Graphiques simples en SVG / HTML. Toutes les couleurs sont des variables CSS :
  ils suivent la couleur de l'école et le mode sombre.
  Règle : une seule série par graphique, la valeur clé mise en avant, la légende en mots.
*/

/** Courbe avec aire (revenus sur 12 mois…). */
export function LineChart({
  values,
  label,
  height = 140,
  className,
}: {
  values: number[];
  /** Phrase pour les lecteurs d'écran */
  label: string;
  height?: number;
  className?: string;
}) {
  const id = `lc${safeId(useId())}`;
  const W = 300;
  const H = height;
  const top = 16;
  const bottom = H - 30;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const pts = values.map((v, i): [number, number] => [(i / Math.max(1, values.length - 1)) * W, bottom - ((v - lo) / span) * (bottom - top)]);
  const d = smoothPath(pts, 0.18);
  const last = pts[pts.length - 1];
  const grid = [0.15, 0.45, 0.75].map((f) => Math.round(f * H));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className={cn("h-auto w-full overflow-visible", className)}>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--accent)", stopOpacity: 0.22 }} />
          <stop offset="1" style={{ stopColor: "var(--accent)", stopOpacity: 0 }} />
        </linearGradient>
      </defs>
      {grid.map((y) => (
        <line key={y} x1="0" x2={W} y1={y} y2={y} style={{ stroke: "var(--line-soft)" }} />
      ))}
      <path d={`${d} L${W},${H - 10} L0,${H - 10}Z`} fill={`url(#${id})`} />
      <path d={d} fill="none" style={{ stroke: "var(--accent)" }} strokeWidth={2.5} />
      <circle cx={last[0]} cy={last[1]} r={4} style={{ fill: "var(--card)", stroke: "var(--accent)" }} strokeWidth={2.5} />
    </svg>
  );
}

/** Barres verticales ; `highlight` met une barre à la couleur pleine. */
export function BarChart({
  data,
  highlight,
  label,
  height = 150,
  className,
}: {
  data: Array<{ label: string; value: number }>;
  highlight?: number;
  label: string;
  height?: number;
  className?: string;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const barMax = height - 50;
  return (
    <div role="img" aria-label={label} className={cn("flex items-end gap-3", className)} style={{ height }}>
      {data.map((d, i) => (
        <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1 text-[11px]">
          <b className="tabular-nums">{d.value}</b>
          <i
            className={cn("block w-full max-w-9 rounded-t", i === highlight ? "bg-accent" : "bg-accent-300")}
            style={{ height: Math.max(2, (d.value / max) * barMax) }}
          />
          <span className="text-muted">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Anneau de pourcentage. */
export function Ring({ value, size = 100, stroke = 12, label, className }: { value: number; size?: number; stroke?: number; label?: string; className?: string }) {
  const r = (size - stroke) / 2 - 1;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label ?? `${v} pour cent`} className={className}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" style={{ stroke: "var(--line-soft)" }} strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        style={{ stroke: "var(--accent)" }}
        strokeWidth={stroke}
        strokeDasharray={`${(c * v) / 100} ${c}`}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text x="50%" y="50%" dy="0.35em" textAnchor="middle" fontSize={size * 0.16} fontWeight={700} style={{ fill: "var(--ink)" }}>
        {v} %
      </text>
    </svg>
  );
}

/** Anneau à plusieurs parts (payé / plan / retard). */
export function Donut({
  segments,
  size = 100,
  stroke = 20,
  label,
  className,
}: {
  segments: Array<{ value: number; color: string; label: string }>;
  size?: number;
  stroke?: number;
  label?: string;
  className?: string;
}) {
  const r = (size - stroke) / 2 - 4;
  const c = 2 * Math.PI * r;
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  let off = 0;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={label ?? segments.map((s) => `${Math.round((s.value / total) * 100)} % ${s.label}`).join(", ")}
      className={className}
    >
      {segments.map((s, i) => {
        const len = (s.value / total) * c;
        const el = (
          <circle
            key={i}
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            style={{ stroke: s.color }}
            strokeWidth={stroke}
            strokeDasharray={`${len} ${c}`}
            strokeDashoffset={-off}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        );
        off += len;
        return el;
      })}
    </svg>
  );
}

export function Legend({ items, vertical, className }: { items: Array<{ color: string; label: React.ReactNode }>; vertical?: boolean; className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-x-3.5 gap-y-1.5 text-xs text-ink-2", vertical && "flex-col", className)}>
      {items.map((it, i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          <i className="size-[9px] flex-none rounded-full" style={{ background: it.color }} />
          {it.label}
        </span>
      ))}
    </div>
  );
}

/** Barre de progression avec libellé et pourcentage. */
export function Progress({
  value,
  label,
  color = "var(--accent)",
  showValue = true,
  size = "md",
  className,
}: {
  value: number;
  label?: React.ReactNode;
  color?: string;
  showValue?: boolean;
  size?: "sm" | "md";
  className?: string;
}) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {(label || showValue) && (
        <div className="flex justify-between text-[13px]">
          <span>{label}</span>
          {showValue && <b className="tabular-nums">{Math.round(v)} %</b>}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={Math.round(v)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={typeof label === "string" ? label : undefined}
        className={cn("overflow-hidden rounded-full bg-line-soft", size === "sm" ? "h-1.5" : "h-2")}
      >
        <i className="block h-full rounded-full transition-[width] duration-150" style={{ width: `${v}%`, background: color }} />
      </div>
    </div>
  );
}

/** Une case par jour : présent, absent, retard… */
export function SegmentBar({ days, className, label }: { days: string[]; className?: string; label?: string }) {
  return (
    <div className={cn("flex h-6 gap-[3px]", className)} title={label} role="img" aria-label={label}>
      {days.map((c, i) => (
        <i key={i} className="flex-1 rounded-[3px]" style={{ background: c }} />
      ))}
    </div>
  );
}

/** Barre empilée : répartition en pourcentages. */
export function StackBar({ segments, className }: { segments: Array<{ value: number; color: string }>; className?: string }) {
  return (
    <div className={cn("flex h-2.5 overflow-hidden rounded-full bg-line-soft", className)}>
      {segments.map((s, i) => (
        <i key={i} style={{ width: `${s.value}%`, background: s.color }} />
      ))}
    </div>
  );
}

const HEAT = ["var(--line-soft)", "var(--accent-200)", "var(--accent-300)", "var(--accent)"];

/** Carte de chaleur : valeurs de 0 à 3. */
export function Heatmap({ values, columns = 10, className, label }: { values: number[]; columns?: number; className?: string; label?: string }) {
  return (
    <div className={cn("grid gap-[3px]", className)} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }} role="img" aria-label={label}>
      {values.map((v, i) => (
        <i key={i} className="aspect-square rounded-[3px]" style={{ background: HEAT[Math.max(0, Math.min(3, v))] }} />
      ))}
    </div>
  );
}

export function HeatLegend({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-1 text-[11px] text-muted", className)}>
      Moins
      {HEAT.map((c) => (
        <i key={c} className="size-[9px] rounded-[2px]" style={{ background: c }} />
      ))}
      Plus
    </span>
  );
}
