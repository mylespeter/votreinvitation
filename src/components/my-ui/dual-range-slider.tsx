"use client";

import { useId, useRef } from "react";
import { useControllable } from "./lib/hooks";
import { cn, safeId } from "./lib/utils";

/*
  Curseur à deux poignées : fourchette de montants, de notes, d'âges…
  Souris / doigt : on peut aussi cliquer sur la piste (la poignée la plus proche s'y rend).
  Clavier sur chaque poignée : ← → (un pas), Page ↑ ↓ (dix pas), Début / Fin.
*/

export function DualRangeSlider({
  value,
  defaultValue = [0, 100],
  onChange,
  min = 0,
  max = 100,
  step = 1,
  minGap = 0,
  format = (v: number) => String(v),
  labels = ["Minimum", "Maximum"],
  showValues = true,
  marks,
  className,
}: {
  value?: [number, number];
  defaultValue?: [number, number];
  onChange?: (v: [number, number]) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Écart minimum entre les deux poignées */
  minGap?: number;
  format?: (v: number) => string;
  /** Noms lus par les lecteurs d'écran */
  labels?: [string, string];
  showValues?: boolean;
  /** Repères sous la piste : [0, 10, 20] */
  marks?: number[];
  className?: string;
}) {
  const [v, setV] = useControllable<[number, number]>(value, defaultValue, onChange);
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<0 | 1 | null>(null);
  const uid = safeId(useId());

  const pct = (n: number) => ((n - min) / (max - min || 1)) * 100;
  const snap = (n: number) => Math.round((n - min) / step) * step + min;
  const clampAt = (i: 0 | 1, n: number): [number, number] => {
    const s = Math.max(min, Math.min(max, snap(n)));
    return i === 0 ? [Math.min(s, v[1] - minGap), v[1]] : [v[0], Math.max(s, v[0] + minGap)];
  };
  const fromPointer = (clientX: number) => {
    const r = track.current!.getBoundingClientRect();
    return min + ((clientX - r.left) / r.width) * (max - min);
  };

  const onDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const n = fromPointer(e.clientX);
    const i: 0 | 1 = Math.abs(n - v[0]) <= Math.abs(n - v[1]) ? (n > v[1] ? 1 : 0) : 1;
    drag.current = i;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setV(clampAt(i, n));
    (track.current?.querySelectorAll<HTMLElement>("[role=slider]")[i])?.focus();
  };
  const onMove = (e: React.PointerEvent) => {
    if (drag.current === null) return;
    setV(clampAt(drag.current, fromPointer(e.clientX)));
  };
  const onUp = () => (drag.current = null);

  const onKey = (i: 0 | 1) => (e: React.KeyboardEvent) => {
    const big = Math.max(step, ((max - min) / 10 / step) * step);
    const d: Record<string, number> = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: big, PageDown: -big };
    if (e.key in d) {
      e.preventDefault();
      setV(clampAt(i, v[i] + d[e.key]));
    } else if (e.key === "Home") {
      e.preventDefault();
      setV(clampAt(i, i === 0 ? min : v[0] + minGap));
    } else if (e.key === "End") {
      e.preventDefault();
      setV(clampAt(i, i === 1 ? max : v[1] - minGap));
    }
  };

  return (
    <div className={cn("flex flex-col gap-2 font-normal", className)}>
      {showValues && (
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="rounded-md border border-line bg-head px-2 py-0.5 font-semibold tabular-nums" id={`${uid}-a`}>
            {format(v[0])}
          </span>
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
          <span className="rounded-md border border-line bg-head px-2 py-0.5 font-semibold tabular-nums" id={`${uid}-b`}>
            {format(v[1])}
          </span>
        </div>
      )}
      <div
        ref={track}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className="relative h-6 cursor-pointer touch-none select-none"
      >
        <span className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-line" />
        <span className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-accent" style={{ left: `${pct(v[0])}%`, right: `${100 - pct(v[1])}%` }} />
        {([0, 1] as const).map((i) => (
          <span
            key={i}
            role="slider"
            tabIndex={0}
            aria-label={labels[i]}
            aria-valuemin={i === 0 ? min : v[0] + minGap}
            aria-valuemax={i === 0 ? v[1] - minGap : max}
            aria-valuenow={v[i]}
            aria-valuetext={format(v[i])}
            onKeyDown={onKey(i)}
            style={{ left: `${pct(v[i])}%`, zIndex: i === 0 && v[0] > max - (max - min) / 10 ? 2 : 1 }}
            className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent bg-card shadow-[0_1px_3px_rgb(0_0_0/.2)] outline-none focus-visible:shadow-[0_0_0_4px_var(--accent-200)] active:scale-110"
          />
        ))}
      </div>
      {marks && (
        <div className="relative h-4 text-[11px] text-muted" aria-hidden="true">
          {marks.map((m) => (
            <span key={m} className="absolute -translate-x-1/2 tabular-nums" style={{ left: `${pct(m)}%` }}>
              {format(m)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
