"use client";

import { forwardRef, useCallback } from "react";
import { Button, type ButtonProps } from "./button";
import { cn } from "./lib/utils";

/*
  Impression d'un seul élément de la page (bulletin, reçu, carte d'élève…).
  Tout le reste est masqué le temps de l'impression, puis remis en place.
  Les règles @media print sont dans styles.css :
  - le thème sombre est ignoré à l'impression (papier blanc, texte noir) ;
  - classes utiles : ui-no-print, ui-print-only, ui-page-break, ui-avoid-break.
*/

export interface PrintOptions {
  /** Titre du document (sert de nom de fichier pour « Enregistrer en PDF ») */
  title?: string;
  /** Format de page : "A4" (défaut), "A5", "A4 landscape", "85.6mm 54mm"… */
  page?: string;
  /** Marges de la page, ex. "12mm" */
  margin?: string;
}

/** Imprime uniquement `el`. */
export function printElement(el: HTMLElement, { title, page = "A4", margin = "12mm" }: PrintOptions = {}) {
  const marked: Element[] = [];
  let node: HTMLElement = el;
  while (node.parentElement) {
    const parent: HTMLElement = node.parentElement;
    for (const sib of Array.from(parent.children)) {
      if (sib !== node && !(sib instanceof HTMLScriptElement) && !(sib instanceof HTMLStyleElement)) {
        sib.setAttribute("data-print-hide", "");
        marked.push(sib);
      }
    }
    if (parent === document.body) break;
    parent.setAttribute("data-print-path", "");
    marked.push(parent);
    node = parent;
  }
  el.setAttribute("data-print-target", "");
  const style = document.createElement("style");
  style.textContent = `@page { size: ${page}; margin: ${margin}; }`;
  document.head.appendChild(style);
  const prevTitle = document.title;
  if (title) document.title = title;

  let done = false;
  const cleanup = () => {
    if (done) return;
    done = true;
    for (const m of marked) {
      m.removeAttribute("data-print-hide");
      m.removeAttribute("data-print-path");
    }
    el.removeAttribute("data-print-target");
    style.remove();
    document.title = prevTitle;
    window.removeEventListener("afterprint", cleanup);
  };
  window.addEventListener("afterprint", cleanup);
  window.print();
}

/** Hook : const print = usePrint(); print(ref.current, { title }) */
export function usePrint() {
  return useCallback((el: HTMLElement | null | undefined, opts?: PrintOptions) => {
    if (el) printElement(el, opts);
  }, []);
}

/** Bouton « Imprimer » relié à un élément. */
export function PrintButton({
  target,
  title,
  page,
  margin,
  children = "Imprimer",
  ...rest
}: Omit<ButtonProps, "onClick"> & { target: React.RefObject<HTMLElement | null> } & PrintOptions) {
  return (
    <Button variant="secondary" icon="print" {...rest} onClick={() => target.current && printElement(target.current, { title, page, margin })}>
      {children}
    </Button>
  );
}

/** Feuille de document : aspect papier à l'écran, pleine page à l'impression. */
export const PaperSheet = forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { size?: "A4" | "A5"; scroll?: boolean }
>(function PaperSheet({ size = "A4", scroll = true, className, children, ...rest }, ref) {
  const sheet = (
    <div
      ref={ref}
      {...rest}
      className={cn(
        "ui-doc mx-auto bg-white text-[#111827] shadow-[0_1px_3px_rgb(0_0_0/.12),0_8px_24px_rgb(0_0_0/.08)]",
        size === "A4" ? "w-[210mm] min-h-[297mm] p-[12mm]" : "w-[148mm] min-h-[210mm] p-[10mm]",
        className,
      )}
    >
      {children}
    </div>
  );
  if (!scroll) return sheet;
  return <div className="ui-doc-scroll -mx-1 overflow-x-auto rounded-lg bg-soft p-4 max-sm:p-2">{sheet}</div>;
});
