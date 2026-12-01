/*
  Outils de données pour les graphiques : formats, graduations, courbes,
  et agrégation de listes brutes (paiements, présences…) en séries prêtes à tracer.
  Aucun "use client" : utilisable côté serveur (route API, composant serveur).
*/

export type XValue = string | number | Date;

/** Une série. Donnez `values` (tableau) OU `value` (lecture dans chaque ligne de `data`). */
export interface ChartSeries<T = unknown> {
  key: string;
  label: string;
  values?: Array<number | null | undefined>;
  value?: (row: T, index: number) => number | null | undefined;
  /** Couleur imposée (ex. "var(--ok)" pour une série de statut). Par défaut : ordre fixe --series-1…8 */
  color?: string;
  /** Pour les variations : true si une hausse est une bonne nouvelle (par défaut true) */
  higherIsBetter?: boolean;
}

export interface NormalizedSeries {
  key: string;
  label: string;
  values: Array<number | null>;
  color?: string;
  higherIsBetter: boolean;
  /** Place dans la liste complète : fixe la couleur, même si d'autres séries sont masquées */
  slot: number;
}

const SERIES = Array.from({ length: 8 }, (_, i) => `var(--series-${i + 1})`);
/** Couleur d'une série selon sa place dans la liste complète (jamais selon ce qui est visible). */
export const seriesColor = (i: number) => SERIES[i % 8];

/* ------------------------------- Formats ------------------------------- */

const nf = (o?: Intl.NumberFormatOptions) => new Intl.NumberFormat("fr-FR", o);
export const formatNumber = (v: number) => nf({ maximumFractionDigits: 1 }).format(v);
export const formatPercent = (v: number) => `${nf({ maximumFractionDigits: 1 }).format(v)} %`;
export const formatUSD = (v: number) => `USD ${nf({ maximumFractionDigits: 0 }).format(v)}`;
export const formatCompact = (v: number) => nf({ notation: "compact", maximumFractionDigits: 1 }).format(v);

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** « 5 nov. » */
export const formatDayShort = (d: Date) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
/** « Jeudi 5 novembre » */
export const formatDayLong = (d: Date) => cap(d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }));
/** « nov. » */
export const formatMonthShort = (d: Date) => d.toLocaleDateString("fr-FR", { month: "short" });
/** « Novembre 2026 » */
export const formatMonthLong = (d: Date) => cap(d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }));
/** « Semaine du 2 nov. » */
export const formatWeek = (d: Date) => `Semaine du ${formatDayShort(d)}`;

export function toDate(v: XValue): Date {
  return v instanceof Date ? v : new Date(v);
}

/* ------------------------------ Normalisation ------------------------------ */

export interface NormalizeInput<T> {
  categories?: XValue[];
  data?: T[];
  x?: (row: T, index: number) => XValue;
  series: ChartSeries<T>[];
  xFormat?: (x: XValue) => string;
  xTooltipFormat?: (x: XValue) => string;
}

/** Ramène les deux façons de donner les données à une seule forme. */
export function normalizeChart<T>({ categories, data, x, series, xFormat, xTooltipFormat }: NormalizeInput<T>) {
  const xs: XValue[] = data && x ? data.map(x) : categories ?? [];
  const isDate = xs.length > 0 && xs[0] instanceof Date;
  const axis = xFormat ?? ((v: XValue) => (v instanceof Date ? formatDayShort(v) : String(v)));
  const tip = xTooltipFormat ?? ((v: XValue) => (v instanceof Date ? formatDayLong(v) : String(v)));
  const out: NormalizedSeries[] = series.map((s, slot) => ({
    key: s.key,
    label: s.label,
    color: s.color,
    higherIsBetter: s.higherIsBetter ?? true,
    slot,
    values: (s.values ?? (data && s.value ? data.map((row, i) => s.value!(row, i)) : [])).map((v) =>
      v === null || v === undefined || Number.isNaN(v) ? null : Number(v),
    ),
  }));
  return { xs, isDate, labels: xs.map(axis), tips: xs.map(tip), series: out };
}

export const hasValues = (series: NormalizedSeries[]) => series.some((s) => s.values.some((v) => v !== null));

/* ------------------------------- Graduations ------------------------------- */

