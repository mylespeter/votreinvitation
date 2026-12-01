"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "./lib/utils";

/*
  Zone de défilement : barre fine aux couleurs du thème, et une ombre douce
  en haut / en bas tant qu'il reste du contenu à faire défiler.
  <ScrollArea maxHeight={240}> … </ScrollArea>
*/

export const scrollbarClass =
  "[scrollbar-width:thin] [scrollbar-color:var(--line-strong)_transparent] " +
  "[&::-webkit-scrollbar]:size-2 [&::-webkit-scrollbar-track]:bg-transparent " +
  "[&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-line-strong hover:[&::-webkit-scrollbar-thumb]:bg-faint";

export function ScrollArea({
  maxHeight,
  horizontal = false,
  className,
  innerClassName,
  label,
  children,
}: {
  /** Hauteur max en px (ou "50vh") ; sans elle, la zone prend la hauteur de son parent */
  maxHeight?: number | string;
  horizontal?: boolean;
  className?: string;
  innerClassName?: string;
  /** Nom de la zone pour les lecteurs d'écran (la rend focusable au clavier) */
  label?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: false, end: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      if (horizontal) setEdge({ start: el.scrollLeft > 2, end: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });
      else setEdge({ start: el.scrollTop > 2, end: el.scrollTop + el.clientHeight < el.scrollHeight - 2 });
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [horizontal]);

  const fade = "pointer-events-none absolute z-[1] transition-opacity duration-150";
  return (
    <div className={cn("relative min-h-0 min-w-0", className)}>
      <div
        ref={ref}
        tabIndex={label ? 0 : undefined}
        role={label ? "region" : undefined}
        aria-label={label}
        style={{ maxHeight }}
        className={cn(
          "h-full outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--accent)]",
          horizontal ? "overflow-x-auto overflow-y-hidden" : "overflow-y-auto overflow-x-hidden",
          "overscroll-contain",
          scrollbarClass,
          innerClassName,
        )}
      >
        <div className={horizontal ? "w-max min-w-full" : undefined}>{children}</div>
      </div>
      {horizontal ? (
        <>
          <span className={cn(fade, "inset-y-0 left-0 w-6 bg-gradient-to-r from-card to-transparent", edge.start ? "opacity-100" : "opacity-0")} />
          <span className={cn(fade, "inset-y-0 right-0 w-6 bg-gradient-to-l from-card to-transparent", edge.end ? "opacity-100" : "opacity-0")} />
        </>
      ) : (
        <>
          <span className={cn(fade, "inset-x-0 top-0 h-6 bg-gradient-to-b from-card to-transparent", edge.start ? "opacity-100" : "opacity-0")} />
          <span className={cn(fade, "inset-x-0 bottom-0 h-6 bg-gradient-to-t from-card to-transparent", edge.end ? "opacity-100" : "opacity-0")} />
        </>
      )}
    </div>
  );
}

/** Séparateur horizontal ou vertical, avec un texte au milieu si besoin (« ou », « Aujourd'hui »). */
export function Separator({
  orientation = "horizontal",
  label,
  className,
}: {
  orientation?: "horizontal" | "vertical";
  label?: React.ReactNode;
  className?: string;
}) {
  if (orientation === "vertical") {
    return <span role="separator" aria-orientation="vertical" className={cn("inline-block w-px self-stretch bg-line", className)} />;
  }
  if (!label) return <hr role="separator" className={cn("m-0 h-px border-0 bg-line", className)} />;
  return (
    <div role="separator" className={cn("flex items-center gap-3 text-xs font-medium text-muted", className)}>
      <span className="h-px flex-1 bg-line" />
      {label}
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}
