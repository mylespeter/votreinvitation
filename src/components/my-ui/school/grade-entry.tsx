"use client";

import { useState } from "react";
import { cn } from "../lib/utils";

export interface GradeColumn {
  key: string;
  label: string;
  /** Nom long pour les lecteurs d'écran : « Interrogation » */
  longLabel?: string;
  max: number;
}
export interface GradeRow {
  id: string;
  name: string;
  scores: Array<number | null>;
}

const f1 = (n: number) => (Math.round(n * 10) / 10).toLocaleString("fr-FR");

/** Lit « 8,5 » ; null si vide, NaN si invalide ou au-dessus du maximum. */
export function parseGrade(raw: string, max: number): number | null {
  const v = raw.trim().replace(",", ".");
  if (v === "") return null;
  const n = Number(v);
  return Number.isNaN(n) || n < 0 || n > max ? NaN : n;
}

/**
 * Saisie des cotes : total et moyennes calculés en direct.
 * Une cote au-dessus du maximum est refusée ; un total sous la moitié s'affiche en rouge.
 */
export function GradeEntry({
  columns,
  rows,
  onChange,
  className,
}: {
  columns: GradeColumn[];
  rows: GradeRow[];
  onChange?: (rows: GradeRow[]) => void;
  className?: string;
}) {
  const [text, setText] = useState<string[][]>(() => rows.map((r) => r.scores.map((s) => (s == null ? "" : String(s).replace(".", ",")))));
  const maxTotal = columns.reduce((s, c) => s + c.max, 0);

  const parsed = text.map((r) => r.map((t, k) => parseGrade(t, columns[k].max)));
  const totals = parsed.map((r) => (r.every((v) => v !== null && !Number.isNaN(v)) ? r.reduce<number>((s, v) => s + (v as number), 0) : null));
  const avg = (vals: Array<number | null>) => {
    const ok = vals.filter((v): v is number => v !== null && !Number.isNaN(v));
    return ok.length ? f1(ok.reduce((s, v) => s + v, 0) / ok.length) : "—";
  };

  const edit = (i: number, k: number, v: string) => {
    const next = text.map((r) => [...r]);
    next[i][k] = v;
    setText(next);
    onChange?.(
      rows.map((r, ri) => ({
        ...r,
        scores: next[ri].map((t, ki) => {
          const g = parseGrade(t, columns[ki].max);
          return g === null || Number.isNaN(g) ? null : g;
        }),
      })),
    );
  };

  return (
    <div className={cn("ui-grades", className)}>
      <table className="w-full table-fixed border-collapse text-[13px]">
        <thead>
          <tr>
            <th scope="col" className="border-b border-line px-1 py-1.5 text-left text-xs font-medium text-muted">
              Élève
            </th>
            {columns.map((c) => (
              <th key={c.key} scope="col" className="ui-gc w-[60px] border-b border-line px-1 py-1.5 text-center text-xs font-medium text-muted">
                {c.label}
                <small className="block text-[11px] text-faint">/{c.max}</small>
              </th>
            ))}
            <th scope="col" className="ui-gt w-16 border-b border-line px-1 py-1.5 text-center text-xs font-medium text-muted">
              Total
              <small className="block text-[11px] text-faint">/{maxTotal}</small>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id}>
              <th scope="row" className="border-b border-line-soft px-1 py-1.5 text-left font-medium">
                <span className="ui-trunc">{r.name}</span>
              </th>
              {columns.map((c, k) => {
                const bad = Number.isNaN(parsed[i][k] as number);
                return (
                  <td key={c.key} className="border-b border-line-soft px-1 py-1.5 text-center">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={text[i][k]}
                      onChange={(e) => edit(i, k, e.target.value)}
                      aria-label={`${c.longLabel ?? c.label} de ${r.name}, sur ${c.max}`}
                      aria-invalid={bad || undefined}
                      className={cn(
                        "h-8 w-full max-w-[52px] rounded-sm border border-line-strong bg-card px-1 text-center text-sm tabular-nums text-ink outline-none",
                        "focus:border-accent focus:shadow-[0_0_0_3px_var(--accent-200)]",
                        bad && "border-danger bg-bad-bg",
                      )}
                    />
                  </td>
                );
              })}
              <td
                className={cn(
                  "border-b border-line-soft px-1 py-1.5 text-center font-bold tabular-nums",
                  totals[i] !== null && totals[i]! < maxTotal / 2 && "text-bad-ink",
                )}
              >
                {totals[i] === null ? "—" : f1(totals[i]!)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="bg-head text-xs font-semibold tabular-nums text-ink-2">
            <th scope="row" className="px-1 py-2 text-left">
              Moyenne
            </th>
            {columns.map((c, k) => (
              <td key={c.key} className="px-1 py-2 text-center">
                {avg(parsed.map((r) => r[k]))}
              </td>
            ))}
            <td className="px-1 py-2 text-center">{avg(totals)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
