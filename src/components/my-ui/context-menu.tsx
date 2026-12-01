"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Menu } from "./popover";
import { useTooltip } from "./tooltip";
import { cn } from "./lib/utils";

/*
  Menu au clic droit (ou appui long sur téléphone, ou Maj + F10 / touche Menu au clavier).
  <ContextMenu label="Actions sur l'élève" menu={(close) => <> <MenuItem …/> </>}>
    <div>…la ligne…</div>
  </ContextMenu>
  Réutilise Menu / MenuItem / MenuSeparator du kit.
*/

export function ContextMenu({
  label,
  menu,
  children,
  className,
  disabled,
}: {
  label: string;
  menu: (close: () => void) => React.ReactNode;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [host, setHost] = useState<Element | null>(null);
  const zone = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const press = useRef(0);
  const tip = useTooltip();

  const close = useCallback((focus = false) => {
    setPos(null);
    if (focus) zone.current?.focus();
  }, []);

  const openAt = (x: number, y: number) => {
    if (disabled) return;
    tip.hide();
    setHost(zone.current?.closest("dialog[open]") ?? document.body);
    setPos({ x, y });
  };

  // Reste dans l'écran
  useLayoutEffect(() => {
    const p = pop.current;
    if (!pos || !p) return;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const w = p.offsetWidth;
    const h = p.offsetHeight;
    p.style.left = `${Math.max(8, Math.min(pos.x, vw - w - 8))}px`;
    p.style.top = `${pos.y + h > vh - 8 ? Math.max(8, pos.y - h) : pos.y}px`;
  }, [pos, host]);

  useEffect(() => {
    if (!pos) return;
    const down = (e: PointerEvent) => {
      if (!pop.current?.contains(e.target as Node)) close();
    };
    const scroll = () => close();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close(true);
      }
    };
    document.addEventListener("pointerdown", down);
    window.addEventListener("scroll", scroll, true);
    window.addEventListener("resize", scroll);
    document.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("pointerdown", down);
      window.removeEventListener("scroll", scroll, true);
      window.removeEventListener("resize", scroll);
      document.removeEventListener("keydown", key, true);
    };
  }, [pos, close]);

  return (
    <>
      <div
        ref={zone}
        tabIndex={0}
        aria-haspopup="menu"
        onContextMenu={(e) => {
          if (disabled) return;
          e.preventDefault();
          openAt(e.clientX, e.clientY);
        }}
        onKeyDown={(e) => {
          if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) {
            e.preventDefault();
            const r = e.currentTarget.getBoundingClientRect();
            openAt(r.left + 16, r.top + r.height / 2);
          }
        }}
        // Appui long (tactile) : 550 ms
        onTouchStart={(e) => {
          const t = e.touches[0];
          press.current = window.setTimeout(() => openAt(t.clientX, t.clientY), 550);
        }}
        onTouchEnd={() => clearTimeout(press.current)}
        onTouchMove={() => clearTimeout(press.current)}
        className={cn("outline-none focus-visible:rounded-md focus-visible:shadow-[0_0_0_2px_var(--accent)]", className)}
      >
        {children}
      </div>
      {pos &&
        host &&
        createPortal(
          <div ref={pop} className="fixed left-0 top-0 z-[70] animate-pop-in" style={{ left: pos.x, top: pos.y }}>
            <Menu label={label} autoFocus className="shadow-menu">
              {menu(() => close(true))}
            </Menu>
          </div>,
          host,
        )}
    </>
  );
}
