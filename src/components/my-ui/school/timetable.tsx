"use client";

import { useEffect, useState } from "react";
import { CardHeader } from "../card";
import { cn } from "../lib/utils";

export type SubjectTone = "accent" | "violet" | "green" | "amber" | "blue" | "sky" | "red" | "gray" | "pink";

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

export interface Subject {
  tone: SubjectTone;
  /** « Mme Mutombo · S12 » */
  detail: string;
}
export interface Slot {
  start: string;
  end: string;
  /** Texte d'une pause : « Récréation » */
  pause?: string;
}

/** Lundi de la semaine en cours (le week-end : la semaine suivante). */
export function schoolWeek(now = new Date()): { dates: Date[]; todayIndex: number } {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const wd = d.getDay();
  const monday = new Date(d);
  monday.setDate(d.getDate() - ((wd + 6) % 7) + (wd === 0 || wd === 6 ? 7 : 0));
  const dates = Array.from({ length: 5 }, (_, i) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i));
  return { dates, todayIndex: wd >= 1 && wd <= 5 ? wd - 1 : -1 };
}

/**
 * Emploi du temps de la semaine. Sous 620 px de large, un seul jour s'affiche
 * avec des boutons pour choisir le jour.
 * `lessons[jour][cours]` : nom de matière (clé de `subjects`), pauses non comprises.
 */
export function Timetable({
  title,
  days = ["Lun", "Mar", "Mer", "Jeu", "Ven"],
  slots,
  lessons,
  subjects,
  className,
}: {
  title: React.ReactNode;
  days?: string[];
  slots: Slot[];
  lessons: string[][];
  subjects: Record<string, Subject>;
  className?: string;
}) {
  // La date du jour n'est connue qu'au navigateur (évite un écart avec le rendu serveur)
  const [week, setWeek] = useState<{ dates: Date[]; todayIndex: number } | null>(null);
  const [cur, setCur] = useState(0);
  useEffect(() => {
    const w = schoolWeek();
    setWeek(w);
    setCur(Math.max(0, w.todayIndex));
  }, []);

  const fmt = (d: Date) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
  const subtitle = week ? `Semaine du ${fmt(week.dates[0])} au ${fmt(week.dates[days.length - 1] ?? week.dates[4])}` : " ";

  let lesson = 0;
  return (
    <article className={cn("ui-sched flex min-w-0 flex-col gap-3 rounded-lg border border-line bg-card p-4", className)}>
      <CardHeader
        title={title}
        subtitle={subtitle}
        aside={
          <div role="group" aria-label="Jour affiché" className="ui-sched-picker flex-wrap gap-1.5">
            {days.map((d, i) => (
              <button
                key={d}
                type="button"
                aria-pressed={i === cur}
                onClick={() => setCur(i)}
                className="h-9 min-w-12 cursor-pointer rounded-md border border-line-strong bg-card px-2.5 text-[13px] font-medium text-ink-2 aria-pressed:border-accent aria-pressed:bg-accent-100 aria-pressed:font-semibold aria-pressed:text-accent-700"
              >
                {d} {week?.dates[i]?.getDate()}
              </button>
            ))}
          </div>
        }
      />
      <div
        className="ui-sched-grid grid grid-cols-[56px_repeat(var(--days),minmax(0,1fr))] gap-1"
        style={{ ["--days" as string]: days.length }}
      >
        <div />
        {days.map((d, i) => (
          <div
            key={d}
            data-on={i === cur || undefined}
            className={cn(
              "ui-sched-day rounded-sm px-1 py-1.5 text-center text-xs font-semibold text-ink-2",
              week?.todayIndex === i && "bg-accent-100 text-accent-700",
            )}
          >
            {d}
            <small className={cn("block font-normal", week?.todayIndex === i ? "text-accent-700" : "text-muted")}>{week?.dates[i]?.getDate() ?? " "}</small>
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
              <div
                key={`p${r}`}
                className="ui-sched-break ui-stripes col-[2/-1] flex min-h-[26px] items-center justify-center rounded-md text-[11px] font-semibold text-muted"
              >
                {s.pause}
              </div>,
            ];
          const li = lesson++;
          return [
            time,
            ...days.map((_, i) => {
              const name = lessons[i]?.[li];
              const sub = name ? subjects[name] : undefined;
              return (
                <div
                  key={`c${r}-${i}`}
                  data-on={i === cur || undefined}
                  className={cn("ui-sched-day min-h-[50px] min-w-0 overflow-hidden rounded-md px-2 py-1.5 text-xs leading-4", sub ? TONES[sub.tone] : "bg-head")}
                >
                  {name && <b className="ui-trunc text-[13px] font-semibold">{name}</b>}
                  {sub && <span className="ui-trunc opacity-85">{sub.detail}</span>}
                </div>
              );
            }),
          ];
        })}
      </div>
    </article>
  );
}
