"use client";

import { useState } from "react";
import { Avatar, type AvatarTone } from "../avatar";
import { Badge } from "../badge";
import { Button } from "../button";
import { CardFooter, CardHeader } from "../card";
import { cn } from "../lib/utils";

export type AttendanceStatus = "P" | "A" | "R" | "E";
export interface AttendanceStudent {
  id: string;
  name: string;
  tone?: AvatarTone;
  status?: AttendanceStatus;
}
export type AttendanceCounts = Record<AttendanceStatus, number>;

const STATUSES: Array<{ k: AttendanceStatus; label: string; plural: string; on: string; tile: string }> = [
  { k: "P", label: "Présent", plural: "Présents", on: "border-ok bg-ok text-white", tile: "bg-ok-bg text-ok-ink" },
  { k: "A", label: "Absent", plural: "Absents", on: "border-bad bg-bad text-white", tile: "bg-bad-bg text-bad-ink" },
  { k: "R", label: "En retard", plural: "Retards", on: "border-warn bg-warn text-[#111827]", tile: "bg-warn-bg text-warn-ink" },
  { k: "E", label: "Excusé", plural: "Excusés", on: "border-info bg-info text-white dark:text-[#0b0f17]", tile: "bg-info-bg text-info" },
];

/** Appel d'une classe : P / A / R / E par élève, compteurs en direct. */
export function Attendance({
  title,
  subtitle,
  students,
  onSubmit,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  students: AttendanceStudent[];
  onSubmit?: (marks: Record<string, AttendanceStatus | undefined>, counts: AttendanceCounts) => void;
  className?: string;
}) {
  const [marks, setMarks] = useState<Record<string, AttendanceStatus | undefined>>(() =>
    Object.fromEntries(students.map((s) => [s.id, s.status])),
  );
  const [sent, setSent] = useState(false);
  const counts = { P: 0, A: 0, R: 0, E: 0 } as AttendanceCounts;
  Object.values(marks).forEach((m) => m && counts[m]++);

  const set = (id: string, k: AttendanceStatus) => {
    setMarks((m) => ({ ...m, [id]: k }));
    setSent(false);
  };

  return (
    <article className={cn("flex min-w-0 flex-col gap-3 rounded-lg border border-line bg-card p-4", className)}>
      <CardHeader title={title} subtitle={subtitle} aside={sent ? <Badge tone="ok">Envoyé</Badge> : <Badge tone="info">En cours</Badge>} />
      <div className="grid grid-cols-4 gap-1.5">
        {STATUSES.map((s) => (
          <div key={s.k} className={cn("rounded-md px-1 py-2 text-center text-xs", s.tile)}>
            <b className="block text-lg font-semibold tabular-nums">{counts[s.k]}</b>
            {s.plural}
          </div>
        ))}
      </div>
      <ul className="m-0 list-none p-0">
        {students.map((st) => (
          <li key={st.id} className="flex min-w-0 items-center gap-2.5 border-t border-line-soft py-2">
            <Avatar name={st.name} tone={st.tone} />
            <span className="ui-trunc flex-1 text-sm font-medium">{st.name}</span>
            <div role="radiogroup" aria-label={`Présence de ${st.name}`} className="flex flex-none gap-1">
              {STATUSES.map((s) => {
                const on = marks[st.id] === s.k;
                return (
                  <label key={s.k} data-tip={s.label} className="relative inline-flex">
                    <input
                      type="radio"
                      name={`att-${st.id}`}
                      value={s.k}
                      checked={on}
                      onChange={() => set(st.id, s.k)}
                      aria-label={s.label}
                      className="peer absolute inset-0 m-0 cursor-pointer opacity-0"
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        "inline-flex size-8 items-center justify-center rounded-md border border-line-strong text-xs font-bold text-muted",
                        "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent",
                        on && s.on,
                      )}
                    >
                      {s.k}
                    </span>
                  </label>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
      <CardFooter>
        <Button
          variant="ghost"
          size="md"
          onClick={() => {
            setMarks(Object.fromEntries(students.map((s) => [s.id, "P" as const])));
            setSent(false);
          }}
        >
          Tous présents
        </Button>
        <Button
          size="md"
          onClick={() => {
            setSent(true);
            onSubmit?.(marks, counts);
          }}
        >
          Envoyer l&apos;appel
        </Button>
      </CardFooter>
    </article>
  );
}
