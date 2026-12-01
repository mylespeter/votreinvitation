"use client";

import { useEffect, useState } from "react";
import { Badge, type Tone } from "../badge";
import { Button } from "../button";
import { Icon } from "../icon";
import { cn, money } from "../lib/utils";

/*
  Échéancier des frais et plan de paiement.
  - planInstallments() découpe un montant en tranches (dates + montants ronds,
    le reste sur la dernière) : à enregistrer côté serveur.
  - FeeSchedule affiche les tranches avec leur état (payée, en retard…),
    calculé à partir de `paid` et de la date du jour.
*/

export interface Installment {
  id?: string;
  label: string;
  due: Date | string;
  amount: number;
  /** Montant déjà payé sur cette tranche */
  paid?: number;
}

export type InstallmentStatus = "paid" | "partial" | "late" | "next" | "upcoming";

const toD = (v: Date | string) => (v instanceof Date ? v : new Date(v));
const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/**
 * Découpe `total` en `count` tranches.
 * planInstallments({ total: 450, count: 3, first: new Date(2026, 8, 15), every: "quarter" })
 */
export function planInstallments({
  total,
  count,
  first,
  every = "month",
  round = 5,
  labels,
}: {
  total: number;
  count: number;
  first: Date;
  /** Écart entre deux tranches */
  every?: "month" | "quarter" | { days: number } | { months: number };
  /** Arrondi des tranches (5 = multiples de 5 USD) ; le reste va sur la dernière */
  round?: number;
  /** Noms des tranches (sinon « Tranche 1 »…) */
  labels?: string[];
}): Installment[] {
  const n = Math.max(1, Math.floor(count));
  const base = Math.floor(total / n / round) * round || Math.floor((total / n) * 100) / 100;
  const out: Installment[] = [];
  for (let i = 0; i < n; i++) {
    const due = new Date(first);
    if (every === "month") due.setMonth(first.getMonth() + i);
    else if (every === "quarter") due.setMonth(first.getMonth() + i * 3);
    else if ("days" in every) due.setDate(first.getDate() + i * every.days);
    else due.setMonth(first.getMonth() + i * every.months);
    const amount = i === n - 1 ? Math.round((total - base * (n - 1)) * 100) / 100 : base;
    out.push({ id: `t${i + 1}`, label: labels?.[i] ?? (n === 1 ? "Paiement unique" : `Tranche ${i + 1}`), due, amount, paid: 0 });
  }
  return out;
}

/** État de chaque tranche à la date `today`. */
export function installmentStatuses(items: Installment[], today: Date): InstallmentStatus[] {
  let nextGiven = false;
  return items.map((it) => {
    const paid = it.paid ?? 0;
    if (paid >= it.amount - 0.005) return "paid";
    if (day(toD(it.due)) < day(today)) return "late";
    if (!nextGiven) {
      nextGiven = true;
      return paid > 0 ? "partial" : "next";
    }
    return paid > 0 ? "partial" : "upcoming";
  });
}

const STATUS: Record<InstallmentStatus, { label: string; tone: Tone; dot: string }> = {
  paid: { label: "Payée", tone: "ok", dot: "bg-ok" },
  partial: { label: "Partielle", tone: "warn", dot: "bg-warn" },
  late: { label: "En retard", tone: "bad", dot: "bg-bad" },
  next: { label: "Prochaine", tone: "info", dot: "bg-accent" },
  upcoming: { label: "À venir", tone: "neutral", dot: "bg-line-strong" },
};

const usd = (v: number) => `USD ${money(v)}`;

