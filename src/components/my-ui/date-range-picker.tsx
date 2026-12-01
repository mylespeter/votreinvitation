"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button, IconButton } from "./button";
import { useField } from "./field";
import { Icon } from "./icon";
import { useTooltip } from "./tooltip";
import { popupClass, useAnchoredPopup } from "./lib/popup";
import { cn, safeId } from "./lib/utils";

/*
  Sélection d'une période : premier clic = début, deuxième clic = fin.
  Raccourcis à gauche (cette semaine, ce mois…). Deux mois côte à côte sur grand écran.
  Clavier : flèches pour changer de jour, Entrée pour choisir, Échap pour fermer.
*/

export interface DateRange {
  start: Date | null;
  end: Date | null;
}
export interface RangePreset {
  label: string;
  range: () => { start: Date; end: Date };
}

const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const same = (a: Date | null, b: Date | null) => !!a && !!b && a.getTime() === b.getTime();
const fmt = (d: Date, withYear = true) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}) });

/** Raccourcis par défaut, pensés pour une école. */
export const SCHOOL_PRESETS: RangePreset[] = [
  { label: "Aujourd'hui", range: () => ({ start: day(new Date()), end: day(new Date()) }) },
  {
    label: "Cette semaine",
    range: () => {
      const t = day(new Date());
      const mon = addDays(t, -((t.getDay() + 6) % 7));
      return { start: mon, end: addDays(mon, 5) };
    },
  },
  { label: "7 derniers jours", range: () => ({ start: addDays(day(new Date()), -6), end: day(new Date()) }) },
  {
    label: "Ce mois",
    range: () => {
      const t = new Date();
      return { start: new Date(t.getFullYear(), t.getMonth(), 1), end: new Date(t.getFullYear(), t.getMonth() + 1, 0) };
    },
  },
  {
    label: "Mois dernier",
    range: () => {
      const t = new Date();
      return { start: new Date(t.getFullYear(), t.getMonth() - 1, 1), end: new Date(t.getFullYear(), t.getMonth(), 0) };
    },
  },
  {
    label: "Ce trimestre",
    range: () => {
      const t = new Date();
      const q = Math.floor(t.getMonth() / 3) * 3;
      return { start: new Date(t.getFullYear(), q, 1), end: new Date(t.getFullYear(), q + 3, 0) };
    },
  },
];

export function formatRange(r: DateRange): string {
  if (!r.start) return "";
  if (!r.end || same(r.start, r.end)) return fmt(r.start);
  const sameYear = r.start.getFullYear() === r.end.getFullYear();
  return `${fmt(r.start, !sameYear)} → ${fmt(r.end)}`;
}

