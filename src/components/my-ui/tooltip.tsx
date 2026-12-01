"use client";

import { createContext, useContext, useEffect, useMemo, useRef } from "react";
import { cn } from "./lib/utils";

/*
  Info-bulles globales, posées une seule fois dans le layout :
  - tout élément avec data-tip="…" en a une (survol après 300 ms, ou focus clavier) ;
    data-tip-pos="bottom" | "right" pour changer de côté ;
  - tout <Truncate> (classe .ui-trunc) dont le texte est coupé montre le texte
    complet au survol, ou au toucher sur mobile.
  L'info-bulle se place dans la fenêtre <dialog> ouverte quand il y en a une,
  pour ne jamais passer derrière.
*/

interface TipApi {
  show: (el: HTMLElement, text: string, now?: boolean) => void;
  hide: () => void;
}
const TipCtx = createContext<TipApi>({ show: () => {}, hide: () => {} });
export const useTooltip = () => useContext(TipCtx);

function isTrunc(el: Element) {
  return el.scrollWidth > el.clientWidth + 1;
}

export function TooltipProvider({ children }: { children: React.ReactNode }) {
  const tipRef = useRef<HTMLDivElement | null>(null);
  const timer = useRef(0);
  const auto = useRef(0);
  const cand = useRef<HTMLElement | null>(null);

  const api = useMemo<TipApi>(() => {
    const hide = () => {
      clearTimeout(timer.current);
      clearTimeout(auto.current);
      tipRef.current?.removeAttribute("data-show");
      cand.current = null;
    };
    const show = (el: HTMLElement, text: string, now?: boolean) => {
      hide();
      cand.current = el;
      timer.current = window.setTimeout(() => {
        const tt = tipRef.current;
        if (!tt || !el.isConnected) return;
        const host = el.closest("dialog[open]") || document.body;
        if (tt.parentNode !== host) host.appendChild(tt);
        tt.textContent = text;
        tt.removeAttribute("data-below");
        tt.removeAttribute("data-side");
        tt.style.left = "0px";
        tt.style.top = "0px";
        const r = el.getBoundingClientRect();
        const w = tt.offsetWidth;
        const h = tt.offsetHeight;
        const gap = 8;
        const pos = el.getAttribute("data-tip-pos");
        let x: number;
        let y: number;
        if (pos === "right" && r.right + gap + w < innerWidth - 8) {
          x = r.right + gap;
          y = r.top + r.height / 2 - h / 2;
          tt.setAttribute("data-side", "");
        } else {
          y = r.top - h - gap;
          if (pos === "bottom" || y < 8) {
            y = r.bottom + gap;
            tt.setAttribute("data-below", "");
          }
          x = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8));
          tt.style.setProperty("--ax", `${r.left + r.width / 2 - x}px`);
        }
        tt.style.left = `${x}px`;
        tt.style.top = `${y}px`;
        void tt.offsetWidth;
        tt.setAttribute("data-show", "");
      }, now ? 0 : 300);
    };
    return { show, hide };
  }, []);

  useEffect(() => {
    // L'info-bulle est créée hors de React : elle peut changer de parent (dialog ↔ body)
    const tt = document.createElement("div");
    tt.className = "ui-tip";
    tt.setAttribute("role", "tooltip");
    document.body.appendChild(tt);
    tipRef.current = tt;

    const target = (node: EventTarget | null): HTMLElement | null => {
      const n = node as HTMLElement | null;
      if (!n || !n.closest) return null;
      const t = n.closest<HTMLElement>(".ui-trunc");
      if (t && isTrunc(t)) return t;
      return n.closest<HTMLElement>("[data-tip]");
    };
    const text = (el: HTMLElement) =>
      el.classList.contains("ui-trunc") && isTrunc(el) ? (el.textContent || "").trim() : el.getAttribute("data-tip");

    const over = (e: MouseEvent) => {
      const el = target(e.target);
      if (el === cand.current) return;
      if (!el) return api.hide();
      const t = text(el);
      if (t) api.show(el, t);
      else api.hide();
    };
    const out = (e: MouseEvent) => {
      if (!e.relatedTarget) api.hide();
    };
    const focusIn = (e: FocusEvent) => {
      const el = e.target as HTMLElement;
      if (el?.hasAttribute?.("data-tip") && el.matches(":focus-visible")) api.show(el, el.getAttribute("data-tip") || "", true);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") api.hide();
    };
    const click = (e: MouseEvent) => {
      const t = (e.target as HTMLElement)?.closest?.<HTMLElement>(".ui-trunc");
      if (t && isTrunc(t)) {
        api.show(t, (t.textContent || "").trim(), true);
        auto.current = window.setTimeout(api.hide, 2500);
      }
    };
    document.addEventListener("mouseover", over);
    document.addEventListener("mouseout", out);
    document.addEventListener("focusin", focusIn);
    document.addEventListener("focusout", api.hide);
    document.addEventListener("keydown", key);
    document.addEventListener("click", click);
    window.addEventListener("scroll", api.hide, true);
    window.addEventListener("resize", api.hide);
    return () => {
      document.removeEventListener("mouseover", over);
      document.removeEventListener("mouseout", out);
      document.removeEventListener("focusin", focusIn);
      document.removeEventListener("focusout", api.hide);
      document.removeEventListener("keydown", key);
      document.removeEventListener("click", click);
      window.removeEventListener("scroll", api.hide, true);
      window.removeEventListener("resize", api.hide);
      api.hide();
      tt.remove();
      tipRef.current = null;
    };
  }, [api]);

  return <TipCtx.Provider value={api}>{children}</TipCtx.Provider>;
}

/** Texte coupé avec « … ». Le texte complet apparaît en info-bulle. */
export function Truncate({
  as: Tag = "span",
  className,
  children,
  ...rest
}: { as?: "span" | "b" | "small" | "div" | "p" | "strong" } & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={cn("ui-trunc", className)} {...rest}>
      {children}
    </Tag>
  );
}
