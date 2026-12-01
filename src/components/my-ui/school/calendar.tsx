"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { IconButton, Segmented } from "../button";
import { Icon } from "../icon";
import { cn } from "../lib/utils";

/*
  Calendrier du mois + agenda (liste des événements à venir).
  Les événements viennent de vos données :
    { id, title, start: "2026-11-14T09:00", end?, allDay?, category: "reunion", location? }
  Un événement sur plusieurs jours s'affiche sur chacun de ses jours.
  Sur une zone étroite (< 576 px), les jours ne montrent que des points
  et la liste du jour choisi s'affiche dessous.
*/

export interface CalendarEvent {
  id: string;
  title: string;
  start: Date | string;
  end?: Date | string;
  allDay?: boolean;
  /** Clé de `categories` */
  category?: string;
  location?: string;
}
export interface CalendarCategory {
  label: string;
  /** Couleur CSS : "var(--series-1)", "var(--ok)"… */
  color: string;
}

const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const sameDay = (a: Date, b: Date) => dayKey(a) === dayKey(b);
const toD = (v: Date | string) => (v instanceof Date ? v : new Date(v));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** « 09:00 – 11:30 », « Toute la journée » */
export function eventTime(e: CalendarEvent) {
  if (e.allDay) return "Toute la journée";
  const f = (d: Date) => d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const s = toD(e.start);
  return e.end ? `${f(s)} – ${f(toD(e.end))}` : f(s);
}

/** Événements d'un jour (y compris ceux qui s'étendent sur plusieurs jours), triés. */
export function eventsOn(events: CalendarEvent[], day: Date) {
  const d0 = startOfDay(day).getTime();
  return events
    .filter((e) => {
      const s = startOfDay(toD(e.start)).getTime();
      const en = startOfDay(toD(e.end ?? e.start)).getTime();
      return s <= d0 && d0 <= en;
    })
    .sort((a, b) => Number(!a.allDay) - Number(!b.allDay) || toD(a.start).getTime() - toD(b.start).getTime());
}

/** Les 5 ou 6 semaines affichées pour un mois (lundi → dimanche). */
export function monthGrid(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = addDays(first, -((first.getDay() + 6) % 7));
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const weeks = Math.ceil(((first.getDay() + 6) % 7 + last.getDate()) / 7);
  return Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i));
}

function useToday(today?: Date) {
  const [t, setT] = useState<Date | null>(today ?? null);
  useEffect(() => {
    if (!today) setT(new Date());
  }, [today]);
  return t;
}

function chipStyle(color: string): React.CSSProperties {
  return { background: `color-mix(in srgb, ${color} 14%, var(--card))`, boxShadow: `inset 3px 0 0 ${color}` };
}

