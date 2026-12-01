"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Spinner } from "./button";
import { Icon, type IconName } from "./icon";
import { cn } from "./lib/utils";

/*
  const { toast } = useToast();
  toast("Paiement enregistré");                                         // succès
  toast("Élève inscrit", { description: "Josué · 8e EB A" });           // titre + détail
  toast("Paiement refusé", { tone: "error", description: "M-Pesa a refusé la transaction." });
  toast("Paiement annulé", { action: { label: "Rétablir", onClick } });
  Ancienne écriture toujours acceptée : toast("…", { icon: "info" }).

  La barre arrondie sous le texte montre le temps restant ; elle s'arrête quand la souris est dessus.
*/

export type ToastTone = "success" | "info" | "warning" | "error" | "loading";

export interface ToastOptions {
  tone?: ToastTone;
  description?: React.ReactNode;
  action?: { label: string; onClick: () => void };
  /** En millisecondes. Infinity : reste jusqu'à la fermeture. */
  duration?: number;
  /** Ancienne option : "check" = success, "info" = info */
  icon?: "check" | "info";
}
interface Item extends ToastOptions {
  id: number;
  title: React.ReactNode;
}

const TONES: Record<ToastTone, { icon?: IconName; tile: string; bar: string }> = {
  success: { icon: "check", tile: "bg-ok-bg text-ok-ink", bar: "bg-ok" },
  info: { icon: "info", tile: "bg-info-bg text-info", bar: "bg-info" },
  warning: { icon: "alert", tile: "bg-warn-bg text-warn-ink", bar: "bg-warn" },
  error: { icon: "alert", tile: "bg-bad-bg text-bad-ink", bar: "bg-bad" },
  loading: { tile: "bg-accent-100 text-accent-700", bar: "bg-accent" },
};

const Ctx = createContext<{ toast: (title: React.ReactNode, o?: ToastOptions) => number; dismiss: (id: number) => void } | null>(null);

export function useToast() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useToast doit être utilisé dans <ToastProvider>.");
  return c;
}

export function ToastProvider({ children, max = 4 }: { children: React.ReactNode; max?: number }) {
  const [items, setItems] = useState<Item[]>([]);
  const [mounted, setMounted] = useState(false);
  const n = useRef(0);
  useEffect(() => setMounted(true), []);

  const dismiss = useCallback((id: number) => setItems((all) => all.filter((t) => t.id !== id)), []);
  const toast = useCallback(
    (title: React.ReactNode, o: ToastOptions = {}) => {
      const id = ++n.current;
      setItems((all) => [...all.slice(-(max - 1)), { id, title, ...o }]);
      return id;
    },
    [max],
  );

  return (
    <Ctx.Provider value={{ toast, dismiss }}>
      {children}
      {mounted &&
        createPortal(
          <ol
            aria-live="polite"
            aria-label="Notifications"
            className="pointer-events-none fixed bottom-4 right-4 z-[90] m-0 flex w-[min(380px,calc(100vw-32px))] list-none flex-col items-stretch gap-2.5 p-0 max-sm:bottom-3 max-sm:right-3 max-sm:w-[calc(100vw-24px)]"
          >
            {items.map((t) => (
              <ToastItem key={t.id} item={t} onDone={() => dismiss(t.id)} />
            ))}
          </ol>,
          document.body,
        )}
    </Ctx.Provider>
  );
}

function ToastItem({ item, onDone }: { item: Item; onDone: () => void }) {
  const tone: ToastTone = item.tone ?? (item.icon === "info" ? "info" : "success");
  const duration = item.duration ?? (tone === "loading" ? Infinity : tone === "error" ? 7000 : 4500);
  const [leaving, setLeaving] = useState(false);
  const bar = useRef<HTMLSpanElement>(null);
  const anim = useRef<Animation | null>(null);
  const done = useRef(onDone);
  done.current = onDone;

  const leave = useCallback(() => {
    setLeaving(true);
    window.setTimeout(() => done.current(), 180);
  }, []);

  // Compte à rebours visible : la barre se vide, puis la notification part
  useEffect(() => {
    if (!Number.isFinite(duration) || !bar.current) return;
    const a = bar.current.animate([{ width: "100%" }, { width: "0%" }], { duration, easing: "linear", fill: "forwards" });
    a.onfinish = leave;
    anim.current = a;
    return () => a.cancel();
  }, [duration, leave]);

  return (
    <li
      onMouseEnter={() => anim.current?.pause()}
      onMouseLeave={() => anim.current?.play()}
      onFocus={() => anim.current?.pause()}
      onBlur={() => anim.current?.play()}
      className={cn(
        "pointer-events-auto animate-toast-in transition-[opacity,transform] duration-200",
        leaving && "translate-x-3 opacity-0",
      )}
    >
      <ToastView
        tone={tone}
        title={item.title}
        description={item.description}
        action={item.action && { label: item.action.label, onClick: () => (item.action!.onClick(), leave()) }}
        onClose={leave}
        progress={Number.isFinite(duration) ? <span ref={bar} className={cn("block h-full rounded-full", TONES[tone].bar)} /> : undefined}
      />
    </li>
  );
}

/**
 * Rendu d'une notification. Utilisable seul (aperçu, état d'import…).
 * `children` = titre si `title` n'est pas donné.
 */
export function ToastView({
  tone: toneProp,
  icon,
  title,
  description,
  action,
  onClose,
  aside,
  progress,
  className,
  children,
}: {
  tone?: ToastTone;
  /** Ancienne option : "check" | "info" | "loading" */
  icon?: "check" | "info" | "loading";
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: { label: string; onClick: () => void };
  onClose?: () => void;
  /** Élément à droite (pourcentage…) */
  aside?: React.ReactNode;
  /** Contenu de la barre de temps (géré par le provider) */
  progress?: React.ReactNode;
  /** Ancienne option, ignorée : le style suit maintenant le thème */
  variant?: "inverse" | "card";
  className?: string;
  children?: React.ReactNode;
}) {
  const tone: ToastTone = toneProp ?? (icon === "loading" ? "loading" : icon === "info" ? "info" : "success");
  const t = TONES[tone];
  const head = title ?? children;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("relative overflow-hidden rounded-xl border border-line bg-card text-ink shadow-menu", className)}
    >
      <div className="flex items-start gap-3 pb-3.5 pl-3 pr-2.5 pt-3">
        <span className={cn("inline-flex size-8 flex-none items-center justify-center rounded-lg", t.tile)}>
          {tone === "loading" ? <Spinner tone="accent" className="size-4" /> : <Icon name={t.icon!} size={16} strokeWidth={2.2} />}
        </span>
        <div className="min-w-0 flex-1 pt-[5px]">
          <p className="m-0 text-sm font-semibold leading-[20px]">{head}</p>
          {description && <p className="m-0 mt-0.5 text-[13px] leading-[18px] text-muted">{description}</p>}
          {progress && (
            <span aria-hidden="true" className="mt-2.5 block h-1 overflow-hidden rounded-full bg-line-soft">
              {progress}
            </span>
          )}
          {action && (
            <button
              type="button"
              onClick={action.onClick}
              className="mt-2 inline-flex h-7 cursor-pointer items-center rounded-md border border-line-strong bg-card px-2.5 text-xs font-semibold text-ink hover:bg-head"
            >
              {action.label}
            </button>
          )}
        </div>
        {aside && <div className="flex-none self-center pr-1 text-sm font-semibold tabular-nums">{aside}</div>}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la notification"
            className="inline-flex size-7 flex-none cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-muted hover:bg-soft hover:text-ink"
          >
            <Icon name="x" size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
