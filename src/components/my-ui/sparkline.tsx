"use client";

import { useId } from "react";
import { cn, safeId } from "./lib/utils";

/** Courbe lissée qui passe par chaque point (Catmull-Rom, tension 0,2). */
export function smoothPath(p: Array<[number, number]>, t = 0.2): string {
  if (!p.length) return "";
  let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2] ?? p2;
    d +=
      ` C${(p1[0] + (p2[0] - p0[0]) * t).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) * t).toFixed(1)}` +
      ` ${(p2[0] - (p3[0] - p1[0]) * t).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) * t).toFixed(1)}` +
      ` ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

/**
 * Petite courbe nerveuse des KPI : trait fin + dégradé qui s'efface, pas de point final.
 * `tone="good"` vert, `"bad"` rouge, `"accent"` couleur de l'école.
 */
export function Sparkline({
  points,
  tone = "good",
  width = 108,
  height = 52,
  label,
  className,
}: {
  points: number[];
  tone?: "good" | "bad" | "accent";
  width?: number;
  height?: number;
  /** Phrase lue par les lecteurs d'écran : « Tendance en hausse sur 30 jours » */
  label?: string;
  className?: string;
}) {
  const id = `spk${safeId(useId())}`;
  const color = tone === "bad" ? "var(--bad)" : tone === "accent" ? "var(--accent)" : "var(--ok)";
  const pad = 4;
  const lo = Math.min(...points);
  const hi = Math.max(...points);
  const span = hi - lo || 1;
  const pts = points.map((y, i): [number, number] => [
    1 + (i / Math.max(1, points.length - 1)) * (width - 2),
    pad + (1 - (y - lo) / span) * (height - pad * 2),
  ]);
  const d = smoothPath(pts);
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("flex-none overflow-visible", className)}
    >
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" style={{ stopColor: color, stopOpacity: 0.16 }} />
          <stop offset="1" style={{ stopColor: color, stopOpacity: 0 }} />
        </linearGradient>
      </defs>
      <path d={`${d} L${width - 1},${height} L1,${height}Z`} fill={`url(#${id})`} />
      <path d={d} fill="none" style={{ stroke: color }} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