export function FeeSchedule({
  items,
  today: todayProp,
  title = "Échéancier",
  subtitle,
  format = usd,
  onPay,
  payLabel = "Payer",
  className,
}: {
  items: Installment[];
  /** Date du jour (sinon celle du navigateur) */
  today?: Date;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  format?: (v: number) => string;
  /** Bouton « Payer » sur les tranches dues */
  onPay?: (item: Installment, rest: number) => void;
  payLabel?: string;
  className?: string;
}) {
  const [today, setToday] = useState<Date | null>(todayProp ?? null);
  useEffect(() => {
    if (!todayProp) setToday(new Date());
    else setToday(todayProp);
  }, [todayProp]);

  const total = items.reduce((a, b) => a + b.amount, 0);
  const paid = items.reduce((a, b) => a + Math.min(b.amount, b.paid ?? 0), 0);
  const rest = Math.max(0, total - paid);
  const statuses = today ? installmentStatuses(items, today) : items.map(() => "upcoming" as InstallmentStatus);
  const late = items.reduce((a, it, i) => a + (statuses[i] === "late" ? it.amount - (it.paid ?? 0) : 0), 0);
  const nextIdx = statuses.findIndex((s) => s === "next" || s === "partial");
  const pct = total ? Math.round((paid / total) * 100) : 0;
  const fmtDate = (d: Date | string) => toD(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });

  return (
    <section className={cn("flex min-w-0 flex-col gap-4 rounded-lg border border-line bg-card p-4", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        </div>
        <div className="text-right">
          <b className="block text-lg font-semibold tabular-nums">{format(rest)}</b>
          <small className="text-xs text-muted">reste à payer sur {format(total)}</small>
        </div>
      </div>

      <div>
        <div role="img" aria-label={`${pct} % payé`} className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-line-soft">
          {paid > 0 && <i className="h-full rounded-l-full bg-ok" style={{ flex: `${paid} 0 0` }} />}
          {late > 0 && <i className="h-full bg-bad" style={{ flex: `${late} 0 0` }} />}
          {rest - late > 0 && <i className="h-full" style={{ flex: `${rest - late} 0 0` }} />}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
          <span className="inline-flex items-center gap-1.5">
            <i className="size-2.5 rounded-[3px] bg-ok" />
            Payé <b className="font-semibold tabular-nums text-ink">{format(paid)}</b>
          </span>
          {late > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <i className="size-2.5 rounded-[3px] bg-bad" />
              En retard <b className="font-semibold tabular-nums text-ink">{format(late)}</b>
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <i className="size-2.5 rounded-[3px] bg-line-soft shadow-[inset_0_0_0_1px_var(--line-strong)]" />À venir <b className="font-semibold tabular-nums text-ink">{format(Math.max(0, rest - late))}</b>
          </span>
        </div>
      </div>

      <ol className="m-0 flex list-none flex-col p-0">
        {items.map((it, i) => {
          const st = STATUS[statuses[i]];
          const left = Math.max(0, it.amount - (it.paid ?? 0));
          const due = statuses[i] !== "paid" && statuses[i] !== "upcoming";
          return (
            <li
              key={it.id ?? i}
              className={cn(
                "relative grid grid-cols-[20px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-3 pl-0.5",
                i < items.length - 1 && "border-b border-line-soft",
                i === nextIdx && "-mx-2 rounded-md border-b-0 bg-accent-50 px-2",
              )}
            >
              <span className="flex justify-center">
                {statuses[i] === "paid" ? (
                  <span className="inline-flex size-5 items-center justify-center rounded-full bg-ok text-white">
                    <Icon name="check" size={12} strokeWidth={2.8} />
                  </span>
                ) : (
                  <i className={cn("size-2.5 rounded-full", st.dot)} />
                )}
              </span>
              <div className="min-w-0">
                <b className="text-sm font-semibold">{it.label}</b>
                <small className={cn("block text-xs", statuses[i] === "late" ? "font-medium text-bad-ink" : "text-muted")}>
                  {statuses[i] === "late" ? "Échue le " : "Avant le "}
                  {fmtDate(it.due)}
                  {statuses[i] === "partial" && ` · ${format(it.paid ?? 0)} déjà payé`}
                </small>
              </div>
              <div className="flex items-center gap-3 justify-self-end max-sm:col-start-2 max-sm:row-start-2 max-sm:justify-self-start">
                <span className="text-right tabular-nums">
                  <b className={cn("block text-sm font-semibold", statuses[i] === "paid" && "text-muted line-through decoration-line-strong")}>{format(it.amount)}</b>
                </span>
                <Badge tone={st.tone} size="sm">
                  {st.label}
                </Badge>
              </div>
              {onPay && due && (
                <div className="col-start-2 max-sm:col-span-2 sm:col-start-3 sm:row-start-1 sm:hidden">
                  <Button size="sm" variant={statuses[i] === "late" ? "primary" : "secondary"} icon="cash" className="mt-1 w-full" onClick={() => onPay(it, left)}>
                    {payLabel} {format(left)}
                  </Button>
                </div>
              )}
              {onPay && due && (
                <div className="col-start-3 row-start-2 justify-self-end max-sm:hidden">
                  <Button size="sm" variant={statuses[i] === "late" ? "primary" : "secondary"} icon="cash" onClick={() => onPay(it, left)}>
                    {payLabel} {format(left)}
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
