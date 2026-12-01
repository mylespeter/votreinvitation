"use client";

import { useEffect, useId, useState } from "react";
import { Button, IconButton } from "./button";
import { Icon, type IconName } from "./icon";
import { cn } from "./lib/utils";

/*
  Liste « premiers pas » pour une nouvelle école.
  Les étapes et leur état viennent de vos données (done: true quand c'est fait).
  La première étape non faite est ouverte ; les autres se déplient au clic.
*/

export interface OnboardingItem {
  id: string;
  label: string;
  description?: React.ReactNode;
  icon?: IconName;
  done?: boolean;
  /** Durée indicative : « 2 min » */
  duration?: string;
  /** Bouton d'action de l'étape */
  action?: { label: string; onClick?: () => void; href?: string };
}

export function OnboardingChecklist({
  title = "Premiers pas",
  description,
  items,
  onDismiss,
  doneTitle = "Votre école est prête",
  doneText = "Toutes les étapes sont faites. Vous pouvez masquer cette liste.",
  className,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  items: OnboardingItem[];
  /** Masquer la liste (bouton ×) */
  onDismiss?: () => void;
  doneTitle?: React.ReactNode;
  doneText?: React.ReactNode;
  className?: string;
}) {
  const uid = useId();
  const done = items.filter((i) => i.done).length;
  const total = items.length;
  const all = done === total;
  const firstTodo = items.find((i) => !i.done)?.id;
  const [open, setOpen] = useState<string | undefined>(firstTodo);
  // Quand une étape se termine, on ouvre la suivante
  useEffect(() => setOpen(firstTodo), [firstTodo]);

  const r = 20;
  const c = 2 * Math.PI * r;
  return (
    <section aria-labelledby={`${uid}-t`} className={cn("flex min-w-0 flex-col rounded-lg border border-line bg-card", className)}>
      <header className="flex items-center gap-4 p-4">
        <svg width="52" height="52" viewBox="0 0 52 52" role="img" aria-label={`${done} étape${done > 1 ? "s" : ""} sur ${total}`} className="flex-none -rotate-90">
          <circle cx="26" cy="26" r={r} fill="none" stroke="var(--line)" strokeWidth="5" />
          <circle cx="26" cy="26" r={r} fill="none" stroke={all ? "var(--ok)" : "var(--accent)"} strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - done / Math.max(1, total))} className="transition-[stroke-dashoffset] duration-500" />
          <text x="26" y="26" transform="rotate(90 26 26)" textAnchor="middle" dominantBaseline="central" className="fill-ink text-[12px] font-semibold">
            {done}/{total}
          </text>
        </svg>
        <div className="min-w-0 flex-1">
          <h2 id={`${uid}-t`} className="text-[15px] font-semibold">
            {all ? doneTitle : title}
          </h2>
          <p className="mt-0.5 text-[13px] text-muted">{all ? doneText : description ?? `${total - done} étape${total - done > 1 ? "s" : ""} pour bien démarrer.`}</p>
        </div>
        {onDismiss && <IconButton icon="x" label="Masquer les premiers pas" onClick={onDismiss} />}
      </header>
      <ol className="m-0 list-none border-t border-line-soft p-0">
        {items.map((it, n) => {
          const isOpen = open === it.id;
          return (
            <li key={it.id} className="border-b border-line-soft last:border-b-0">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`${uid}-${it.id}`}
                onClick={() => setOpen(isOpen ? undefined : it.id)}
                className="flex w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-4 py-3 text-left hover:bg-head"
              >
                <span
                  className={cn(
                    "inline-flex size-6 flex-none items-center justify-center rounded-full text-xs font-semibold",
                    it.done ? "bg-ok text-white" : it.id === firstTodo ? "bg-accent-100 text-accent-700 shadow-[inset_0_0_0_1.5px_var(--accent)]" : "border border-dashed border-line-strong text-muted",
                  )}
                >
                  {it.done ? <Icon name="check" size={14} strokeWidth={2.6} label="Fait" /> : n + 1}
                </span>
                <span className={cn("min-w-0 flex-1 text-sm font-medium", it.done ? "text-muted line-through decoration-line-strong" : "text-ink")}>{it.label}</span>
                {it.duration && !it.done && <span className="flex-none text-xs text-muted max-sm:hidden">{it.duration}</span>}
                <Icon name="down" size={16} className={cn("flex-none text-muted transition-transform", isOpen && "rotate-180")} />
              </button>
              <div id={`${uid}-${it.id}`} hidden={!isOpen} className="pb-4 pl-[52px] pr-4">
                {it.description && <p className="m-0 text-[13px] leading-5 text-muted">{it.description}</p>}
                {it.action && !it.done && (
                  <div className="mt-3">
                    {it.action.href ? (
                      <a href={it.action.href} className="inline-flex h-9 items-center gap-1.5 rounded-md bg-accent px-3.5 text-[13px] font-semibold text-on-accent no-underline hover:bg-accent-600">
                        {it.action.label} <Icon name="right" size={15} />
                      </a>
                    ) : (
                      <Button size="sm" iconRight="right" onClick={it.action.onClick}>
                        {it.action.label}
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
