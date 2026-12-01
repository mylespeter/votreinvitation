"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Appelle `handler` quand on clique ou touche en dehors des éléments donnés. */
export function useOutside(
  refs: Array<React.RefObject<HTMLElement | null>>,
  handler: () => void,
  active = true,
) {
  const cb = useRef(handler);
  cb.current = handler;
  useEffect(() => {
    if (!active) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (refs.some((r) => r.current?.contains(t))) return;
      cb.current();
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
}

/** Raccourci clavier global : useHotkey("mod+k", ouvrir). `mod` = Ctrl ou ⌘. */
export function useHotkey(combo: string, handler: (e: KeyboardEvent) => void) {
  const cb = useRef(handler);
  cb.current = handler;
  useEffect(() => {
    const parts = combo.toLowerCase().split("+");
    const key = parts.pop();
    const mod = parts.includes("mod");
    const shift = parts.includes("shift");
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== key) return;
      if (mod && !(e.ctrlKey || e.metaKey)) return;
      if (shift !== e.shiftKey) return;
      e.preventDefault();
      cb.current(e);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [combo]);
}

/** Valeur contrôlée ou interne, comme les champs natifs (value / defaultValue). */
export function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (v: T) => void) {
  const [inner, setInner] = useState<T>(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? (value as T) : inner;
  const set = useCallback(
    (v: T) => {
      if (!controlled) setInner(v);
      onChange?.(v);
    },
    [controlled, onChange],
  );
  return [current, set] as const;
}
