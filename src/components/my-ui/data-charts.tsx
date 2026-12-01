"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Icon } from "./icon";
import { cn, safeId } from "./lib/utils";
import {
  formatNumber,
  hasValues,
  linearPath,
  monotonePath,
  curvePath,
  niceTicks,
  normalizeChart,
  runs,
  seriesColor,
  tickLabel,
  type ChartSeries,
  type NormalizedSeries,
  type XValue,
} from "./chart-data";

export { seriesColor, formatNumber, niceTicks };
export type { ChartSeries, XValue };

/*
  Graphiques de données, prêts pour de vraies données.

  Deux façons de donner les données :
    1. tableaux :   categories={["sept.", "oct."]} series={[{ key, label, values: [1, 2] }]}
    2. lignes :     data={paiements} x={(p) => p.date} series={[{ key, label, value: (p) => p.montant }]}
  Les dates (objets Date) sont formatées automatiquement (« 5 nov. », « Jeudi 5 novembre »).
  Une valeur null / undefined = donnée manquante : la courbe est coupée, le tableau affiche « — ».
  Les valeurs négatives sont gérées (axe sous zéro, barres vers le bas).

  États : loading (garde l'ancien tracé estompé, ou squelette au premier chargement),
  vide (« Aucune donnée »). Clic ou Entrée sur un point / une colonne : onSelect(index, x).

  Règles : couleurs des séries dans un ordre fixe (--series-1…8, validées daltonisme en
  clair ET sombre) ; une série garde sa couleur quand on en masque une autre ; un seul axe
  vertical ; traits 2 px ; barres ≤ 24 px, bout arrondi 4 px ; 2 px d'espace entre segments ;
  le texte n'est jamais de la couleur d'une série ; légende dès 2 séries ; vue tableau partout.
*/

interface DataProps<T> {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Libellés de l'axe horizontal (texte, nombre ou Date) */
  categories?: XValue[];
  /** Lignes brutes (avec `x` et `series[].value`) */
  data?: T[];
  x?: (row: T, index: number) => XValue;
  series: ChartSeries<T>[];
  /** Format des valeurs (axe, info-bulle, tableau) */
  format?: (v: number) => string;
  /** Format de l'axe horizontal */
  xFormat?: (x: XValue) => string;
  /** Titre de l'info-bulle */
  xTooltipFormat?: (x: XValue) => string;
  height?: number;
  loading?: boolean;
  emptyText?: string;
  /** Clic / Entrée sur un point ou une colonne */
  onSelect?: (index: number, x: XValue) => void;
  /** Boutons à droite du titre (filtre local, menu…) */
  actions?: React.ReactNode;
  className?: string;
}

/* ----------------------------------- Outils ----------------------------------- */