/** Graduations « rondes » couvrant [min, max]. */
export function niceTicks(max: number, count = 4, min = 0): number[] {
  if (!(max > min)) {
    const m = Math.max(1, Math.abs(max));
    return min < 0 ? [-m, 0, m] : [min, min + m];
  }
  const raw = (max - min) / count;
  const p = 10 ** Math.floor(Math.log10(raw));
  const n = raw / p;
  const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
  const top = Math.ceil(max / step - 1e-9) * step;
  const bottom = Math.floor(min / step + 1e-9) * step;
  const out: number[] = [];
  for (let v = bottom; v <= top + step / 2; v += step) out.push(Math.round(v * 1e6) / 1e6);
  return out;
}

/** Libellé d'axe : en entier sous 10 000, compact au-delà (10 k, 1,2 M). */
export function tickLabel(v: number, span: number, format?: (v: number) => string) {
  if (span >= 10000) return formatCompact(v);
  return format ? format(v) : formatNumber(v);
}

/* --------------------------------- Courbes --------------------------------- */

type Pt = [number, number];

/** Segments continus (une valeur manquante coupe la ligne). */
export function runs(values: Array<number | null>): Array<Array<{ i: number; v: number }>> {
  const out: Array<Array<{ i: number; v: number }>> = [];
  let cur: Array<{ i: number; v: number }> = [];
  values.forEach((v, i) => {
    if (v === null) {
      if (cur.length) out.push(cur);
      cur = [];
    } else cur.push({ i, v });
  });
  if (cur.length) out.push(cur);
  return out;
}

export const linearPath = (p: Pt[]) => p.map(([x, y], k) => `${k ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");

/**
 * Courbe lissée monotone (méthode de Steffen, comme d3.curveMonotoneX / Recharts « monotone ») :
 * arrondis réguliers aux sommets, sans cassure, et la courbe ne dépasse jamais les vraies valeurs.
 */
export function monotonePath(p: Pt[]): string {
  const n = p.length;
  if (n < 3) return linearPath(p);
  const sign = (v: number) => (v < 0 ? -1 : 1);
  const t: number[] = new Array(n);
  for (let i = 1; i < n - 1; i++) {
    const h0 = p[i][0] - p[i - 1][0];
    const h1 = p[i + 1][0] - p[i][0];
    const s0 = (p[i][1] - p[i - 1][1]) / (h0 || 1);
    const s1 = (p[i + 1][1] - p[i][1]) / (h1 || 1);
    const q = (s0 * h1 + s1 * h0) / (h0 + h1 || 1);
    t[i] = (sign(s0) + sign(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(q)) || 0;
  }
  // Extrémités : tangente qui prolonge doucement le premier / dernier segment
  const end = (i0: number, i1: number, ti: number) => {
    const h = p[i1][0] - p[i0][0];
    return h ? ((3 * (p[i1][1] - p[i0][1])) / h - ti) / 2 : ti;
  };
  t[0] = end(0, 1, t[1]);
  t[n - 1] = end(n - 2, n - 1, t[n - 2]);
  let s = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const dx = (p[i + 1][0] - p[i][0]) / 3;
    s += `C${(p[i][0] + dx).toFixed(1)},${(p[i][1] + t[i] * dx).toFixed(1)} ${(p[i + 1][0] - dx).toFixed(1)},${(p[i + 1][1] - t[i + 1] * dx).toFixed(1)} ${p[i + 1][0].toFixed(1)},${p[i + 1][1].toFixed(1)}`;
  }
  return s;
}

/**
 * Courbe souple (Catmull-Rom centripète, comme d3.curveCatmullRom.alpha(0.5)) :
 * passe par chaque point, sans cassure ni boucle. Elle peut légèrement arrondir
 * au-delà d'un sommet ; `bounds` la garde dans la zone du graphique.
 */
export function curvePath(p: Pt[], bounds?: { top: number; bottom: number }): string {
  const n = p.length;
  if (n < 3) return linearPath(p);
  const clampY = (y: number) => (bounds ? Math.max(bounds.top, Math.min(bounds.bottom, y)) : y);
  const d = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  let s = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = p[i - 1] ?? p[i];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2] ?? p2;
    const l01 = Math.sqrt(d(p0, p1)), l12 = Math.sqrt(d(p1, p2)), l23 = Math.sqrt(d(p2, p3));
    const l01_2 = l01 * l01, l12_2 = l12 * l12, l23_2 = l23 * l23;
    let c1x = p1[0], c1y = p1[1], c2x = p2[0], c2y = p2[1];
    if (l01 > 1e-6) {
      const a = 2 * l01_2 + 3 * l01 * l12 + l12_2;
      const k = 3 * l01 * (l01 + l12);
      c1x = (p1[0] * a - p0[0] * l12_2 + p2[0] * l01_2) / k;
      c1y = (p1[1] * a - p0[1] * l12_2 + p2[1] * l01_2) / k;
    }
    if (l23 > 1e-6) {
      const b = 2 * l23_2 + 3 * l23 * l12 + l12_2;
      const k = 3 * l23 * (l23 + l12);
      c2x = (p2[0] * b + p1[0] * l23_2 - p3[0] * l12_2) / k;
      c2y = (p2[1] * b + p1[1] * l23_2 - p3[1] * l12_2) / k;
    }
    s += `C${c1x.toFixed(1)},${clampY(c1y).toFixed(1)} ${c2x.toFixed(1)},${clampY(c2y).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return s;
}

/* -------------------------------- Agrégation -------------------------------- */

export type Bucket = "day" | "week" | "month";

function bucketStart(d: Date, by: Bucket): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  if (by === "week") x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); // lundi
  if (by === "month") x.setDate(1);
  return x;
}
function nextBucket(d: Date, by: Bucket): Date {
  const x = new Date(d);
  if (by === "day") x.setDate(x.getDate() + 1);
  else if (by === "week") x.setDate(x.getDate() + 7);
  else x.setMonth(x.getMonth() + 1);
  return x;
}

