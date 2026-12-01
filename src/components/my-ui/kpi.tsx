import { Trend } from "./badge";
import { Icon, type IconName } from "./icon";
import { cn } from "./lib/utils";
import { Sparkline } from "./sparkline";

/** A · Petit KPI : libellé, chiffre, évolution. */
export function StatTile({
  label,
  value,
  delta,
  tone = "ok",
  className,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  /** « ↑ 2,6 % depuis octobre » */
  delta?: React.ReactNode;
  tone?: "ok" | "warn" | "bad";
  className?: string;
}) {
  const t = { ok: "bg-ok-bg text-ok-ink", warn: "bg-warn-bg text-warn-ink", bad: "bg-bad-bg text-bad-ink" }[tone];
  return (
    <div className={cn("flex flex-col gap-1.5 rounded-[10px] border border-line bg-card p-3.5", className)}>
      <span className="text-[13px] text-ink-2">{label}</span>
      <span className="text-2xl font-semibold leading-[30px] tabular-nums">{value}</span>
      {delta && <span className={cn("self-start rounded px-1.5 py-0.5 text-xs font-medium", t)}>{delta}</span>}
    </div>
  );
}

/** B · KPI avec courbe : la vague nerveuse à droite, à la hauteur du chiffre et de l'évolution. */
export function KpiCard({
  icon,
  label,
  value,
  unit,
  delta,
  direction,
  good,
  points,
  chartLabel,
  className,
}: {
  icon: IconName;
  label: string;
  value: React.ReactNode;
  unit?: string;
  /** « 3,5 % » */
  delta: React.ReactNode;
  direction: "up" | "down";
  /** Vert si c'est une bonne nouvelle (une baisse des retards est « good ») */
  good: boolean;
  points: number[];
  chartLabel?: string;
  className?: string;
}) {
  return (
    <article className={cn("flex min-w-0 flex-col gap-3 rounded-lg border border-line bg-card px-4 pb-3.5 pt-4", className)}>
      <div className="flex min-w-0 items-center gap-2 text-sm font-medium text-ink-2">
        <span className="inline-flex size-6 flex-none items-center justify-center rounded-sm bg-soft text-ink-2">
          <Icon name={icon} size={14} />
        </span>
        <span className="ui-trunc">{label}</span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="whitespace-nowrap text-xl font-semibold leading-[26px] tabular-nums">
            {value}
            {unit && <small className="ml-[5px] text-sm font-normal text-muted">{unit}</small>}
          </div>
          <div className={cn("mt-2.5 flex items-center gap-1.5 text-sm font-medium", good ? "text-ok" : "text-bad")}>
            <span className={cn("inline-flex size-6 items-center justify-center rounded-sm", good ? "bg-ok-bg" : "bg-bad-bg")}>
              <Icon name={direction === "up" ? "arrow-up" : "arrow-down"} size={14} strokeWidth={2.2} />
            </span>
            {delta}
          </div>
        </div>
        <Sparkline points={points} tone={good ? "good" : "bad"} label={chartLabel} />
      </div>
    </article>
  );
}

export interface DuoMetric {
  label: React.ReactNode;
  value: React.ReactNode;
  trend?: { direction: "up" | "down"; good: boolean; text: React.ReactNode };
  sub?: React.ReactNode;
}

/** C · Carte double avec pied. */
export function DuoCard({
  title,
  info,
  metrics,
  footer,
  className,
}: {
  title: React.ReactNode;
  /** Texte de l'info-bulle (i) à côté du titre */
  info?: string;
  metrics: [DuoMetric, DuoMetric];
  footer?: Array<{ label: React.ReactNode; value: React.ReactNode }>;
  className?: string;
}) {
  return (
    <article className={cn("overflow-hidden rounded-lg border border-line bg-card", className)}>
      <div className="flex flex-col gap-3.5 p-[18px]">
        <span className="flex items-center gap-1.5 text-[15px] font-semibold">
          {title}
          {info && <InfoTip text={info} label={`À propos : ${typeof title === "string" ? title : ""}`} />}
        </span>
        <div className="grid grid-cols-2 gap-4">
          {metrics.map((m, i) => (
            <div key={i} className="flex min-w-0 flex-col gap-1">
              <span className="text-[13px] text-ink-2">{m.label}</span>
              <span className="flex flex-wrap items-center gap-2">
                <b className="text-[28px] font-medium leading-[34px] tabular-nums max-sm:text-2xl">{m.value}</b>
                {m.trend && (
                  <Trend direction={m.trend.direction} good={m.trend.good}>
                    {m.trend.text}
                  </Trend>
                )}
              </span>
              {m.sub && <span className="text-[13px] text-muted">{m.sub}</span>}
            </div>
          ))}
        </div>
      </div>
      {footer && (
        <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-line bg-soft px-[18px] py-2.5 text-[13px] text-muted">
          {footer.map((f, i) => (
            <span key={i}>
              {f.label} : <b className="font-semibold text-ink">{f.value}</b>
            </span>
          ))}
        </div>
      )}
    </article>
  );
}

/** Petit (i) qui affiche une explication au survol ou au clavier. */
export function InfoTip({ text, label }: { text: string; label?: string }) {
  return (
    <button
      type="button"
      aria-label={label || text}
      data-tip={text}
      className="inline-flex cursor-help rounded-full border-0 bg-transparent p-0.5 text-muted hover:text-ink"
    >
      <Icon name="info" />
    </button>
  );
}