function useWidth<E extends HTMLElement>() {
  const ref = useRef<E>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

function useHidden() {
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const toggle = (k: string) =>
    setHidden((h) => {
      const n = new Set(h);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });
  return [hidden, toggle] as const;
}

const textW = (s: string, px = 6.6) => s.length * px;
const DASH = "—";

/* ---------------------------------- Cadre ---------------------------------- */

function ChartFrame({
  title,
  subtitle,
  head,
  table,
  children,
  className,
  actions,
  loading,
  empty,
  emptyText = "Aucune donnée pour cette période.",
  bodyHeight,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  head?: React.ReactNode;
  table: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  actions?: React.ReactNode;
  loading?: boolean;
  empty?: boolean;
  emptyText?: string;
  bodyHeight: number;
}) {
  const [view, setView] = useState<"chart" | "table">("chart");
  return (
    <figure aria-busy={loading || undefined} className={cn("m-0 flex min-w-0 flex-col gap-3 rounded-lg border border-line bg-card p-4", className)}>
      <figcaption className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <b className="block text-sm font-semibold">{title}</b>
          {subtitle && <span className="mt-0.5 block text-xs text-muted">{subtitle}</span>}
        </div>
        <div className="flex items-center gap-2">
          {actions}
          {!empty && (
            <div role="radiogroup" aria-label="Affichage" className="inline-flex gap-0.5 rounded-md bg-soft p-0.5">
              {(["chart", "table"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={view === v}
                  onClick={() => setView(v)}
                  className="h-6 cursor-pointer rounded-[5px] border-0 bg-transparent px-2 text-xs font-medium text-muted aria-checked:bg-card aria-checked:text-ink aria-checked:shadow-[0_1px_2px_rgb(0_0_0/.08)]"
                >
                  {v === "chart" ? "Graphique" : "Tableau"}
                </button>
              ))}
            </div>
          )}
        </div>
      </figcaption>
      {empty && loading ? (
        <div aria-hidden="true" className="ui-skel rounded-md" style={{ height: bodyHeight }} />
      ) : empty ? (
        <div className="flex flex-col items-center justify-center gap-1.5 rounded-md border border-dashed border-line-strong text-center text-[13px] text-muted" style={{ height: bodyHeight }}>
          <Icon name="chart" size={20} className="text-faint" />
          {emptyText}
        </div>
      ) : (
        // Pendant un rechargement : on garde l'ancien tracé, estompé (pas de saut de mise en page)
        <div className={cn("flex flex-col gap-3 transition-opacity duration-200", loading && "pointer-events-none opacity-50")}>
          {head}
          {view === "chart" ? children : table}
        </div>
      )}
    </figure>
  );
}

/** Légende : cliquer masque / affiche une série. La dernière visible reste affichée. */
function ChartLegend({ series, hidden, onToggle, kind, colorOf }: { series: NormalizedSeries[]; hidden: Set<string>; onToggle: (k: string) => void; kind: "line" | "rect"; colorOf: (s: NormalizedSeries) => string }) {
  if (series.length < 2) return null;
  const visible = series.filter((s) => !hidden.has(s.key)).length;
  return (
    <div className="flex flex-wrap gap-1" aria-label="Légende : cliquez pour afficher ou masquer une série">
      {series.map((s) => {
        const on = !hidden.has(s.key);
        return (
          <button
            key={s.key}
            type="button"
            aria-pressed={on}
            disabled={on && visible === 1}
            onClick={() => onToggle(s.key)}
            data-tip={on ? (visible === 1 ? "Au moins une série reste affichée" : `Masquer ${s.label}`) : `Afficher ${s.label}`}
            className={cn(
              "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border-0 bg-transparent px-2 text-xs font-medium text-ink-2 hover:bg-soft disabled:cursor-default disabled:hover:bg-transparent",
              !on && "text-faint line-through decoration-faint",
            )}
          >
            <i className={kind === "line" ? "h-0.5 w-3.5 rounded-full" : "size-2.5 rounded-[3px]"} style={{ background: on ? colorOf(s) : "var(--line-strong)" }} />
            {s.label}
          </button>
        );
      })}
    </div>
  );
}

/** Vue tableau : les mêmes valeurs, lisibles sans survol. */
function ChartTable({ tips, series, format, total }: { tips: string[]; series: NormalizedSeries[]; format: (v: number) => string; total?: boolean }) {
  return (
    <div className="max-h-[320px] overflow-auto rounded-md border border-line">
      <table className="w-full border-collapse text-[13px]">
        <thead className="sticky top-0 bg-head">
          <tr>
            <th scope="col" className="border-b border-line px-3 py-2 text-left font-medium text-ink-2">
              <span className="sr-only">Période</span>
            </th>
            {series.map((s) => (
              <th key={s.key} scope="col" className="border-b border-line px-3 py-2 text-right font-medium text-ink-2">
                {s.label}
              </th>
            ))}
            {total && (
              <th scope="col" className="border-b border-line px-3 py-2 text-right font-semibold text-ink">
                Total
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {tips.map((c, i) => (
            <tr key={i} className="hover:bg-head">
              <th scope="row" className="border-b border-line-soft px-3 py-1.5 text-left font-medium">
                {c}
              </th>
              {series.map((s) => (
                <td key={s.key} className="border-b border-line-soft px-3 py-1.5 text-right tabular-nums">
                  {s.values[i] === null ? DASH : format(s.values[i]!)}
                </td>
              ))}
              {total && <td className="border-b border-line-soft px-3 py-1.5 text-right font-semibold tabular-nums">{format(series.reduce((t, s) => t + (s.values[i] ?? 0), 0))}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Info-bulle : la valeur d'abord (forte), le nom ensuite. */
function ChartTooltip({ x, y, width, title, rows, footer, kind }: { x: number; y: number; width: number; title: string; rows: Array<{ color: string; label: string; value: string }>; footer?: { label: string; value: string }; kind: "line" | "rect" }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(160);
  useEffect(() => {
    if (ref.current && ref.current.offsetWidth !== w) setW(ref.current.offsetWidth);
  });
  const left = x + 14 + w > width ? Math.max(0, x - 14 - w) : x + 14;
  return (
    <div ref={ref} role="status" className="pointer-events-none absolute z-10 min-w-[140px] rounded-lg border border-line bg-card px-3 py-2.5 text-xs shadow-menu" style={{ left, top: Math.max(0, y) }}>
      <div className="mb-1.5 font-medium text-muted">{title}</div>
      <div className="flex flex-col gap-1">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center gap-2">
            <i className={cn("flex-none", kind === "line" ? "h-0.5 w-3 rounded-full" : "size-2 rounded-[2px]")} style={{ background: r.color }} />
            <b className="font-semibold tabular-nums text-ink">{r.value}</b>
            <span className="text-muted">{r.label}</span>
          </div>
        ))}
      </div>
      {footer && (
        <div className="mt-1.5 flex items-center gap-2 border-t border-line pt-1.5">
          <b className="font-semibold tabular-nums text-ink">{footer.value}</b>
          <span className="text-muted">{footer.label}</span>
        </div>
      )}
    </div>
  );
}

/** Libellés de l'axe horizontal : jamais de chevauchement ; celui survolé passe en pastille. */
function XLabels({ labels, X, y, active, minimal, plotW }: { labels: string[]; X: (k: number) => number; y: number; active: number | null; minimal?: boolean; plotW: number }) {
  const n = labels.length;
  const widest = Math.max(0, ...labels.map((l) => textW(l, 6.4))) + 14;
  const step = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(plotW / widest))));
  const shown = (k: number) => (minimal ? k === 0 || k === n - 1 : k === n - 1 || (k % step === 0 && n - 1 - k >= step));
  const anchor = (k: number): "start" | "end" | "middle" => (n > 1 && k === 0 && minimal ? "start" : n > 1 && k === n - 1 && minimal ? "end" : "middle");
  return (
    <g>
      {labels.map((l, k) => {
        if (active !== null && k !== active && Math.abs(X(k) - X(active)) < (textW(labels[active], 6.4) + textW(l, 6.4)) / 2 + 12) return null;
        if (k !== active && !shown(k)) return null;
        if (k === active) {
          const w = textW(l, 6.6) + 14;
          const cx = Math.max(w / 2, Math.min(X(k), X(n - 1) + 6 - w / 2 + 6));
          return (
            <g key={k}>
              <rect x={cx - w / 2} y={y - 13} width={w} height={20} rx={6} style={{ fill: "var(--soft)" }} />
              <text x={cx} y={y + 1} textAnchor="middle" className="fill-ink text-[11px] font-semibold">
                {l}
              </text>
            </g>
          );
        }
        return (
          <text key={k} x={X(k)} y={y + 1} textAnchor={anchor(k)} className="fill-muted text-[11px]">
            {l}
          </text>
        );
      })}
    </g>
  );
}

/** Espace entre deux couleurs d'une colonne empilée (en px) : un simple fil. */
const STACK_GAP = 0.6;

/* ================================== TrendChart ================================== */

export interface TrendChartProps<T = unknown> extends DataProps<T> {
  /** Aire sous la courbe (par défaut : oui pour une seule série) */
  area?: boolean;
  /** "smooth" : courbe souple (Catmull-Rom) · "monotone" : lissée sans jamais dépasser les valeurs */
  curve?: "linear" | "smooth" | "monotone";
  /** Couleur d'une série unique (par défaut : couleur de l'école) */
  color?: string;
  yMin?: number;
  yMax?: number;
  /** Clé de la série à mettre en avant : les autres passent en gris */
  emphasis?: string;
  /** "minimal" : sans graduations verticales, dates de début et de fin seulement */
  axis?: "full" | "minimal";
  /**
   * Grands chiffres au-dessus du graphique (une colonne par série, qui sert aussi de légende).
   * Ils suivent le survol. delta : variation avec le point précédent (ou le premier : compareTo "first").
   */
  headline?: boolean | { delta?: "percent" | "difference" | "none"; compareTo?: "previous" | "first" };
}

export function TrendChart<T = unknown>(props: TrendChartProps<T>) {
  const { title, subtitle, format = formatNumber, height = 220, area, curve = "linear", color, yMin, yMax, emphasis, axis = "full", headline, loading, emptyText, onSelect, actions, className } = props;
  const norm = useMemo(() => normalizeChart(props), [props.categories, props.data, props.x, props.series, props.xFormat, props.xTooltipFormat]); // eslint-disable-line react-hooks/exhaustive-deps
  const { labels, tips, xs, series } = norm;
  const [hidden, toggle] = useHidden();
  const [box, width] = useWidth<HTMLDivElement>();
  const [idx, setIdx] = useState<number | null>(null);
  const uid = safeId(useId());
  const n = labels.length;
  const single = series.length === 1;
  const colorOf = (s: NormalizedSeries) => (emphasis && s.key !== emphasis ? "var(--faint)" : (s.color ?? (single ? (color ?? "var(--accent)") : seriesColor(s.slot))));
  const vis = series.filter((s) => !hidden.has(s.key));
  // la série mise en avant est dessinée en dernier (au-dessus)
  const drawOrder = emphasis ? [...vis.filter((s) => s.key !== emphasis), ...vis.filter((s) => s.key === emphasis)] : vis;
  const showArea = area ?? single;
  const empty = !n || !hasValues(series);

  const all = vis.flatMap((s) => s.values.filter((v): v is number => v !== null));
  const dataMin = all.length ? Math.min(...all) : 0;
  const dataMax = all.length ? Math.max(...all) : 1;
  const ticks = niceTicks(yMax ?? Math.max(dataMax, (yMin ?? Math.min(0, dataMin)) + 1), 4, yMin ?? Math.min(0, dataMin));
  const top = ticks[ticks.length - 1];
  const bottom = ticks[0];
  const span = Math.max(Math.abs(top), Math.abs(bottom));
  const minimal = axis === "minimal";
  const yLabelW = minimal ? 0 : Math.max(...ticks.map((t) => textW(tickLabel(t, span, format)))) + 10;

  const lastIdx = (s: NormalizedSeries) => {
    for (let k = s.values.length - 1; k >= 0; k--) if (s.values[k] !== null) return k;
    return -1;
  };
  const endLabelsWanted = !headline && vis.length <= 4;
  const endText = (s: NormalizedSeries) => (single ? format(s.values[lastIdx(s)] ?? 0) : s.label);
  const endW = endLabelsWanted ? Math.max(...vis.map((s) => textW(endText(s), 6.4))) + 18 : 12;

  const m = { t: 10, r: Math.min(endW, width * 0.28), b: 28, l: yLabelW + (minimal ? 4 : 0) };
  const plotW = Math.max(10, width - m.l - m.r);
  const X = (k: number) => m.l + (n <= 1 ? plotW / 2 : (k / (n - 1)) * plotW);
  const Y = (v: number) => m.t + height - ((v - bottom) / (top - bottom || 1)) * height;

  let endLabels: Array<{ s: NormalizedSeries; y: number }> | null = endLabelsWanted ? vis.filter((s) => lastIdx(s) === n - 1).map((s) => ({ s, y: Y(s.values[n - 1]!) })) : null;
  if (endLabels && endLabels.length > 1) {
    const ys = endLabels.map((l) => l.y).sort((a, b) => a - b);
    if (ys.some((y, k) => k > 0 && y - ys[k - 1] < 14)) endLabels = null; // trop proches : la légende suffit
  }

  const pick = (e: React.MouseEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1))));
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      setIdx((k) => Math.max(0, Math.min(n - 1, (k ?? n - 1) + (e.key === "ArrowRight" ? 1 : -1))));
    } else if (e.key === "Home") setIdx(0);
    else if (e.key === "End") setIdx(n - 1);
    else if (e.key === "Escape") setIdx(null);
    else if (e.key === "Enter" && idx !== null && onSelect) onSelect(idx, xs[idx]);
  };

  // En-tête de chiffres (sert de légende cliquable)
  const deltaMode = typeof headline === "object" ? (headline.delta ?? "percent") : "percent";
  const deltaFrom = typeof headline === "object" ? (headline.compareTo ?? "previous") : "previous";
  const head = headline ? (
    <div className="flex flex-wrap gap-x-8 gap-y-3">
      {series.map((s) => {
        const on = !hidden.has(s.key);
        const k = idx ?? lastIdx(s);
        const v = k >= 0 ? s.values[k] : null;
        // Point de comparaison : le précédent (par défaut) ou le premier de la période
        let refK = -1;
        if (deltaFrom === "first") refK = s.values.findIndex((x) => x !== null);
        else for (let j = k - 1; j >= 0; j--) if (s.values[j] !== null) { refK = j; break; }
        const ref = refK >= 0 && refK !== k ? s.values[refK]! : null;
        const diff = v !== null && ref !== null ? v - ref : null;
        const pct = diff !== null && ref ? (diff / Math.abs(ref)) * 100 : null;
        const good = diff === null ? true : (diff >= 0) === s.higherIsBetter;
        return (
          <button
            key={s.key}
            type="button"
            aria-pressed={on}
            disabled={series.length < 2 || (on && vis.length === 1)}
            onClick={() => toggle(s.key)}
            className={cn("flex min-w-0 cursor-pointer flex-col items-start gap-0.5 border-0 bg-transparent p-0 text-left disabled:cursor-default", !on && "opacity-45")}
          >
            <span className="flex items-center gap-1.5 text-xs font-medium text-ink-2">
              <i className="h-0.5 w-3 rounded-full" style={{ background: colorOf(s) }} />
              {s.label}
            </span>
            <span className="flex flex-wrap items-center gap-2">
              <b className="text-2xl font-semibold leading-8 text-ink">{v === null ? DASH : format(v)}</b>
              {deltaMode !== "none" && diff !== null && Math.abs(diff) > 1e-9 && (
                <span
                  title={`par rapport à ${tips[refK]}`}
                  className={cn("inline-flex items-center gap-[3px] rounded-full px-2 py-0.5 text-xs font-semibold", good ? "bg-ok-bg text-ok-ink" : "bg-bad-bg text-bad-ink")}
                >
                  <Icon name={diff >= 0 ? "arrow-up" : "arrow-down"} size={12} strokeWidth={2.4} />
                  {deltaMode === "percent" && pct !== null ? `${formatNumber(Math.abs(pct))} %` : format(Math.abs(diff))}
                </span>
              )}
            </span>
            <span className="text-[11px] text-muted">{tips[k] ?? ""}</span>
          </button>
        );
      })}
    </div>
  ) : (
    <ChartLegend series={series} hidden={hidden} onToggle={toggle} kind="line" colorOf={colorOf} />
  );

  const summary = `${typeof title === "string" ? title : "Graphique"} : ${vis
    .map((s) => {
      const f = s.values.find((v) => v !== null);
      const l = s.values[lastIdx(s)];
      return `${s.label} de ${f === undefined || f === null ? DASH : format(f)} à ${l === null || l === undefined ? DASH : format(l)}`;
    })
    .join(", ")}, de ${labels[0] ?? ""} à ${labels[n - 1] ?? ""}.`;

  const H = height + m.t + m.b;
  return (
    <ChartFrame
      title={title}
      subtitle={subtitle}
      actions={actions}
      className={className}
      loading={loading}
      empty={empty}
      emptyText={emptyText}
      bodyHeight={H}
      head={head}
      table={<ChartTable tips={tips} series={series} format={format} />}
    >
      <div
        ref={box}
        tabIndex={0}
        role="group"
        aria-label={`${summary} Flèches gauche et droite pour lire les valeurs${onSelect ? ", Entrée pour ouvrir le détail" : ""}.`}
        onKeyDown={onKey}
        onFocus={() => setIdx((k) => k ?? n - 1)}
        onBlur={() => setIdx(null)}
        className="relative rounded-md outline-none focus-visible:shadow-[0_0_0_2px_var(--accent)]"
        style={{ height: H }}
      >
        {width > 0 && (
          <svg width={width} height={H} className="block overflow-visible" aria-hidden="true">
            <defs>
              {vis.map((s) => (
                <linearGradient key={s.key} id={`${uid}-g${s.slot}`} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" style={{ stopColor: colorOf(s), stopOpacity: 0.16 }} />
                  <stop offset="1" style={{ stopColor: colorOf(s), stopOpacity: 0.02 }} />
                </linearGradient>
              ))}
            </defs>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={m.l} x2={m.l + plotW} y1={Y(t)} y2={Y(t)} style={{ stroke: t === 0 || (t === bottom && bottom > 0) ? "var(--line-strong)" : "var(--line-soft)" }} />
                {!minimal && (
                  <text x={m.l - 8} y={Y(t)} dy="0.32em" textAnchor="end" className="fill-muted text-[11px] tabular-nums">
                    {tickLabel(t, span, format)}
                  </text>
                )}
              </g>
            ))}
            <XLabels labels={labels} X={X} y={m.t + height + 18} active={idx} minimal={minimal} plotW={plotW} />
            {drawOrder.map((s) => (
              <g key={s.key}>
                {runs(s.values).map((run, r) => {
                  const pts = run.map(({ i, v }) => [X(i), Y(v)] as [number, number]);
                  const d = curve === "smooth" ? curvePath(pts, { top: m.t, bottom: m.t + height }) : curve === "monotone" ? monotonePath(pts) : linearPath(pts);
                  const base = Y(Math.max(bottom, Math.min(0, top)));
                  return (
                    <g key={r}>
                      {showArea && pts.length > 1 && <path d={`${d}L${pts[pts.length - 1][0]},${base}L${pts[0][0]},${base}Z`} fill={`url(#${uid}-g${s.slot})`} />}
                      {pts.length === 1 && <circle cx={pts[0][0]} cy={pts[0][1]} r={2.5} style={{ fill: colorOf(s) }} />}
                      <path d={d} fill="none" style={{ stroke: colorOf(s) }} strokeWidth={emphasis && s.key !== emphasis ? 1.5 : 2} strokeLinejoin="round" strokeLinecap="round" />
                    </g>
                  );
                })}
              </g>
            ))}
            {idx === null &&
              drawOrder.map((s) => {
                const k = lastIdx(s);
                return k >= 0 ? <circle key={s.key} cx={X(k)} cy={Y(s.values[k]!)} r={4} style={{ fill: colorOf(s), stroke: "var(--card)" }} strokeWidth={2} /> : null;
              })}
            {endLabels?.map(({ s, y }) => (
              <text key={s.key} x={X(n - 1) + 9} y={y} dy="0.32em" className="fill-ink-2 text-[11px] font-medium">
                {endText(s)}
              </text>
            ))}
            {idx !== null && (
              <g>
                <line x1={X(idx)} x2={X(idx)} y1={m.t} y2={m.t + height} style={{ stroke: "var(--line-strong)" }} />
                {drawOrder.map((s) =>
                  s.values[idx] === null ? null : <circle key={s.key} cx={X(idx)} cy={Y(s.values[idx]!)} r={4} style={{ fill: colorOf(s), stroke: "var(--card)" }} strokeWidth={2} />,
                )}
              </g>
            )}
            <rect
              x={m.l - 8}
              y={m.t}
              width={plotW + 16}
              height={height}
              fill="transparent"
              onPointerMove={(e) => setIdx(pick(e))}
              onPointerLeave={() => setIdx(null)}
              onClick={(e) => {
                const k = pick(e);
                onSelect?.(k, xs[k]);
              }}
              style={{ cursor: onSelect ? "pointer" : "crosshair" }}
            />
          </svg>
        )}
        {idx !== null && width > 0 && !headline && (
          <ChartTooltip
            kind="line"
            x={X(idx)}
            y={Math.min(m.t + height - 40, ...vis.filter((s) => s.values[idx] !== null).map((s) => Y(s.values[idx]!))) - 10}
            width={width}
            title={tips[idx]}
            rows={vis.map((s) => ({ color: colorOf(s), label: s.label, value: s.values[idx] === null ? DASH : format(s.values[idx]!) }))}
          />
        )}
      </div>
    </ChartFrame>
  );
}

