"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Indicateur de navigation : fine barre de progression en haut de l'écran + page légèrement
 * estompée dès qu'on clique sur un lien interne, jusqu'à l'arrivée sur la nouvelle page.
 */
export function NavProgress() {
  const path = usePathname();
  const [state, setState] = useState<"idle" | "run" | "done">("idle");

  // Clic sur un lien interne → la barre démarre
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const href = a.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//")) return;
      const to = href.split(/[?#]/)[0] || "/";
      if (to === window.location.pathname) return;
      setState("run");
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // Nouvelle page affichée → la barre se termine
  useEffect(() => {
    setState((s) => (s === "run" ? "done" : s));
  }, [path]);

  useEffect(() => {
    if (state === "done") {
      const t = setTimeout(() => setState("idle"), 350);
      return () => clearTimeout(t);
    }
    if (state === "run") {
      const t = setTimeout(() => setState("idle"), 12_000); // sécurité
      return () => clearTimeout(t);
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.toggleAttribute("data-navigating", state === "run");
  }, [state]);

  if (state === "idle") return null;
  return (
    <>
      <style>{`@keyframes navbar-run{0%{width:0}15%{width:30%}50%{width:65%}100%{width:92%}}`}</style>
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px]">
        <div
          className="h-full rounded-r-full"
          style={{
            background: "var(--accent)",
            boxShadow: "0 0 8px var(--accent)",
            width: state === "done" ? "100%" : undefined,
            animation: state === "run" ? "navbar-run 10s cubic-bezier(.1,.6,.2,1) forwards" : undefined,
            opacity: state === "done" ? 0 : 1,
            transition: "width .2s ease-out, opacity .3s ease .15s",
          }}
        />
      </div>
    </>
  );
}
