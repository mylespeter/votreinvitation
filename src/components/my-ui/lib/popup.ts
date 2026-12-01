"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";

/*
  Popup accroché à un élément (liste, calendrier, carte d'aperçu…) :
  - position: fixed, sous l'élément, ou au-dessus s'il manque de place ;
  - reste dans l'écran, suit le défilement ;
  - se place dans la fenêtre <dialog> ouverte s'il y en a une (sinon il passerait dessous) ;
  - se ferme au clic à l'extérieur.
*/
export function useAnchoredPopup({
  open,
  anchorRef,
  popRef,
  onClose,
  gap = 4,
  matchWidth = true,
  align = "start",
  closeOnOutside = true,
}: {
  open: boolean;
  anchorRef: React.RefObject<HTMLElement | null>;
  popRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  gap?: number;
  matchWidth?: boolean;
  align?: "start" | "center" | "end";
  closeOnOutside?: boolean;
}) {
  const [host, setHost] = useState<Element | null>(null);
  const [up, setUp] = useState(false);

  useLayoutEffect(() => {
    if (open) setHost(anchorRef.current?.closest("dialog[open]") ?? document.body);
  }, [open, anchorRef]);

  const place = useCallback(() => {
    const a = anchorRef.current;
    const p = popRef.current;
    if (!a || !p) return;
    const r = a.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const m = 8;
    if (matchWidth) p.style.minWidth = `${r.width}px`;
    p.style.maxWidth = `${vw - 2 * m}px`;
    p.style.left = "0px";
    p.style.top = "0px";
    const h = p.offsetHeight;
    const w = p.offsetWidth;
    const below = vh - r.bottom - gap - m;
    const above = r.top - gap - m;
    const goUp = h > below && above > below;
    let left = align === "end" ? r.right - w : align === "center" ? r.left + r.width / 2 - w / 2 : r.left;
    left = Math.max(m, Math.min(left, vw - w - m));
    p.style.left = `${left}px`;
    p.style.top = `${goUp ? Math.max(m, r.top - gap - h) : r.bottom + gap}px`;
    setUp(goUp);
  }, [anchorRef, popRef, gap, matchWidth, align]);

  useLayoutEffect(() => {
    if (open && host) place();
  }, [open, host, place]);

  useEffect(() => {
    if (!open) return;
    const onScroll = (e: Event) => {
      if (popRef.current?.contains(e.target as Node)) return;
      place();
    };
    const onDown = (e: PointerEvent) => {
      if (!closeOnOutside) return;
      const t = e.target as Node;
      if (anchorRef.current?.contains(t) || popRef.current?.contains(t)) return;
      onClose();
    };
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", place);
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", place);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, place, onClose, anchorRef, popRef, closeOnOutside]);

  return { host, up, place };
}

/** Classes communes des popups du kit. */
export const popupClass =
  "fixed left-0 top-0 z-[60] rounded-[10px] border border-line bg-card text-[13px] font-normal text-ink shadow-menu";