/* ================================= ColumnChart ================================= */

/** Colonne : bout de donnée arrondi (4 px), base droite. `down` pour une valeur négative. */
function colPath(x: number, y: number, w: number, h: number, round: boolean, down = false) {
  if (h <= 0.5) return "";
  const r = round ? Math.min(4, h, w / 2) : 0;
  if (!down) return `M${x},${y + h}V${y + r}${r ? `Q${x},${y} ${x + r},${y}` : ""}H${x + w - r}${r ? `Q${x + w},${y} ${x + w},${y + r}` : ""}V${y + h}Z`;
  return `M${x},${y}V${y + h - r}${r ? `Q${x},${y + h} ${x + r},${y + h}` : ""}H${x + w - r}${r ? `Q${x + w},${y + h} ${x + w},${y + h - r}` : ""}V${y}Z`;
}

export interface ColumnChartProps<T = unknown> extends DataProps<T> {
  /** Plusieurs séries : côte à côte (grouped) ou empilées (stacked, valeurs positives) */
  mode?: "grouped" | "stacked";
  color?: string;
  /** Série unique : mettre une colonne en avant, les autres plus claires */
  highlight?: number;
  /** Valeur au-dessus des colonnes (série unique, si la place le permet) */
  showValues?: boolean;
}

export function ColumnChart<T = unknown>(props: ColumnChartProps<T>) {
  const { title, subtitle, mode = "grouped", format = formatNumber, height = 220, color, highlight, showValues, loading, emptyText, onSelect, actions, className } = props;
  const norm = useMemo(() => normalizeChart(props), [props.categories, props.data, props.x, props.series, props.xFormat, props.xTooltipFormat]); // eslint-disable-line react-hooks/exhaustive-deps
  const { labels, tips, xs, series } = norm;
  const [hidden, toggle] = useHidden();
  const [box, width] = useWidth<HTMLDivElement>();
  const [idx, setIdx] = useState<number | null>(null);
  const single = series.length === 1;
  const stacked = mode === "stacked" && !single;
  const colorOf = (s: NormalizedSeries) => s.color ?? (single ? (color ?? "var(--accent)") : seriesColor(s.slot));
  const vis = series.filter((s) => !hidden.has(s.key));
  const n = labels.length;
  const empty = !n || !hasValues(series);
  const val = (s: NormalizedSeries, k: number) => s.values[k] ?? 0;
  const sums = labels.map((_, k) => vis.reduce((t, s) => t + Math.max(0, val(s, k)), 0));
  const all = vis.flatMap((s) => s.values.filter((v): v is number => v !== null));
  const max = Math.max(1, ...(stacked ? sums : all));
  const min = stacked ? 0 : Math.min(0, ...all);
  const ticks = niceTicks(max, 4, min);
  const top = ticks[ticks.length - 1];
  const bottom = ticks[0];
  const span = Math.max(Math.abs(top), Math.abs(bottom));
  const yLabelW = Math.max(...ticks.map((t) => textW(tickLabel(t, span, format)))) + 10;
  const labelsOn = single && showValues !== false;
  const m = { t: labelsOn ? 18 : 10, r: 4, b: labelsOn && min < 0 ? 44 : 28, l: yLabelW };
  const plotW = Math.max(10, width - m.l - m.r);
  const band = plotW / Math.max(1, n);
  const Y = (v: number) => m.t + height - ((v - bottom) / (top - bottom || 1)) * height;
  const groupN = stacked ? 1 : vis.length;
  const barW = Math.max(3, Math.min(24, (band * 0.72 - (groupN - 1) * 2) / groupN));
  const groupW = groupN * barW + (groupN - 1) * 2;
  const valuesFit = labelsOn && Math.max(...series[0].values.map((v) => (v === null ? 0 : textW(format(v), 6.4)))) + 4 <= band;
  const X = (k: number) => m.l + k * band + band / 2;

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      setIdx((k) => Math.max(0, Math.min(n - 1, (k ?? -1) + (e.key === "ArrowRight" ? 1 : -1))));
    } else if (e.key === "Home") setIdx(0);
    else if (e.key === "End") setIdx(n - 1);
    else if (e.key === "Escape") setIdx(null);
    else if (e.key === "Enter" && idx !== null && onSelect) onSelect(idx, xs[idx]);
  };
  const H = height + m.t + m.b;
  const summary = `${typeof title === "string" ? title : "Graphique"} : ${n} colonnes, ${vis.map((s) => s.label).join(", ")}.`;

  return (
    <ChartFrame
      title={title}
      subtitle={subtitle}
      actions={actions}
      className={className}
      loading={loading}
      empty={empty}
      emptyText={emptyText}
      bodyHeight={H}
      head={<ChartLegend series={series} hidden={hidden} onToggle={toggle} kind="rect" colorOf={colorOf} />}
      table={<ChartTable tips={tips} series={series} format={format} total={stacked} />}
    >
      <div
        ref={box}
        tabIndex={0}
        role="group"
        aria-label={`${summary} Flèches gauche et droite pour lire les valeurs${onSelect ? ", Entrée pour ouvrir le détail" : ""}.`}
        onKeyDown={onKey}
        onFocus={() => setIdx((k) => k ?? 0)}
        onBlur={() => setIdx(null)}
        className="relative rounded-md outline-none focus-visible:shadow-[0_0_0_2px_var(--accent)]"
        style={{ height: H }}
      >
        {width > 0 && (
          <svg width={width} height={H} className="block" aria-hidden="true">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={m.l} x2={m.l + plotW} y1={Y(t)} y2={Y(t)} style={{ stroke: t === 0 ? "var(--line-strong)" : "var(--line-soft)" }} />
                <text x={m.l - 8} y={Y(t)} dy="0.32em" textAnchor="end" className="fill-muted text-[11px] tabular-nums">
                  {tickLabel(t, span, format)}
                </text>
              </g>
            ))}
            {labels.map((_, k) => {
              const x0 = m.l + k * band + (band - groupW) / 2;
              const dim = idx !== null && idx !== k;
              let cum = 0;
              const topSlot = stacked ? [...vis].reverse().find((s) => val(s, k) > 0)?.slot : undefined;
              return (
                <g key={k} style={{ opacity: dim ? 0.45 : 1, transition: "opacity .12s" }}>
                  {vis.map((s, j) => {
                    const v = val(s, k);
                    if (stacked) {
                      if (v <= 0) return null;
                      const yTop = Y(cum + v);
                      const yBot = Y(cum) - (cum > 0 ? STACK_GAP : 0); // fil très fin entre les couleurs
                      cum += v;
                      return <path key={s.key} d={colPath(x0, yTop, barW, yBot - yTop, s.slot === topSlot)} style={{ fill: colorOf(s) }} />;
                    }
                    if (s.values[k] === null) return null;
                    const grey = single && highlight !== undefined && highlight !== k;
                    const y0 = Y(Math.max(0, v));
                    const h = Math.abs(Y(v) - Y(0));
                    return <path key={s.key} d={colPath(x0 + j * (barW + 2), y0, barW, h, true, v < 0)} style={{ fill: grey ? "var(--accent-300)" : colorOf(s) }} />;
                  })}
                  {valuesFit && series[0].values[k] !== null && (
                    <text
                      x={x0 + barW / 2}
                      y={val(series[0], k) >= 0 ? Y(val(series[0], k)) - 6 : Y(val(series[0], k)) + 14}
                      textAnchor="middle"
                      className="fill-ink-2 text-[11px] font-medium tabular-nums"
                    >
                      {format(val(series[0], k))}
                    </text>
                  )}
                  <rect
                    x={m.l + k * band}
                    y={m.t}
                    width={band}
                    height={height}
                    fill="transparent"
                    onPointerEnter={() => setIdx(k)}
                    onPointerLeave={() => setIdx(null)}
                    onClick={() => onSelect?.(k, xs[k])}
                    style={{ cursor: onSelect ? "pointer" : "default" }}
                  />
                </g>
              );
            })}
            <XLabels labels={labels} X={X} y={m.t + height + (labelsOn && min < 0 ? 34 : 18)} active={idx} plotW={plotW} />
          </svg>
        )}
        {idx !== null && width > 0 && (
          <ChartTooltip
            kind="rect"
            x={X(idx) + groupW / 2}
            y={(stacked ? Y(sums[idx]) : Math.min(...vis.map((s) => Y(Math.max(0, val(s, idx)))))) - 6}
            width={width}
            title={tips[idx]}
            rows={(stacked ? [...vis].reverse() : vis).map((s) => ({ color: colorOf(s), label: s.label, value: s.values[idx] === null ? DASH : format(val(s, idx)) }))}
            footer={stacked ? { label: "Total", value: format(sums[idx]) } : undefined}
          />
        )}
      </div>
    </ChartFrame>
  );
}