/**
 * Transforme une liste brute (paiements, appels, inscriptions…) en séries par jour,
 * semaine ou mois, prêtes pour TrendChart / ColumnChart.
 *
 * const { categories, series } = aggregate(paiements, {
 *   date: (p) => p.payeLe, value: (p) => p.montant, by: "week",
 *   groupBy: (p) => p.mode, groups: [{ key: "mpesa", label: "M-Pesa" }, …],
 * });
 * <ColumnChart categories={categories} series={series} mode="stacked" />
 */
export function aggregate<T>(
  rows: T[],
  opts: {
    date: (row: T) => Date | string | number;
    /** Valeur à additionner (par défaut 1 : on compte les lignes) */
    value?: (row: T) => number;
    by: Bucket;
    /** "sum" (par défaut), "count" ou "avg" */
    op?: "sum" | "count" | "avg";
    /** Une série par groupe (mode de paiement, classe…) */
    groupBy?: (row: T) => string;
    /** Ordre et libellés des groupes (fixe aussi les couleurs) */
    groups?: Array<{ key: string; label: string; color?: string }>;
    /** Libellé de la série unique (sans groupBy) */
    label?: string;
    from?: Date;
    to?: Date;
    /** Valeur des périodes sans données : 0 (par défaut) ou null (trou dans la courbe) */
    empty?: 0 | null;
  },
): { categories: Date[]; series: ChartSeries[] } {
  const op = opts.op ?? "sum";
  const dates = rows.map((r) => new Date(opts.date(r)));
  const valid = dates.filter((d) => !Number.isNaN(d.getTime()));
  if (!valid.length && !(opts.from && opts.to)) return { categories: [], series: [] };
  const min = opts.from ?? new Date(Math.min(...valid.map((d) => d.getTime())));
  const max = opts.to ?? new Date(Math.max(...valid.map((d) => d.getTime())));

  const keys: Date[] = [];
  for (let b = bucketStart(min, opts.by); b <= max; b = nextBucket(b, opts.by)) keys.push(b);
  const index = new Map(keys.map((k, i) => [k.getTime(), i]));

  const groupList = opts.groupBy
    ? opts.groups ?? [...new Set(rows.map(opts.groupBy))].map((g) => ({ key: g, label: g }))
    : [{ key: "total", label: opts.label ?? "Total" }];
  const sums = groupList.map(() => new Array(keys.length).fill(0));
  const counts = groupList.map(() => new Array(keys.length).fill(0));
  const gIndex = new Map(groupList.map((g, i) => [g.key, i]));

  rows.forEach((r, n) => {
    const d = dates[n];
    if (Number.isNaN(d.getTime()) || d < min || d > max) return;
    const k = index.get(bucketStart(d, opts.by).getTime());
    const g = opts.groupBy ? gIndex.get(opts.groupBy(r)) : 0;
    if (k === undefined || g === undefined) return;
    sums[g][k] += op === "count" ? 1 : (opts.value?.(r) ?? 1);
    counts[g][k] += 1;
  });

  const empty = opts.empty === undefined ? 0 : opts.empty;
  return {
    categories: keys,
    series: groupList.map((g, gi) => ({
      key: g.key,
      label: g.label,
      color: (g as { color?: string }).color,
      values: sums[gi].map((s, k) => (counts[gi][k] ? (op === "avg" ? s / counts[gi][k] : s) : empty)),
    })),
  };
}