export function MonthCalendar({
  month: controlledMonth,
  defaultMonth,
  onMonthChange,
  events,
  categories = {},
  selected: controlledSel,
  onSelectDay,
  onSelectEvent,
  maxPerDay = 3,
  today: todayProp,
  views = true,
  actions,
  className,
}: {
  month?: Date;
  defaultMonth?: Date;
  onMonthChange?: (m: Date) => void;
  events: CalendarEvent[];
  categories?: Record<string, CalendarCategory>;
  selected?: Date | null;
  onSelectDay?: (d: Date) => void;
  onSelectEvent?: (e: CalendarEvent) => void;
  /** Événements visibles par case avant « +2 autres » */
  maxPerDay?: number;
  /** Date du jour (sinon celle du navigateur) */
  today?: Date;
  /** Bascule Mois / Liste */
  views?: boolean;
  /** Boutons en haut à droite (Ajouter…) */
  actions?: React.ReactNode;
  className?: string;
}) {
  const today = useToday(todayProp);
  const [innerMonth, setInnerMonth] = useState(() => defaultMonth ?? todayProp ?? new Date(2026, 0, 1));
  const month = controlledMonth ?? innerMonth;
  const [innerSel, setInnerSel] = useState<Date | null>(null);
  const selected = controlledSel !== undefined ? controlledSel : innerSel;
  const [view, setView] = useState<"month" | "list">("month");
  const [focusDay, setFocusDay] = useState<Date | null>(null);
  const grid = useRef<HTMLDivElement>(null);

  // Mois du jour une fois la date connue (si non piloté)
  useEffect(() => {
    if (!controlledMonth && !defaultMonth && !todayProp && today) setInnerMonth(new Date(today.getFullYear(), today.getMonth(), 1));
  }, [today, controlledMonth, defaultMonth, todayProp]);

  const setMonth = (m: Date) => {
    const n = new Date(m.getFullYear(), m.getMonth(), 1);
    setInnerMonth(n);
    onMonthChange?.(n);
  };
  const select = (d: Date) => {
    setInnerSel(d);
    onSelectDay?.(d);
  };

  const days = useMemo(() => monthGrid(month), [month]);
  const byDay = useMemo(() => {
    const m = new Map<string, CalendarEvent[]>();
    for (const d of days) m.set(dayKey(d), eventsOn(events, d));
    return m;
  }, [days, events]);

  // Case qui reçoit le focus clavier : jour choisi, sinon aujourd'hui, sinon le 1er
  const tabDay =
    focusDay && focusDay.getMonth() === month.getMonth()
      ? focusDay
      : selected && selected.getMonth() === month.getMonth()
        ? selected
        : today && today.getMonth() === month.getMonth() && today.getFullYear() === month.getFullYear()
          ? today
          : new Date(month.getFullYear(), month.getMonth(), 1);

  const moveFocus = (d: Date) => {
    if (d.getMonth() !== month.getMonth()) setMonth(d);
    setFocusDay(d);
    requestAnimationFrame(() => grid.current?.querySelector<HTMLElement>(`[data-day="${dayKey(d)}"]`)?.focus());
  };
  const onKey = (e: React.KeyboardEvent, d: Date) => {
    const map: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (map[e.key] !== undefined) {
      e.preventDefault();
      moveFocus(addDays(d, map[e.key]));
    } else if (e.key === "PageUp" || e.key === "PageDown") {
      e.preventDefault();
      moveFocus(new Date(d.getFullYear(), d.getMonth() + (e.key === "PageUp" ? -1 : 1), Math.min(d.getDate(), 28)));
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      moveFocus(addDays(d, e.key === "Home" ? -((d.getDay() + 6) % 7) : 6 - ((d.getDay() + 6) % 7)));
    }
  };

  const title = cap(month.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }));
  const monthEvents = useMemo(() => {
    const a = new Date(month.getFullYear(), month.getMonth(), 1);
    const b = new Date(month.getFullYear(), month.getMonth() + 1, 0);
    return { from: a, days: b.getDate() };
  }, [month]);
  const selEvents = selected ? eventsOn(events, selected) : [];
  const usedCats = Object.entries(categories).filter(([k]) => events.some((e) => e.category === k));

  return (
    <div className={cn("@container flex min-w-0 flex-col gap-3", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <h3 aria-live="polite" className="mr-auto text-base font-semibold">
          {title}
        </h3>
        {views && (
          <Segmented
            label="Affichage"
            value={view}
            onChange={setView}
            items={[
              { value: "month", label: "Mois" },
              { value: "list", label: "Liste" },
            ]}
          />
        )}
        <div className="flex items-center gap-1">
          <IconButton icon="left" label="Mois précédent" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} />
          <button
            type="button"
            onClick={() => today && (setMonth(today), select(today))}
            className="h-8 cursor-pointer rounded-md border border-line-strong bg-card px-3 text-[13px] font-medium text-ink-2 hover:bg-head"
          >
            Aujourd'hui
          </button>
          <IconButton icon="right" label="Mois suivant" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} />
        </div>
        {actions}
      </div>

      {view === "list" ? (
        <Agenda events={events} categories={categories} from={monthEvents.from} days={monthEvents.days} today={today ?? undefined} onSelectEvent={onSelectEvent} emptyText="Aucun événement ce mois-ci." />
      ) : (
        <>
          <div ref={grid} role="grid" aria-label={title} className="overflow-hidden rounded-lg border border-line">
            <div role="row" className="grid grid-cols-7 border-b border-line bg-head">
              {WEEKDAYS.map((w, i) => (
                <div key={w} role="columnheader" className={cn("px-2 py-2 text-xs font-semibold text-muted @max-xl:text-center", i > 4 && "text-faint")}>
                  {w}
                </div>
              ))}
            </div>
            {Array.from({ length: days.length / 7 }, (_, r) => (
              <div role="row" key={r} className="grid grid-cols-7 border-b border-line-soft last:border-b-0">
                {days.slice(r * 7, r * 7 + 7).map((d, c) => {
                  const list = byDay.get(dayKey(d)) ?? [];
                  const out = d.getMonth() !== month.getMonth();
                  const isToday = today && sameDay(d, today);
                  const isSel = selected && sameDay(d, selected);
                  const label = `${cap(d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }))}${list.length ? `, ${list.length} événement${list.length > 1 ? "s" : ""}` : ""}`;
                  return (
                    <div
                      key={c}
                      role="gridcell"
                      aria-selected={!!isSel}
                      className={cn(
                        "relative flex min-h-[104px] min-w-0 flex-col gap-1 border-r border-line-soft p-1.5 last:border-r-0 @max-xl:min-h-[52px] @max-xl:items-center @max-xl:p-1",
                        out && "bg-head/60",
                        c > 4 && !out && "bg-head/30",
                        isSel && "bg-accent-50",
                      )}
                    >
                      <button
                        type="button"
                        data-day={dayKey(d)}
                        tabIndex={sameDay(d, tabDay) ? 0 : -1}
                        aria-label={label}
                        aria-current={isToday ? "date" : undefined}
                        onClick={() => select(d)}
                        onKeyDown={(e) => onKey(e, d)}
                        className="absolute inset-0 z-0 cursor-pointer border-0 bg-transparent outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--accent)]"
                      />
                      <span
                        aria-hidden="true"
                        className={cn(
                          "pointer-events-none relative z-[1] inline-flex size-6 items-center justify-center self-start rounded-full text-xs font-semibold tabular-nums @max-xl:self-center",
                          out ? "text-faint" : "text-ink-2",
                          isToday && "bg-accent text-on-accent",
                          isSel && !isToday && "shadow-[inset_0_0_0_1.5px_var(--accent)] text-accent-700",
                        )}
                      >
                        {d.getDate()}
                      </span>
                      {/* Large : pastilles d'événements */}
                      <div className="relative z-[1] flex min-w-0 flex-col gap-0.5 @max-xl:hidden">
                        {list.slice(0, maxPerDay).map((e) => {
                          const cat = e.category ? categories[e.category] : undefined;
                          return (
                            <button
                              key={e.id}
                              type="button"
                              tabIndex={-1}
                              data-tip={`${e.title} · ${eventTime(e)}${e.location ? ` · ${e.location}` : ""}`}
                              onClick={() => onSelectEvent?.(e)}
                              className={cn("flex min-w-0 cursor-pointer items-center gap-1 rounded-[4px] border-0 py-0.5 pl-2 pr-1 text-left text-[11.5px] leading-4 text-ink", out && "opacity-60")}
                              style={chipStyle(cat?.color ?? "var(--faint)")}
                            >
                              {!e.allDay && sameDay(toD(e.start), d) && <span className="flex-none tabular-nums text-muted">{eventTime(e).slice(0, 5)}</span>}
                              <span className="ui-trunc font-medium">{e.title}</span>
                            </button>
                          );
                        })}
                        {list.length > maxPerDay && (
                          <button type="button" tabIndex={-1} onClick={() => select(d)} className="cursor-pointer self-start border-0 bg-transparent px-1 text-[11.5px] font-semibold text-muted hover:text-ink">
                            +{list.length - maxPerDay} autre{list.length - maxPerDay > 1 ? "s" : ""}
                          </button>
                        )}
                      </div>
                      {/* Étroit : points de couleur */}
                      {list.length > 0 && (
                        <span aria-hidden="true" className="pointer-events-none relative z-[1] hidden gap-0.5 @max-xl:flex">
                          {list.slice(0, 3).map((e) => (
                            <i key={e.id} className="size-1.5 rounded-full" style={{ background: (e.category && categories[e.category]?.color) || "var(--faint)" }} />
                          ))}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          {usedCats.length > 1 && (
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
              {usedCats.map(([k, c]) => (
                <span key={k} className="inline-flex items-center gap-1.5">
                  <i className="size-2.5 rounded-[3px]" style={{ background: c.color }} />
                  {c.label}
                </span>
              ))}
            </div>
          )}
          {selected && (
            <div className="flex flex-col gap-2 rounded-lg border border-line p-3" aria-live="polite">
              <b className="text-[13px] font-semibold">{cap(selected.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }))}</b>
              {selEvents.length ? (
                <EventRows events={selEvents} categories={categories} onSelectEvent={onSelectEvent} />
              ) : (
                <span className="text-[13px] text-muted">Rien de prévu ce jour-là.</span>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function EventRows({ events, categories, onSelectEvent }: { events: CalendarEvent[]; categories: Record<string, CalendarCategory>; onSelectEvent?: (e: CalendarEvent) => void }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
      {events.map((e) => {
        const cat = e.category ? categories[e.category] : undefined;
        const Row = onSelectEvent ? "button" : "div";
        return (
          <li key={e.id}>
            <Row
              {...(onSelectEvent ? { type: "button" as const, onClick: () => onSelectEvent(e) } : {})}
              className={cn("flex w-full min-w-0 items-start gap-3 rounded-md border-0 bg-transparent p-2 text-left text-ink", onSelectEvent && "cursor-pointer hover:bg-head")}
            >
              <i className="mt-1 h-8 w-1 flex-none rounded-full" style={{ background: cat?.color ?? "var(--faint)" }} />
              <span className="min-w-0 flex-1">
                <b className="ui-trunc text-sm font-semibold">{e.title}</b>
                <small className="ui-trunc text-xs text-muted">
                  {eventTime(e)}
                  {e.location && ` · ${e.location}`}
                  {cat && ` · ${cat.label}`}
                </small>
              </span>
            </Row>
          </li>
        );
      })}
    </ul>
  );
}

/** Liste des événements groupés par jour (agenda). */
export function Agenda({
  events,
  categories = {},
  from,
  days = 30,
  today: todayProp,
  onSelectEvent,
  emptyText = "Aucun événement à venir.",
  className,
}: {
  events: CalendarEvent[];
  categories?: Record<string, CalendarCategory>;
  /** Premier jour (par défaut : aujourd'hui) */
  from?: Date;
  /** Nombre de jours couverts */
  days?: number;
  today?: Date;
  onSelectEvent?: (e: CalendarEvent) => void;
  emptyText?: string;
  className?: string;
}) {
  const today = useToday(todayProp);
  const start = from ?? today;
  if (!start) return null;
  const groups = Array.from({ length: days }, (_, i) => addDays(startOfDay(start), i))
    .map((d) => ({ d, list: eventsOn(events, d) }))
    .filter((g) => g.list.length);
  if (!groups.length)
    return (
      <div className={cn("flex items-center gap-2 rounded-lg border border-dashed border-line-strong p-6 text-[13px] text-muted", className)}>
        <Icon name="calendar" /> {emptyText}
      </div>
    );
  return (
    <ol className={cn("m-0 flex list-none flex-col p-0", className)}>
      {groups.map(({ d, list }) => {
        const isToday = today && sameDay(d, today);
        return (
          <li key={dayKey(d)} className="grid grid-cols-[56px_minmax(0,1fr)] gap-3 border-b border-line-soft py-2.5 last:border-b-0">
            <div className="flex flex-col items-center pt-1.5 text-center">
              <span className={cn("text-[11px] font-semibold uppercase", isToday ? "text-accent-700" : "text-muted")}>{d.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "")}</span>
              <span className={cn("mt-0.5 inline-flex size-8 items-center justify-center rounded-full text-base font-semibold tabular-nums", isToday ? "bg-accent text-on-accent" : "text-ink")}>{d.getDate()}</span>
            </div>
            <EventRows events={list} categories={categories} onSelectEvent={onSelectEvent} />
          </li>
        );
      })}
    </ol>
  );
}