/* ================================== RankedBars ================================== */

export interface RankedItem {
  label: string;
  value: number;
  sub?: string;
  /** Identifiant renvoyé par onSelect */
  id?: string;
}

export interface RankedBarsProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  items: RankedItem[];
  format?: (v: number) => string;
  sort?: boolean;
  color?: string;
  limit?: number;
  valueLabel?: string;
  loading?: boolean;
  emptyText?: string;
  onSelect?: (item: RankedItem) => void;
  actions?: React.ReactNode;
  className?: string;
}

/** Barres horizontales classées : comparer des parts, valeur au bout de chaque barre. */
export function RankedBars({ title, subtitle, items, format = formatNumber, sort = true, color = "var(--accent)", limit = 8, valueLabel = "Valeur", loading, emptyText, onSelect, actions, className }: RankedBarsProps) {
  const [all, setAll] = useState(false);
  const rows = useMemo(() => (sort ? [...items].sort((a, b) => b.value - a.value) : items), [items, sort]);
  const max = Math.max(1, ...rows.map((r) => r.value));
  const shown = all ? rows : rows.slice(0, limit);
  const Row = onSelect ? "button" : "div";
  return (
    <ChartFrame
      title={title}
      subtitle={subtitle}
      actions={actions}
      className={className}
      loading={loading}
      empty={!rows.length}
      emptyText={emptyText}
      bodyHeight={Math.min(limit, 6) * 40}
      table={<ChartTable tips={rows.map((r) => r.label)} series={[{ key: "v", label: valueLabel, values: rows.map((r) => r.value), higherIsBetter: true, slot: 0 }]} format={format} />}
    >
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {shown.map((r) => (
          <li key={r.id ?? r.label}>
            <Row
              {...(onSelect ? { type: "button" as const, onClick: () => onSelect(r) } : { tabIndex: 0 })}
              data-tip={`${r.label} : ${format(r.value)}`}
              className={cn(
                "grid w-full grid-cols-[minmax(84px,32%)_1fr] items-center gap-3 rounded-md border-0 bg-transparent px-1 py-1 text-left text-ink outline-none hover:bg-head focus-visible:shadow-[0_0_0_2px_var(--accent)]",
                onSelect && "cursor-pointer",
              )}
            >
              <span className="min-w-0">
                <span className="ui-trunc text-[13px] font-medium">{r.label}</span>
                {r.sub && <span className="ui-trunc text-[11px] text-muted">{r.sub}</span>}
              </span>
              <span className="flex min-w-0 items-center gap-2">
                <i className="block h-5 rounded-r-[4px]" style={{ width: `calc(${(Math.max(0, r.value) / max) * 100}% - ${(Math.max(0, r.value) / max) * 72}px)`, minWidth: r.value > 0 ? 3 : 0, background: color }} />
                <b className="flex-none text-xs font-semibold tabular-nums">{format(r.value)}</b>
              </span>
            </Row>
          </li>
        ))}
      </ul>
      {rows.length > limit && (
        <button type="button" onClick={() => setAll(!all)} className="cursor-pointer self-start border-0 bg-transparent p-0 text-xs font-semibold text-accent-700">
          {all ? "Voir moins" : `Voir les ${rows.length} lignes`}
        </button>
      )}
    </ChartFrame>
  );
}