export function DateRangePicker({
  value,
  defaultValue = { start: null, end: null },
  onChange,
  presets = SCHOOL_PRESETS,
  placeholder = "Choisir une période",
  isDisabled,
  id,
  className,
}: {
  value?: DateRange;
  defaultValue?: DateRange;
  onChange?: (r: DateRange) => void;
  presets?: RangePreset[];
  placeholder?: string;
  isDisabled?: (d: Date) => boolean;
  id?: string;
  className?: string;
}) {
  const field = useField();
  const tip = useTooltip();
  const btnId = id ?? field?.id ?? `dr${safeId(useId())}`;
  const [inner, setInner] = useState(defaultValue);
  const range = value ?? inner;
  const set = (r: DateRange) => {
    if (value === undefined) setInner(r);
    onChange?.(r);
  };

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange>(range);
  const [hover, setHover] = useState<Date | null>(null);
  const [view, setView] = useState(() => new Date());
  const [focusD, setFocusD] = useState(() => day(new Date()));
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const wantFocus = useRef(false);

  const close = useCallback((focus?: boolean) => {
    setOpen(false);
    setHover(null);
    if (focus) btn.current?.focus();
  }, []);
  const { host, up } = useAnchoredPopup({ open, anchorRef: btn, popRef: pop, onClose: close, matchWidth: false });

  const openCal = () => {
    tip.hide();
    const base = range.start ?? day(new Date());
    setDraft(range);
    setView(new Date(base.getFullYear(), base.getMonth(), 1));
    setFocusD(base);
    wantFocus.current = true;
    setOpen(true);
  };

  useEffect(() => {
    if (open && wantFocus.current && pop.current) {
      wantFocus.current = false;
      pop.current.querySelector<HTMLButtonElement>('[data-day][tabindex="0"]')?.focus();
    }
  });

  const off = (d: Date) => !!isDisabled?.(d);
  const pick = (d: Date) => {
    if (off(d)) return;
    if (!draft.start || draft.end) {
      setDraft({ start: d, end: null });
      return;
    }
    const r = d < draft.start ? { start: d, end: draft.start } : { start: draft.start, end: d };
    setDraft(r);
    set(r);
    close(true);
  };

  const onKey = (e: React.KeyboardEvent) => {
    const step = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[e.key];
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      return close(true);
    }
    if (!step) return;
    e.preventDefault();
    const d = addDays(focusD, step);
    setFocusD(d);
    if (draft.start && !draft.end) setHover(d);
    const first = view;
    const last = new Date(view.getFullYear(), view.getMonth() + 2, 0);
    if (d < first) setView(new Date(d.getFullYear(), d.getMonth(), 1));
    else if (d > last) setView(new Date(d.getFullYear(), d.getMonth() - 1, 1));
    wantFocus.current = true;
  };

  // Plage affichée (avec survol pendant le choix de la fin)
  const lo = draft.start && !draft.end && hover ? (hover < draft.start ? hover : draft.start) : draft.start;
  const hi = draft.start && !draft.end && hover ? (hover < draft.start ? draft.start : hover) : draft.end;
  const today = day(new Date());

  const month = (offset: number, hideOnMobile = false) => {
    const m = new Date(view.getFullYear(), view.getMonth() + offset, 1);
    const lead = (m.getDay() + 6) % 7;
    const days = Array.from({ length: 42 }, (_, i) => new Date(m.getFullYear(), m.getMonth(), 1 - lead + i));
    return (
      <div className={cn("w-[252px] max-sm:w-full", hideOnMobile && "max-sm:hidden")}>
        <b className="mb-1.5 block text-center text-sm font-semibold capitalize">{m.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</b>
        <div aria-hidden="true" className="grid grid-cols-7 text-center">
          {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
            <span key={i} className="py-1 text-[11px] font-semibold text-muted">
              {d}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-0.5 text-center" onMouseLeave={() => setHover(null)}>
          {days.map((d) => {
            const out = d.getMonth() !== m.getMonth();
            if (out) return <span key={d.getTime()} />;
            const isStart = same(d, lo);
            const isEnd = same(d, hi);
            const inRange = !!lo && !!hi && d > lo && d < hi;
            return (
              <button
                key={d.getTime()}
                type="button"
                data-day
                tabIndex={same(d, focusD) ? 0 : -1}
                disabled={off(d)}
                aria-pressed={isStart || isEnd || inRange}
                aria-label={d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + (isStart ? ", début" : isEnd ? ", fin" : "")}
                onMouseEnter={() => draft.start && !draft.end && setHover(d)}
                onClick={() => pick(d)}
                className={cn(
                  "h-9 cursor-pointer border-0 bg-transparent text-[13px] tabular-nums text-ink outline-none focus-visible:z-10 focus-visible:shadow-[inset_0_0_0_2px_var(--accent)]",
                  inRange && "bg-accent-100 text-accent-700",
                  (isStart || isEnd) && "rounded-md bg-accent font-semibold text-on-accent",
                  isStart && hi && !isEnd && "rounded-r-none",
                  isEnd && lo && !isStart && "rounded-l-none",
                  !inRange && !isStart && !isEnd && "rounded-md hover:bg-soft",
                  same(d, today) && !isStart && !isEnd && "font-semibold underline decoration-accent decoration-2 underline-offset-4",
                  "disabled:cursor-not-allowed disabled:text-faint/60 disabled:hover:bg-transparent",
                )}
              >
                {d.getDate()}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const label = formatRange(range);
  const nights = range.start && range.end ? Math.round((range.end.getTime() - range.start.getTime()) / 864e5) + 1 : 0;

  return (
    <div className={cn("relative", className)}>
      <button
        ref={btn}
        id={btnId}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-describedby={field?.describedBy}
        onClick={() => (open ? close() : openCal())}
        className="flex h-10 w-full cursor-pointer items-center gap-2 rounded-md border border-line-strong bg-card pl-3 pr-2.5 text-left text-sm font-normal text-ink outline-none transition-[border-color,box-shadow] focus-visible:border-accent focus-visible:shadow-[0_0_0_3px_var(--accent-200)] aria-expanded:border-accent aria-expanded:shadow-[0_0_0_3px_var(--accent-200)]"
      >
        <Icon name="calendar" className="text-muted" />
        <span className={cn("min-w-0 flex-1 truncate", !label && "text-faint")}>{label || placeholder}</span>
        {nights > 1 && <span className="flex-none text-xs text-muted">{nights} jours</span>}
        <Icon name="down" className={cn("text-muted transition-transform", open && "rotate-180")} />
      </button>
      {open &&
        host &&
        createPortal(
          <div
            ref={pop}
            role="dialog"
            aria-label="Choisir une période"
            onKeyDown={onKey}
            className={cn(popupClass, "flex max-h-[calc(100dvh-16px)] overflow-auto max-sm:flex-col", up ? "animate-pop-up" : "animate-pop-in")}
          >
            {presets.length > 0 && (
              <div className="flex flex-none flex-col gap-0.5 border-r border-line p-2 max-sm:flex-row max-sm:flex-wrap max-sm:border-b max-sm:border-r-0">
                {presets.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      const r = p.range();
                      setDraft(r);
                      set(r);
                      close(true);
                    }}
                    className="cursor-pointer whitespace-nowrap rounded-md border-0 bg-transparent px-2.5 py-1.5 text-left text-[13px] font-medium text-ink-2 hover:bg-soft hover:text-ink max-sm:bg-soft"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
            <div className="p-3">
              <div className="relative flex gap-5 max-sm:block">
                <IconButton icon="left" label="Mois précédent" className="absolute left-0 top-[-3px]" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))} />
                <IconButton icon="right" label="Mois suivant" className="absolute right-0 top-[-3px]" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))} />
                {month(0)}
                {month(1, true)}
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 border-t border-line pt-2 text-xs text-muted">
                <span aria-live="polite">{draft.start && !draft.end ? "Choisissez la date de fin" : formatRange(draft) || "Choisissez la date de début"}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setDraft({ start: null, end: null });
                    set({ start: null, end: null });
                  }}
                >
                  Effacer
                </Button>
              </div>
            </div>
          </div>,
          host,
        )}
    </div>
  );
}
