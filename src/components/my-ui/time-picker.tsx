"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useField } from "./field";
import { Icon } from "./icon";
import { popupClass, useAnchoredPopup } from "./lib/popup";
import { cn, safeId } from "./lib/utils";

/*
  Choix de l'heure « HH:MM » (format 24 h).
  On peut taper l'heure (« 730 » devient 07:30) ou choisir dans la liste.
  ↑ ↓ dans le champ : avance ou recule d'un pas (15 min par défaut).
*/

const toMin = (s: string) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s);
  return m ? +m[1] * 60 + +m[2] : NaN;
};
const toStr = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;

/** Lit ce que l'utilisateur tape : « 7 », « 730 », « 7h30 », « 07:30 ». */
export function parseTime(raw: string): string | null {
  const d = raw.replace(/[^\d]/g, "");
  if (!d) return null;
  let h: number;
  let m: number;
  if (d.length <= 2) {
    h = +d;
    m = 0;
  } else if (d.length === 3) {
    h = +d[0];
    m = +d.slice(1);
  } else {
    h = +d.slice(0, 2);
    m = +d.slice(2, 4);
  }
  if (h > 23 || m > 59) return null;
  return toStr(h * 60 + m);
}

export function TimePicker({
  value,
  defaultValue = "",
  onChange,
  min = "06:00",
  max = "18:00",
  step = 15,
  placeholder = "--:--",
  id,
  invalid,
  className,
}: {
  value?: string;
  defaultValue?: string;
  onChange?: (v: string) => void;
  min?: string;
  max?: string;
  /** Pas en minutes */
  step?: number;
  placeholder?: string;
  id?: string;
  invalid?: boolean;
  className?: string;
}) {
  const field = useField();
  const inputId = id ?? field?.id ?? `tp${safeId(useId())}`;
  const listId = `${inputId}-list`;
  const [inner, setInner] = useState(defaultValue);
  const time = value ?? inner;
  const [text, setText] = useState(time);
  useEffect(() => setText(time), [time]);
  const set = (v: string) => {
    if (value === undefined) setInner(v);
    onChange?.(v);
  };

  const slots = useMemo(() => {
    const out: string[] = [];
    for (let t = toMin(min); t <= toMin(max); t += step) out.push(toStr(t));
    return out;
  }, [min, max, step]);

  const [open, setOpen] = useState(false);
  const [act, setAct] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const close = useCallback(() => setOpen(false), []);
  const { host, up } = useAnchoredPopup({ open, anchorRef: wrap, popRef: pop, onClose: close });

  const nearest = (t: string) => {
    const n = toMin(t);
    if (Number.isNaN(n)) return 0;
    let best = 0;
    slots.forEach((s, i) => Math.abs(toMin(s) - n) < Math.abs(toMin(slots[best]) - n) && (best = i));
    return best;
  };
  const show = (i: number, center = false) =>
    requestAnimationFrame(() => list.current?.querySelector(`#${inputId}-o${i}`)?.scrollIntoView({ block: center ? "center" : "nearest" }));

  const doOpen = () => {
    const i = nearest(time);
    setAct(i);
    setOpen(true);
    show(i, true);
  };
  const commitText = () => {
    const t = parseTime(text);
    if (t) set(t);
    else setText(time);
  };
  const outOfRange = !!time && (toMin(time) < toMin(min) || toMin(time) > toMin(max));

  return (
    <div className={cn("relative", className)}>
      <div
        ref={wrap}
        className={cn(
          "flex h-10 items-center gap-2 rounded-md border border-line-strong bg-card pl-3 pr-1.5 font-normal text-muted transition-[border-color,box-shadow]",
          "focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--accent-200)]",
          (invalid || field?.invalid || outOfRange) && "border-danger",
        )}
      >
        <Icon name="clock" />
        <input
          ref={input}
          id={inputId}
          value={text}
          placeholder={placeholder}
          inputMode="numeric"
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open ? `${inputId}-o${act}` : undefined}
          aria-describedby={field?.describedBy}
          aria-invalid={outOfRange || undefined}
          onChange={(e) => setText(e.target.value.replace(/[^\d:hH]/g, "").slice(0, 5))}
          onBlur={() => {
            commitText();
            close();
          }}
          onFocus={(e) => e.currentTarget.select()}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              if (!open) return doOpen();
              const n = Math.max(0, Math.min(slots.length - 1, act + (e.key === "ArrowDown" ? 1 : -1)));
              setAct(n);
              setText(slots[n]);
              show(n);
            } else if (e.key === "Enter") {
              e.preventDefault();
              if (open) {
                set(slots[act]);
                close();
              } else commitText();
            } else if (e.key === "Escape" && open) {
              e.preventDefault();
              e.stopPropagation();
              setText(time);
              close();
            }
          }}
          className="h-full min-w-0 flex-1 border-0 bg-transparent text-sm tabular-nums text-ink outline-none placeholder:text-faint"
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label="Voir les heures"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            input.current?.focus();
            open ? close() : doOpen();
          }}
          className="inline-flex size-7 cursor-pointer items-center justify-center rounded-sm border-0 bg-transparent text-muted hover:bg-soft hover:text-ink"
        >
          <Icon name="down" className={cn("transition-transform", open && "rotate-180")} />
        </button>
      </div>
      {open &&
        host &&
        createPortal(
          <div ref={pop} className={cn(popupClass, "p-1", up ? "animate-pop-up" : "animate-pop-in")}>
            <ul
              ref={list}
              id={listId}
              role="listbox"
              aria-label="Heures"
              onMouseDown={(e) => e.preventDefault()}
              className="m-0 grid max-h-[240px] list-none grid-cols-1 overflow-y-auto overscroll-contain p-0"
            >
              {slots.map((s, i) => (
                <li
                  key={s}
                  id={`${inputId}-o${i}`}
                  role="option"
                  aria-selected={s === time}
                  onMouseMove={() => i !== act && setAct(i)}
                  onClick={() => {
                    set(s);
                    close();
                  }}
                  className={cn(
                    "flex cursor-default items-center justify-between gap-3 rounded-sm px-2.5 py-1.5 text-sm tabular-nums",
                    i === act && "bg-accent-100",
                    s === time && "font-semibold text-accent-700",
                  )}
                >
                  {s}
                  <Icon name="check" size={14} strokeWidth={2.4} className={cn("text-accent", s === time ? "opacity-100" : "opacity-0")} />
                </li>
              ))}
            </ul>
          </div>,
          host,
        )}
    </div>
  );
}