/* ================================= DivergingBars ================================= */

export interface DivergingBarsProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  items: RankedItem[];
  format?: (v: number) => string;
  /** Libellés de la légende */
  labels?: { positive: string; negative: string };
  /** Une hausse est-elle une bonne nouvelle ? (couleur bleue = bon, rouge = mauvais) */
  higherIsBetter?: boolean;
  sort?: boolean;
  loading?: boolean;
  emptyText?: string;
  onSelect?: (item: RankedItem) => void;
  actions?: React.ReactNode;
  className?: string;
}

/**
 * Barres de part et d'autre de zéro : écart au budget, évolution des effectifs,
 * différence avec l'an dernier… Deux couleurs opposées, axe neutre au milieu.
 */
export function DivergingBars({
  title,
  subtitle,
  items,
  format = formatNumber,
  labels = { positive: "Hausse", negative: "Baisse" },
  higherIsBetter = true,
  sort = true,
  loading,
  emptyText,
  onSelect,
  actions,
  className,
}: DivergingBarsProps) {
  const rows = useMemo(() => (sort ? [...items].sort((a, b) => b.value - a.value) : items), [items, sort]);
  const maxPos = Math.max(0, ...rows.map((r) => r.value));
  const maxNeg = Math.max(0, ...rows.map((r) => -r.value));
  const total = maxPos + maxNeg || 1;
  const zero = (maxNeg / total) * 100; // position de l'axe, en %
  const posColor = higherIsBetter ? "var(--series-1)" : "var(--series-8)";
  const negColor = higherIsBetter ? "var(--series-8)" : "var(--series-1)";
  const signed = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${format(Math.abs(v))}`;
  const Row = onSelect ? "button" : "div";
  return (
    <ChartFrame
      title={title}
      subtitle={subtitle}
      actions={actions}
      className={className}
      loading={loading}
      empty={!rows.length}
      emptyText={emptyText}
      bodyHeight={240}
      head={
        <div className="flex flex-wrap gap-4 text-xs font-medium text-ink-2">
          <span className="inline-flex items-center gap-1.5">
            <i className="size-2.5 rounded-[3px]" style={{ background: posColor }} />
            {labels.positive}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="size-2.5 rounded-[3px]" style={{ background: negColor }} />
            {labels.negative}
          </span>
        </div>
      }
      table={<ChartTable tips={rows.map((r) => r.label)} series={[{ key: "v", label: "Écart", values: rows.map((r) => r.value), higherIsBetter, slot: 0 }]} format={signed} />}
    >
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {rows.map((r) => {
          const w = (Math.abs(r.value) / total) * 100;
          const pos = r.value >= 0;
          return (
            <li key={r.id ?? r.label}>
              <Row
                {...(onSelect ? { type: "button" as const, onClick: () => onSelect(r) } : { tabIndex: 0 })}
                data-tip={`${r.label} : ${signed(r.value)}`}
                className={cn(
                  "grid w-full grid-cols-[minmax(84px,28%)_1fr] items-center gap-3 rounded-md border-0 bg-transparent px-1 py-1 text-left text-ink outline-none hover:bg-head focus-visible:shadow-[0_0_0_2px_var(--accent)]",
                  onSelect && "cursor-pointer",
                )}
              >
                <span className="min-w-0">
                  <span className="ui-trunc text-[13px] font-medium">{r.label}</span>
                  {r.sub && <span className="ui-trunc text-[11px] text-muted">{r.sub}</span>}
                </span>
                {/* zone des barres : 52 px de marge de chaque côté pour la valeur */}
                <span className="relative block h-6 px-[52px]">
                  <span className="relative block h-full">
                    <span className="absolute inset-y-[-4px] w-px bg-line-strong" style={{ left: `${zero}%` }} />
                    <i
                      className={cn("absolute top-1/2 h-4 -translate-y-1/2", pos ? "rounded-r-[4px]" : "rounded-l-[4px]")}
                      style={{ left: pos ? `${zero}%` : `${zero - w}%`, width: `${w}%`, minWidth: r.value ? 2 : 0, background: pos ? posColor : negColor }}
                    />
                    <b
                      className="absolute top-1/2 -translate-y-1/2 whitespace-nowrap text-xs font-semibold tabular-nums"
                      style={pos ? { left: `calc(${zero + w}% + 6px)` } : { right: `calc(${100 - zero + w}% + 6px)` }}
                    >
                      {signed(r.value)}
                    </b>
                  </span>
                </span>
              </Row>
            </li>
          );
        })}
      </ul>
    </ChartFrame>
  );
}
