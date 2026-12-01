"use client";

import { useMemo, useRef, useState } from "react";
import { Icon } from "../icon";
import { DragGhost, useDragDrop } from "../lib/drag";
import { cn } from "../lib/utils";
import type { Slot, Subject, SubjectTone } from "./timetable";

/*
  Emploi du temps modifiable.
  - Glisser une matière de la réserve vers une case : la place.
  - Glisser une case vers une autre : les échange. Vers la réserve : la retire.
  - Sans glisser (téléphone, clavier) : choisir une matière dans la réserve,
    puis toucher les cases à remplir. Suppr retire un cours.
  - Clavier dans la grille : flèches pour se déplacer, Espace (ou Entrée) pour saisir
    un cours puis Espace sur une autre case pour l'échanger, Échap pour annuler.
  `value[jour][cours]` = clé de matière ou null (pauses non comprises).
*/

const TONES: Record<SubjectTone, string> = {
  accent: "bg-accent-100 text-accent-700",
  violet: "bg-vio-bg text-vio-ink",
  green: "bg-ok-bg text-ok-ink",
  amber: "bg-warn-bg text-warn-ink",
  blue: "bg-info-bg text-info",
  sky: "bg-sky-bg text-sky-ink",
  red: "bg-bad-bg text-bad-ink",
  gray: "bg-soft text-ink-2",
  pink: "bg-pink-bg text-pink-ink",
};

export type TimetableValue = Array<Array<string | null>>;
export interface EditableSubject extends Subject {
  /** Heures par semaine prévues (affiche 3 / 4 h dans la réserve) */
  hours?: number;
}

type Item = { from: "palette"; subject: string } | { from: "cell"; subject: string; day: number; lesson: number };

