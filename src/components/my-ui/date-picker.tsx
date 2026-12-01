"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button, IconButton } from "./button";
import { useField } from "./field";
import { Icon } from "./icon";
import { useControllable, useOutside } from "./lib/hooks";
import { cn, safeId } from "./lib/utils";

const LONG: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long", year: "numeric" };
const same = (a: Date, b: Date | null) => !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Calendrier : flèches pour changer de jour, Entrée pour choisir, Échap pour fermer.
 * `isDisabled` pour bloquer des jours (ex. les dimanches).
 */
export function DatePicker({
  value,
  defaultValue = null,
  onChange,
  isDisabled,
  placeholder = "Choisir une date",
  footnote,
  locale = "fr-FR",
  id,
  className,
}: {
  value?: Date | null;
  defaultValue?: Date | null;
  onChange?: (d: Date) => void;
  isDisabled?: (d: Date) => boolean;
  placeholder?: string;
  /** Petit texte en bas du calendrier */
  footnote?: React.ReactNode;
  locale?: string;
  id?: string;
  className?: string;
}) {
  const field = useField();
  const btnId = id ?? field?.id ?? `dp${safeId(useId())}`;
  const popId = `${btnId}-pop`;
  const [sel, setSel] = useControllable<Date | null>(value, defaultValue, onChange as (d: Date | null) => void);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => startOfDay(sel ?? new Date()));
  const [focusD, setFocusD] = useState(() => startOfDay(sel ?? new Date()));
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const wantFocus = useRef(false);
  const off = (d: Date) => !!isDisabled?.(d);

  const close = (focus?: boolean) => {
    setOpen(false);
    if (focus) btn.current?.focus();
  };
  useOutside([btn, pop], () => setOpen(false), open);

  const openCal = () => {
    const base = startOfDay(sel ?? new Date());
    setFocusD(base);
    setView(new Date(base.getFullYear(), base.getMonth(), 1));
    wantFocus.current = true;
    setOpen(true);
  };

  useEffect(() => {
    if (open && wantFocus.current) {
      wantFocus.current = false;
      grid.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus();
    }
  });

  const pickDay = (d: Date) => {
    if (off(d)) return;
    setSel(d);
    close(true);
  };

  const today = startOfDay(new Date());
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const lead = (first.getDay() + 6) % 7; // semaine qui commence lundi
  const days = Array.from({ length: 42 }, (_, i) => new Date(view.getFullYear(), view.getMonth(), 1 - lead + i));
  const shift = (n: number) => {
    const v = new Date(view.getFullYear(), view.getMonth() + n, 1);
    setView(v);
    setFocusD(v);
  };

  const onGridKey = (e: React.KeyboardEvent) => {
    const step = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[e.key];
    if (!step) return;
    e.preventDefault();
    const d = new Date(focusD);
    d.setDate(d.getDate() + step);
    let guard = 0;
    while (off(d) && guard++ < 7) d.setDate(d.getDate() + (step > 0 ? 1 : -1));
    setFocusD(d);
    if (d.getMonth() !== view.getMonth() || d.getFullYear() !== view.getFullYear()) setView(new Date(d.getFullYear(), d.getMonth(), 1));
    wantFocus.current = true;
  };

  const label = sel ? cap(sel.toLocaleDateString(locale, LONG)) : placeholder;

  return (
    <div className={cn("relative", className)}>
      <button
        ref={btn}
        id={btnId}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={popId}
        aria-describedby={field?.describedBy}
        onClick={() => (open ? close() : openCal())}
        className="flex h-10 w-full cursor-pointer items-center gap-2 rounded-md border border-line-strong bg-card pl-3 pr-2.5 text-left text-sm font-normal text-ink outline-none transition-[border-color,box-shadow] focus-visible:border-accent focus-visible:shadow-[0_0_0_3px_var(--accent-200)] aria-expanded:border-accent aria-expanded:shadow-[0_0_0_3px_var(--accent-200)]"
      >
        <Icon name="calendar" className="text-muted" />
        <span className={cn("min-w-0 flex-1 truncate", !sel && "text-faint")}>{label}</span>
        <Icon name="down" className={cn("text-muted transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div
          ref={pop}
          id={popId}
          role="dialog"
          aria-label="Choisir une date"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              close(true);
            }
          }}
          className="absolute left-0 top-[calc(100%+6px)] z-30 w-[300px] max-w-[calc(100vw-32px)] rounded-lg border border-line bg-card p-3 font-normal shadow-pop animate-pop-in"
        >
          <div className="mb-1.5 flex items-center justify-between">
            <IconButton icon="left" label="Mois précédent" onClick={() => shift(-1)} />
            <b className="text-sm font-semibold capitalize" aria-live="polite">
              {view.toLocaleDateString(locale, { month: "long", year: "numeric" })}
            </b>
            <IconButton icon="right" label="Mois suivant" onClick={() => shift(1)} />
          </div>
          <div aria-hidden="true" className="grid grid-cols-7 gap-0.5 text-center">
            {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
              <span key={i} className="py-1 text-[11px] font-semibold text-muted">
                {d}
              </span>
            ))}
          </div>
          <div ref={grid} onKeyDown={onGridKey} className="grid grid-cols-7 gap-0.5 text-center">
            {days.map((d) => {
              const out = d.getMonth() !== view.getMonth();
              const isSel = same(d, sel);
              const isToday = same(d, today);
              return (
                <button
                  key={d.toISOString()}
                  type="button"
                  tabIndex={same(d, focusD) ? 0 : -1}
                  disabled={off(d)}
                  aria-pressed={isSel}
                  aria-label={d.toLocaleDateString(locale, LONG) + (isToday ? ", aujourd'hui" : "")}
                  onClick={() => pickDay(d)}
                  className={cn(
                    "h-9 cursor-pointer rounded-md border-0 bg-transparent text-[13px] tabular-nums text-ink hover:bg-soft",
                    out && "text-faint",
                    isToday && "font-semibold shadow-[inset_0_0_0_1.5px_var(--accent-300)]",
                    isSel && "bg-accent font-semibold text-on-accent hover:bg-accent",
                    "disabled:cursor-not-allowed disabled:bg-transparent disabled:text-faint/60",
                  )}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 border-t border-line pt-2 text-xs">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                let d = new Date(today);
                while (off(d)) d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
                pickDay(d);
              }}
            >
              Aujourd&apos;hui
            </Button>
            {footnote && <span className="text-muted">{footnote}</span>}
          </div>
        </div>
      )}
    </div>
  );
}
