"use client";

import { Fragment } from "react";
import { cn } from "./lib/utils";
import { formatNumber } from "./chart-data";

/*
  Petites figures de données, toutes alimentées par de vraies valeurs :
  - PartsBarList : une barre fine par ligne, découpée en parts (présents / retards / absents par classe)
  - StatusStrip  : une case par jour (assiduité d'un élève sur 30 jours)
  - SparkBars    : mini-colonnes pour une carte de chiffre
  - ScoreMeter   : jauge en segments pour une note (12 / 20)
  Chaque valeur est lisible au survol, au clavier et par les lecteurs d'écran.
*/

/* --------------------------------- PartsBarList --------------------------------- */

export interface PartDef {
  key: string;
  label: string;
  /** Couleur CSS : "var(--ok)", "var(--series-2)"… */
  color: string;
}
export interface PartsRow {
  id?: string;
  label: React.ReactNode;
  /** Nom en texte pour l'accessibilité si `label` n'est pas du texte */
  name?: string;
  /** Une valeur par part, dans l'ordre de `parts` */
  values: number[];
  /** Colonne de détail (titulaire, heure…) */
  meta?: React.ReactNode;
  /** À droite (pastille de statut…) */
  aside?: React.ReactNode;
}

/** Liste de barres fines découpées en parts (un tout par ligne). Légende unique en bas. */
export function PartsBarList({
  parts,
  rows,
  format = formatNumber,
  emptyRowLabel = "Pas encore de données",
  onSelect,
  className,
}: {
  parts: PartDef[];
  rows: PartsRow[];
  format?: (v: number) => string;
  /** Texte d'une ligne dont le total vaut 0 */
  emptyRowLabel?: string;
  onSelect?: (row: PartsRow) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col", className)}>
      <ul className="m-0 list-none p-0">
        {rows.map((r, ri) => {
          const total = r.values.reduce((a, b) => a + Math.max(0, b), 0);
          const name = r.name ?? (typeof r.label === "string" ? r.label : `Ligne ${ri + 1}`);
          const summary = total
            ? `${name} : ${parts.map((p, i) => `${p.label} ${format(r.values[i] ?? 0)} (${Math.round(((r.values[i] ?? 0) / total) * 100)} %)`).join(", ")}`
            : `${name} : ${emptyRowLabel}`;
          const Row = onSelect ? "button" : "div";
          return (
            <li key={r.id ?? ri} className="border-b border-line-soft last:border-b-0">
              <Row
                {...(onSelect ? { type: "button" as const, onClick: () => onSelect(r) } : {})}
                aria-label={summary}
                className={cn(
                  "grid w-full grid-cols-[minmax(80px,120px)_minmax(100px,1fr)_minmax(0,130px)_auto] items-center gap-x-4 gap-y-1.5 border-0 bg-transparent px-1 py-2.5 text-left text-ink",
                  "max-sm:grid-cols-[minmax(0,1fr)_auto]",
                  onSelect && "cursor-pointer rounded-md outline-none hover:bg-head focus-visible:shadow-[0_0_0_2px_var(--accent)]",
                )}
              >
                <span className="ui-trunc text-sm font-semibold max-sm:col-start-1 max-sm:row-start-1">{r.label}</span>
                <span aria-hidden="true" className="flex h-2 min-w-0 gap-0.5 overflow-hidden rounded-full bg-line-soft max-sm:col-span-2 max-sm:row-start-2">
                  {total > 0 &&
                    parts.map((p, i) => {
                      const v = Math.max(0, r.values[i] ?? 0);
                      if (!v) return null;
                      return (
                        <i
                          key={p.key}
                          data-tip={`${p.label} : ${format(v)} (${Math.round((v / total) * 100)} %)`}
                          className="h-full first:rounded-l-full last:rounded-r-full"
                          style={{ flex: `${v} 0 0`, background: p.color }}
                        />
                      );
                    })}
                </span>
                <span className="ui-trunc text-[13px] text-muted max-sm:col-span-2 max-sm:row-start-3 max-sm:text-xs">{r.meta ?? (total ? "" : emptyRowLabel)}</span>
                <span className="justify-self-end max-sm:col-start-2 max-sm:row-start-1">{r.aside}</span>
              </Row>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap gap-x-4 gap-y-1 pt-3 text-xs text-ink-2">
        {parts.map((p) => (
          <span key={p.key} className="inline-flex items-center gap-1.5">
            <i className="size-2.5 rounded-[3px]" style={{ background: p.color }} />
            {p.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------- StatusStrip ---------------------------------- */

export interface StatusDef {
  label: string;
  color: string;
}

/** Une case par jour (ou par séance) : assiduité, devoirs rendus… */
export function StatusStrip({
  items,
  statuses,
  height = 26,
  showCounts = true,
  label = "Suivi jour par jour",
  className,
}: {
  items: Array<{ label: string; status: string }>;
  statuses: Record<string, StatusDef>;
  height?: number;
  showCounts?: boolean;
  label?: string;
  className?: string;
}) {
  const counts = Object.keys(statuses).map((k) => ({ k, n: items.filter((i) => i.status === k).length }));
  const summary = `${label} : ${counts.map(({ k, n }) => `${statuses[k].label} ${n}`).join(", ")}, sur ${items.length}.`;
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <div role="img" aria-label={summary} className="flex gap-[3px]" style={{ height }}>
        {items.map((it, i) => {
          const st = statuses[it.status];
          return (
            <i
              key={i}
              data-tip={`${it.label} : ${st?.label ?? it.status}`}
              className="min-w-[3px] flex-1 rounded-[3px] transition-transform hover:scale-y-110"
              style={{ background: st?.color ?? "var(--line)" }}
            />
          );
        })}
      </div>
      {showCounts && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
          {counts.map(({ k, n }) => (
            <span key={k} className="inline-flex items-center gap-1.5">
              <i className="size-2.5 rounded-[3px]" style={{ background: statuses[k].color }} />
              {statuses[k].label} <b className="font-semibold tabular-nums text-ink">{n}</b>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/* ----------------------------------- SparkBars ----------------------------------- */

/** Mini-colonnes pour une carte de chiffre. La dernière (ou `highlight`) est mise en avant. */
export function SparkBars({
  values,
  labels,
  highlight,
  format = formatNumber,
  height = 44,
  className,
  label,
}: {
  values: Array<number | null>;
  labels?: string[];
  highlight?: number;
  format?: (v: number) => string;
  height?: number;
  className?: string;
  /** Phrase pour les lecteurs d'écran */
  label?: string;
}) {
  const max = Math.max(1, ...values.map((v) => v ?? 0));
  const hi = highlight ?? values.length - 1;
  return (
    <div role="img" aria-label={label} className={cn("flex items-end gap-[3px]", className)} style={{ height }}>
      {values.map((v, i) => (
        <i
          key={i}
          data-tip={labels ? `${labels[i]} : ${v === null ? "—" : format(v)}` : undefined}
          className="min-w-[4px] max-w-[14px] flex-1 rounded-t-[3px]"
          style={{ height: `${Math.max(4, ((v ?? 0) / max) * 100)}%`, background: v === null ? "var(--line-soft)" : i === hi ? "var(--accent)" : "var(--accent-200)" }}
        />
      ))}
    </div>
  );
}

/* ---------------------------------- ScoreMeter ---------------------------------- */

/** Jauge en segments pour une note : 12 / 20 → 2 segments sur 4 pleins. Sous la moitié : rouge. */
export function ScoreMeter({
  value,
  max = 20,
  segments = 4,
  lowBelow = 0.5,
  className,
}: {
  value: number;
  max?: number;
  segments?: number;
  /** Part en dessous de laquelle la jauge passe en rouge (0,5 = moitié des points) */
  lowBelow?: number;
  className?: string;
}) {
  const ratio = Math.max(0, Math.min(1, value / max));
  const filled = Math.round(ratio * segments);
  const color = ratio < lowBelow ? "var(--bad)" : "var(--accent)";
  return (
    <span role="img" aria-label={`${formatNumber(value)} sur ${max}`} className={cn("inline-flex h-4 gap-[2px]", className)}>
      {Array.from({ length: segments }, (_, i) => (
        <Fragment key={i}>
          <i className="w-[5px] rounded-[2px]" style={{ background: i < filled ? color : "var(--line)" }} />
        </Fragment>
      ))}
    </span>
  );
}
