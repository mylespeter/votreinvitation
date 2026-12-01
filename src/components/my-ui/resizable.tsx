"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "./lib/utils";

/*
  Deux panneaux séparés par une poignée que l'on fait glisser.
  Clavier sur la poignée : flèches (2 %), Début / Fin (min / max), Entrée (taille de départ).
  Double-clic sur la poignée : taille de départ. `storageKey` garde la taille dans le navigateur.
  <Resizable first={<Liste/>} second={<Détail/>} defaultSize={35} min={20} max={60} />
*/

export function Resizable({
  first,
  second,
  direction = "horizontal",
  defaultSize = 50,
  min = 15,
  max = 85,
  storageKey,
  label = "Redimensionner les panneaux",
  className,
}: {
  first: React.ReactNode;
  second: React.ReactNode;
  direction?: "horizontal" | "vertical";
  /** Taille du premier panneau en % */
  defaultSize?: number;
  min?: number;
  max?: number;
  storageKey?: string;
  label?: string;
  className?: string;
}) {
  const [size, setSize] = useState(defaultSize);
  const [dragging, setDragging] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const h = direction === "horizontal";
  const clamp = (n: number) => Math.max(min, Math.min(max, n));

  useEffect(() => {
    if (!storageKey) return;
    try {
      const s = Number(localStorage.getItem(storageKey));
      if (s) setSize(clamp(s));
    } catch {
      /* stockage indisponible */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const save = (n: number) => {
    setSize(n);
    if (storageKey)
      try {
        localStorage.setItem(storageKey, String(Math.round(n * 10) / 10));
      } catch {
        /* rien */
      }
  };

  const fromPointer = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return clamp(h ? ((e.clientX - r.left) / r.width) * 100 : ((e.clientY - r.top) / r.height) * 100);
  };

  return (
    <div ref={box} className={cn("flex min-h-0 min-w-0 overflow-hidden", h ? "flex-row" : "flex-col", dragging && "select-none", className)}>
      <div className="min-h-0 min-w-0 overflow-auto" style={{ flexBasis: `${size}%`, flexGrow: 0, flexShrink: 0 }}>
        {first}
      </div>
      <div
        role="separator"
        tabIndex={0}
        aria-label={label}
        aria-orientation={h ? "vertical" : "horizontal"}
        aria-valuenow={Math.round(size)}
        aria-valuemin={min}
        aria-valuemax={max}
        data-tip={label}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
        }}
        onPointerMove={(e) => dragging && setSize(fromPointer(e))}
        onPointerUp={(e) => {
          if (!dragging) return;
          setDragging(false);
          save(fromPointer(e));
        }}
        onDoubleClick={() => save(defaultSize)}
        onKeyDown={(e) => {
          const fwd = h ? "ArrowRight" : "ArrowDown";
          const back = h ? "ArrowLeft" : "ArrowUp";
          let n: number | null = null;
          if (e.key === fwd) n = clamp(size + 2);
          else if (e.key === back) n = clamp(size - 2);
          else if (e.key === "Home") n = min;
          else if (e.key === "End") n = max;
          else if (e.key === "Enter") n = defaultSize;
          if (n === null) return;
          e.preventDefault();
          save(n);
        }}
        className={cn(
          "group relative flex flex-none touch-none items-center justify-center bg-line outline-none transition-colors",
          h ? "w-px cursor-col-resize" : "h-px cursor-row-resize",
          "hover:bg-accent focus-visible:bg-accent",
          dragging && "bg-accent",
        )}
      >
        {/* zone de prise plus large que le trait */}
        <span className={cn("absolute", h ? "inset-y-0 -left-1.5 -right-1.5" : "inset-x-0 -bottom-1.5 -top-1.5")} />
        <span
          className={cn(
            "relative z-[1] flex items-center justify-center gap-[3px] rounded-full border border-line bg-card shadow-[0_1px_2px_rgb(0_0_0/.08)] group-hover:border-accent group-focus-visible:border-accent",
            h ? "h-8 w-3.5 flex-col" : "h-3.5 w-8",
          )}
        >
          {[0, 1, 2].map((i) => (
            <i key={i} className="size-[3px] rounded-full bg-faint group-hover:bg-accent" />
          ))}
        </span>
      </div>
      <div className="min-h-0 min-w-0 flex-1 overflow-auto">{second}</div>
    </div>
  );
}
