"use client";

import { Avatar, Logo, type AvatarTone } from "../avatar";
import { Badge, type Tone } from "../badge";
import { Icon, type IconName } from "../icon";
import { KeyValue } from "../card";
import { cn, money } from "../lib/utils";

/* -------------------------------- Fiche élève -------------------------------- */

export function StudentCard({
  name,
  meta,
  tone = "green",
  online,
  badges,
  details,
  actions,
  className,
}: {
  name: string;
  /** « MAT-2026-0147 · 13 ans » */
  meta?: React.ReactNode;
  tone?: AvatarTone;
  online?: boolean;
  badges?: React.ReactNode;
  details: Array<{ k: React.ReactNode; v: React.ReactNode }>;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <article className={cn("flex min-w-0 flex-col gap-3 rounded-lg border border-line bg-card p-4", className)}>
      <div className="flex min-w-0 items-center gap-3.5">
        <Avatar name={name} tone={tone} size="xl" online={online} />
        <div className="min-w-0">
          <b className="ui-trunc text-base font-semibold">{name}</b>
          {meta && <small className="text-xs text-muted">{meta}</small>}
          {badges && <div className="mt-1.5 flex flex-wrap gap-1.5">{badges}</div>}
        </div>
      </div>
      <KeyValue items={details} />
      {actions && <div className="flex flex-wrap gap-2 [&>*]:flex-[1_1_auto]">{actions}</div>}
    </article>
  );
}

/* ----------------------------------- Reçu ----------------------------------- */

export function Receipt({
  school,
  place,
  logo = "É",
  number,
  date,
  student,
  lines,
  currency = "USD",
  paid = true,
  method,
  actions,
  className,
}: {
  school: string;
  place?: string;
  logo?: string;
  number: string;
  date: string;
  student: React.ReactNode;
  lines: Array<{ label: string; amount: number }>;
  currency?: string;
  paid?: boolean;
  /** « M-Pesa · réf. MP261105.0912.K4821 » */
  method?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  const total = lines.reduce((s, l) => s + l.amount, 0);
  const small = "block text-[11px] font-semibold uppercase tracking-[.04em] text-muted";
  return (
    <article className={cn("flex min-w-0 flex-col gap-3 rounded-lg border border-line bg-card p-4", className)}>
      <div className="flex items-center gap-2.5 border-b-[1.5px] border-dashed border-line-strong pb-3">
        <Logo>{logo}</Logo>
        <div>
          <b className="block text-sm font-semibold">{school}</b>
          {place && <small className="text-xs text-muted">{place}</small>}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <small className={small}>Reçu</small>
          <b className="text-sm font-semibold">{number}</b>
        </div>
        <div>
          <small className={small}>Date</small>
          <b className="text-sm font-semibold">{date}</b>
        </div>
      </div>
      <div className="text-sm">
        <small className={small}>Élève</small>
        {student}
      </div>
      <ul className="m-0 list-none p-0 text-[13px]">
        {lines.map((l) => (
          <li key={l.label} className="flex justify-between gap-3 border-b border-line-soft py-1.5">
            <span>{l.label}</span>
            <b className="tabular-nums">{money(l.amount)}</b>
          </li>
        ))}
      </ul>
      <div className="flex items-baseline justify-between text-sm font-semibold">
        <span>Total payé</span>
        <b className="text-xl tabular-nums">
          {currency} {money(total)}
        </b>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t-[1.5px] border-dashed border-line-strong pt-3 text-xs text-muted">
        <Badge tone={paid ? "ok" : "warn"} dot>
          {paid ? "Payé" : "En attente"}
        </Badge>
        {method}
      </div>
      {actions && <div className="flex flex-wrap gap-2 [&>*]:flex-[1_1_auto]">{actions}</div>}
    </article>
  );
}

/* -------------------------------- Chronologie -------------------------------- */

export type TimelineTone = "ok" | "warn" | "info" | "accent" | "neutral";
const tlTone: Record<TimelineTone, string> = {
  ok: "bg-ok-bg text-ok-ink",
  warn: "bg-warn-bg text-warn-ink",
  info: "bg-info-bg text-info",
  accent: "bg-accent-100 text-accent-700",
  neutral: "bg-soft text-ink-2",
};

export function Timeline({
  items,
  className,
}: {
  items: Array<{ icon: IconName; tone?: TimelineTone; title: React.ReactNode; sub?: React.ReactNode; time: string; datetime?: string }>;
  className?: string;
}) {
  return (
    <ol className={cn("m-0 list-none p-0", className)}>
      {items.map((it, i) => (
        <li
          key={i}
          className="relative grid grid-cols-[32px_minmax(0,1fr)_auto] gap-2.5 pb-4 last:pb-0 [&:not(:last-child)]:before:absolute [&:not(:last-child)]:before:bottom-0.5 [&:not(:last-child)]:before:left-[15px] [&:not(:last-child)]:before:top-[34px] [&:not(:last-child)]:before:w-0.5 [&:not(:last-child)]:before:rounded-[2px] [&:not(:last-child)]:before:bg-line [&:not(:last-child)]:before:content-['']"
        >
          <span className={cn("inline-flex size-8 items-center justify-center rounded-full", tlTone[it.tone ?? "neutral"])}>
            <Icon name={it.icon} size={15} />
          </span>
          <div className="min-w-0">
            <b className="block text-sm font-medium">{it.title}</b>
            {it.sub && <span className="text-xs text-muted">{it.sub}</span>}
          </div>
          <time dateTime={it.datetime} className="whitespace-nowrap pt-0.5 text-xs text-muted">
            {it.time}
          </time>
        </li>
      ))}
    </ol>
  );
}

/* ----------------------------- Événements à venir ---------------------------- */

export function EventList({
  items,
  className,
}: {
  items: Array<{ month: string; day: number | string; title: string; sub?: string; tag?: { tone: Tone; label: string } }>;
  className?: string;
}) {
  return (
    <ul className={cn("m-0 list-none p-0", className)}>
      {items.map((e, i) => (
        <li key={i} className="flex min-w-0 items-center gap-3 border-t border-line-soft py-2.5 first:border-t-0 first:pt-0">
          <span className="flex h-[50px] w-[46px] flex-none flex-col items-center justify-center rounded-[10px] border border-line bg-card">
            <small className="text-[10px] font-bold tracking-[.04em] text-bad-ink">{e.month}</small>
            <b className="text-lg font-semibold leading-5">{e.day}</b>
          </span>
          <div className="min-w-0 flex-1">
            <b className="ui-trunc text-sm font-medium">{e.title}</b>
            {e.sub && <span className="text-xs text-muted">{e.sub}</span>}
          </div>
          {e.tag && (
            <Badge tone={e.tag.tone} className="max-sm:hidden">
              {e.tag.label}
            </Badge>
          )}
        </li>
      ))}
    </ul>
  );
}

/* Le tableau par étapes (Kanban) est dans kanban.tsx (glisser-déposer). */