export function TimetableEditor({
  title,
  days = ["Lun", "Mar", "Mer", "Jeu", "Ven"],
  slots,
  value,
  onChange,
  subjects,
  conflicts,
  className,
}: {
  title?: React.ReactNode;
  days?: string[];
  slots: Slot[];
  value: TimetableValue;
  onChange: (next: TimetableValue) => void;
  subjects: Record<string, EditableSubject>;
  /** Message si la case pose problème (professeur déjà pris…), sinon null */
  conflicts?: (day: number, lesson: number, subject: string) => string | null;
  className?: string;
}) {
  const lessonCount = slots.filter((s) => !s.pause).length;
  const [brush, setBrush] = useState<string | null>(null);
  const [held, setHeld] = useState<{ day: number; lesson: number } | null>(null);
  const [focus, setFocus] = useState({ day: 0, lesson: 0 });
  const [cur, setCur] = useState(0);
  const [notice, setNotice] = useState("");
  const grid = useRef<HTMLDivElement>(null);

  const get = (d: number, l: number) => value[d]?.[l] ?? null;
  const write = (edits: Array<[number, number, string | null]>) => {
    const next = Array.from({ length: days.length }, (_, d) => Array.from({ length: lessonCount }, (_, l) => get(d, l)));
    for (const [d, l, v] of edits) next[d][l] = v;
    onChange(next);
  };

  const used = useMemo(() => {
    const m: Record<string, number> = {};
    value.forEach((day) => day.forEach((s) => s && (m[s] = (m[s] ?? 0) + 1)));
    return m;
  }, [value]);

  const { drag, start } = useDragDrop<Item>({
    onDrop: (item, target) => {
      if (target === "palette") {
        if (item.from === "cell") {
          write([[item.day, item.lesson, null]]);
          setNotice(`${item.subject} retiré.`);
        }
        return;
      }
      const [, d, l] = target.split(":").map(Number);
      if (item.from === "palette") {
        write([[d, l, item.subject]]);
        setNotice(`${item.subject} placé ${days[d]}, ${slots.filter((s) => !s.pause)[l].start}.`);
      } else if (item.day !== d || item.lesson !== l) {
        write([
          [d, l, item.subject],
          [item.day, item.lesson, get(d, l)],
        ]);
        setNotice(get(d, l) ? `${item.subject} et ${get(d, l)} échangés.` : `${item.subject} déplacé.`);
      }
    },
  });

  const focusCell = (d: number, l: number) => {
    setFocus({ day: d, lesson: l });
    setCur(d);
    requestAnimationFrame(() => grid.current?.querySelector<HTMLElement>(`[data-drop="cell:${d}:${l}"]`)?.focus());
  };

  const activate = (d: number, l: number) => {
    if (brush) {
      write([[d, l, brush]]);
      setNotice(`${brush} placé ${days[d]}.`);
      return;
    }
    if (held) {
      if (held.day !== d || held.lesson !== l) {
        const a = get(held.day, held.lesson);
        write([
          [d, l, a],
          [held.day, held.lesson, get(d, l)],
        ]);
        setNotice("Cours échangés.");
      }
      setHeld(null);
      return;
    }
    if (get(d, l)) {
      setHeld({ day: d, lesson: l });
      setNotice(`${get(d, l)} saisi. Choisissez la case où le mettre.`);
    }
  };

  const onKey = (e: React.KeyboardEvent, d: number, l: number) => {
    const moves: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (moves[e.key]) {
      e.preventDefault();
      const nd = Math.max(0, Math.min(days.length - 1, d + moves[e.key][0]));
      const nl = Math.max(0, Math.min(lessonCount - 1, l + moves[e.key][1]));
      focusCell(nd, nl);
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      if (get(d, l)) {
        setNotice(`${get(d, l)} retiré.`);
        write([[d, l, null]]);
      }
    } else if (e.key === "Escape") {
      setHeld(null);
      setBrush(null);
    }
  };

  const chip = (key: string, extra?: React.ReactNode) => {
    const s = subjects[key];
    return (
      <span className={cn("flex min-w-0 flex-col rounded-md px-2 py-1.5 text-left text-xs leading-4", s ? TONES[s.tone] : "bg-soft")}>
        <b className="ui-trunc text-[13px] font-semibold">{key}</b>
        {extra ?? (s && <span className="ui-trunc opacity-85">{s.detail}</span>)}
      </span>
    );
  };

  const paletteOver = drag?.over === "palette";
  let lesson = 0;
  return (
    <div className={cn("@container flex min-w-0 flex-col gap-3", className)}>
      {title && <div className="text-sm font-semibold">{title}</div>}

      {/* Réserve de matières */}
      <div
        data-drop="palette"
        className={cn(
          "flex flex-col gap-2 rounded-lg border border-dashed p-2.5 transition-colors",
          paletteOver ? "border-bad bg-bad-bg" : "border-line-strong bg-head",
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>{paletteOver ? "Relâchez pour retirer ce cours" : brush ? <>Touchez les cases à remplir avec <b className="text-ink">{brush}</b> · Échap pour arrêter</> : "Glissez une matière dans la grille, ou touchez-la puis touchez les cases."}</span>
          {brush && (
            <button type="button" onClick={() => setBrush(null)} className="cursor-pointer rounded border-0 bg-card px-2 py-0.5 text-xs font-semibold text-ink-2 shadow-[0_0_0_1px_var(--line-strong)]">
              Terminer
            </button>
          )}
        </div>
        <div role="toolbar" aria-label="Matières à placer" className="flex gap-1.5 overflow-x-auto pb-0.5">
          {Object.entries(subjects).map(([key, s]) => {
            const n = used[key] ?? 0;
            const over = s.hours !== undefined && n > s.hours;
            const full = s.hours !== undefined && n === s.hours;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={brush === key}
                onPointerDown={(e) => start(e, { from: "palette", subject: key })}
                onClick={() => {
                  setHeld(null);
                  setBrush(brush === key ? null : key);
                }}
                className={cn(
                  "w-[118px] flex-none cursor-grab touch-manipulation select-none rounded-md border-0 bg-transparent p-0 outline-none focus-visible:shadow-[0_0_0_2px_var(--accent)] active:cursor-grabbing",
                  brush === key && "shadow-[0_0_0_2px_var(--accent)]",
                )}
              >
                {chip(
                  key,
                  s.hours !== undefined ? (
                    <span className={cn("tabular-nums", over ? "font-semibold text-bad-ink" : full ? "opacity-85" : "opacity-85")}>
                      {full ? <Icon name="check" size={12} strokeWidth={2.6} className="-mt-px mr-0.5 inline" /> : null}
                      {n} / {s.hours} h{over ? " · trop" : ""}
                    </span>
                  ) : undefined,
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Choix du jour sur petite largeur */}
      <div role="group" aria-label="Jour affiché" className="hidden flex-wrap gap-1.5 @max-xl:flex">
        {days.map((d, i) => (
          <button
            key={d}
            type="button"
            aria-pressed={i === cur}
            onClick={() => setCur(i)}
            className="h-9 min-w-12 cursor-pointer rounded-md border border-line-strong bg-card px-2.5 text-[13px] font-medium text-ink-2 aria-pressed:border-accent aria-pressed:bg-accent-100 aria-pressed:font-semibold aria-pressed:text-accent-700"
          >
            {d}
          </button>
        ))}
      </div>

      <div
        ref={grid}
        role="grid"
        aria-label="Emploi du temps à modifier"
        className="grid grid-cols-[56px_repeat(var(--days),minmax(0,1fr))] gap-1 @max-xl:grid-cols-[56px_minmax(0,1fr)]"
        style={{ ["--days" as string]: days.length }}
      >
        <div />
        {days.map((d, i) => (
          <div key={d} role="columnheader" className={cn("rounded-sm px-1 py-1.5 text-center text-xs font-semibold text-ink-2", i !== cur && "@max-xl:hidden")}>
            {d}
          </div>
        ))}
        {slots.map((s, r) => {
          const time = (
            <div key={`t${r}`} className="flex flex-col justify-center text-[11px] leading-[14px] tabular-nums text-muted">
              <span>{s.start}</span>
              <span>{s.end}</span>
            </div>
          );
          if (s.pause)
            return [
              time,
              <div key={`p${r}`} className="ui-stripes col-[2/-1] flex min-h-[26px] items-center justify-center rounded-md text-[11px] font-semibold text-muted">
                {s.pause}
              </div>,
            ];
          const l = lesson++;
          return [
            time,
            ...days.map((dn, d) => {
              const name = get(d, l);
              const sub = name ? subjects[name] : undefined;
              const target = `cell:${d}:${l}`;
              const isOver = drag?.over === target;
              const lifted = drag?.item.from === "cell" && drag.item.day === d && drag.item.lesson === l;
              const isHeld = held?.day === d && held.lesson === l;
              const problem = name && conflicts ? conflicts(d, l, name) : null;
              const preview = isOver && drag ? drag.item.subject : null;
              return (
                <div key={`c${r}-${d}`} role="gridcell" className={cn("group relative min-w-0", d !== cur && "@max-xl:hidden")}>
                  <button
                    type="button"
                    data-drop={target}
                    tabIndex={focus.day === d && focus.lesson === l ? 0 : -1}
                    aria-label={`${dn} ${s.start} : ${name ?? "libre"}${problem ? `. Attention : ${problem}` : ""}`}
                    aria-pressed={isHeld || undefined}
                    onFocus={() => setFocus({ day: d, lesson: l })}
                    onPointerDown={name ? (e) => start(e, { from: "cell", subject: name, day: d, lesson: l }) : undefined}
                    onClick={() => !drag && activate(d, l)}
                    onKeyDown={(e) => onKey(e, d, l)}
                    className={cn(
                      "block h-full min-h-[50px] w-full min-w-0 cursor-pointer touch-manipulation select-none overflow-hidden rounded-md border-0 p-0 text-left outline-none focus-visible:shadow-[0_0_0_2px_var(--accent)]",
                      !name && "bg-head hover:bg-soft",
                      (brush || held) && !name && "shadow-[inset_0_0_0_1px_var(--line-strong)]",
                      isOver && "shadow-[0_0_0_2px_var(--accent)]",
                      lifted && "opacity-35",
                      isHeld && "shadow-[0_0_0_2px_var(--accent)] -rotate-1",
                      problem && "shadow-[inset_0_0_0_2px_var(--bad)]",
                    )}
                  >
                    {preview && preview !== name ? (
                      <span className="block h-full opacity-70">{chip(preview)}</span>
                    ) : name ? (
                      <span className={cn("flex h-full min-h-[50px] flex-col px-2 py-1.5 text-xs leading-4", sub ? TONES[sub.tone] : "bg-soft")}>
                        <b className="ui-trunc text-[13px] font-semibold">{name}</b>
                        {sub && <span className="ui-trunc opacity-85">{sub.detail}</span>}
                      </span>
                    ) : null}
                  </button>
                  {problem && (
                    <span data-tip={problem} className="absolute right-1 top-1 inline-flex size-5 items-center justify-center rounded-full bg-bad text-white">
                      <Icon name="alert" size={12} strokeWidth={2.4} label={problem} />
                    </span>
                  )}
                  {name && !problem && (
                    <button
                      type="button"
                      tabIndex={-1}
                      data-no-drag
                      aria-label={`Retirer ${name}`}
                      onClick={() => write([[d, l, null]])}
                      className="absolute right-1 top-1 hidden size-5 cursor-pointer items-center justify-center rounded-full border-0 bg-card/90 p-0 text-ink-2 shadow-[0_0_0_1px_var(--line)] group-hover:inline-flex"
                    >
                      <Icon name="x" size={12} strokeWidth={2.4} />
                    </button>
                  )}
                </div>
              );
            }),
          ];
        })}
      </div>
      <div aria-live="polite" className="sr-only">
        {notice}
      </div>
      <DragGhost drag={drag}>{drag && <div className="w-[118px]">{chip(drag.item.subject)}</div>}</DragGhost>
    </div>
  );
}
