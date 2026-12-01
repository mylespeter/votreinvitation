"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/*
  Glisser-déposer léger, souris + doigt, sans bibliothèque.
  - Souris : le glisser commence après 4 px de mouvement.
  - Doigt : appui long (220 ms) pour ne pas bloquer le défilement de la page.
  - Les zones de dépôt sont des éléments avec data-drop="identifiant".
  - Le bord de l'écran fait défiler la page pendant le glisser.
  Le clavier est géré par chaque composant (voir Kanban, TimetableEditor).
*/

export interface DragState<T> {
  item: T;
  x: number;
  y: number;
  /** Décalage du pointeur dans l'élément saisi (pour l'aperçu flottant) */
  dx: number;
  dy: number;
  width: number;
  /** Zone survolée (valeur de data-drop) */
  over: string | null;
  /** Élément survolé portant data-drop */
  overEl: HTMLElement | null;
}

export function useDragDrop<T>({
  onDrop,
  onCancel,
  longPress = 220,
}: {
  onDrop: (item: T, target: string, el: HTMLElement, pointer: { x: number; y: number }) => void;
  onCancel?: (item: T) => void;
  longPress?: number;
}) {
  const [drag, setDrag] = useState<DragState<T> | null>(null);
  const live = useRef<DragState<T> | null>(null);
  const cb = useRef({ onDrop, onCancel });
  cb.current = { onDrop, onCancel };

  // Bloque le défilement au doigt pendant un glisser
  useEffect(() => {
    const stop = (e: TouchEvent) => {
      if (live.current) e.preventDefault();
    };
    window.addEventListener("touchmove", stop, { passive: false });
    return () => window.removeEventListener("touchmove", stop);
  }, []);

  const start = useCallback(
    (e: React.PointerEvent<HTMLElement>, item: T) => {
      if (e.button !== 0) return;
      const el = e.currentTarget;
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, select, [data-no-drag]")) return;
      const rect = el.getBoundingClientRect();
      const sx = e.clientX;
      const sy = e.clientY;
      const touch = e.pointerType !== "mouse";
      let started = false;
      let timer: number | undefined;

      const find = (x: number, y: number) => {
        const hit = (document.elementFromPoint(x, y) as HTMLElement | null)?.closest<HTMLElement>("[data-drop]") ?? null;
        return { over: hit?.dataset.drop ?? null, overEl: hit };
      };
      const begin = (x: number, y: number) => {
        started = true;
        const s: DragState<T> = { item, x, y, dx: sx - rect.left, dy: sy - rect.top, width: rect.width, ...find(x, y) };
        live.current = s;
        setDrag(s);
        document.documentElement.style.userSelect = "none";
        if (touch && navigator.vibrate) navigator.vibrate(10);
      };
      const move = (ev: PointerEvent) => {
        if (!started) {
          const far = Math.hypot(ev.clientX - sx, ev.clientY - sy);
          if (touch) {
            if (far > 8) end(); // l'utilisateur fait défiler
            return;
          }
          if (far < 4) return;
          begin(ev.clientX, ev.clientY);
        }
        const s = { ...(live.current as DragState<T>), x: ev.clientX, y: ev.clientY, ...find(ev.clientX, ev.clientY) };
        live.current = s;
        setDrag(s);
        // Bords de l'écran : défilement (plus large en haut, sous un en-tête collé)
        if (ev.clientY < 96) window.scrollBy(0, -14);
        else if (ev.clientY > window.innerHeight - 56) window.scrollBy(0, 14);
      };
      const up = (ev: PointerEvent) => {
        const s = live.current;
        end();
        if (!s) return;
        if (s.over && s.overEl) cb.current.onDrop(s.item, s.over, s.overEl, { x: ev.clientX, y: ev.clientY });
        else cb.current.onCancel?.(s.item);
      };
      const cancel = () => {
        const s = live.current;
        end();
        if (s) cb.current.onCancel?.(s.item);
      };
      const key = (ev: KeyboardEvent) => {
        if (ev.key === "Escape") cancel();
      };
      function end() {
        window.clearTimeout(timer);
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", cancel);
        window.removeEventListener("keydown", key);
        live.current = null;
        setDrag(null);
        document.documentElement.style.userSelect = "";
      }
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", cancel);
      window.addEventListener("keydown", key);
      if (touch) timer = window.setTimeout(() => begin(sx, sy), longPress);
    },
    [longPress],
  );

  return { drag, start };
}

/** Avant ou après l'élément survolé, selon la moitié où se trouve le pointeur. */
export function dropSide(el: HTMLElement, y: number): "before" | "after" {
  const r = el.getBoundingClientRect();
  return y < r.top + r.height / 2 ? "before" : "after";
}

/** Aperçu qui suit le pointeur pendant le glisser. */
export function DragGhost<T>({ drag, children }: { drag: DragState<T> | null; children: React.ReactNode }) {
  if (!drag || typeof document === "undefined") return null;
  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[120] rotate-[1.5deg] opacity-95 shadow-menu"
      style={{ width: drag.width, transform: `translate(${drag.x - drag.dx}px, ${drag.y - drag.dy}px) rotate(1.5deg)` }}
    >
      {children}
    </div>,
    document.body,
  );
}
