"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "./button";
import { Icon } from "./icon";
import { cn } from "./lib/utils";

/*
  Formulaire en plusieurs étapes qui fonctionne vraiment :
  - « Suivant » valide l'étape (validate) avant d'avancer ; Entrée = Suivant ;
  - on peut revenir sur une étape déjà faite en cliquant dessus ;
  - les valeurs restent (elles vivent dans votre état, pas dans le Wizard) ;
  - le focus va sur le titre de l'étape à chaque changement (lecteurs d'écran).

  <Wizard
    steps={[
      { id: "eleve", label: "Élève", validate: () => checkEleve(), content: <ChampsEleve/> },
      { id: "parent", label: "Parent", optional: true, content: … },
      { id: "recap", label: "Vérification", content: <Recap/> },
    ]}
    finishLabel="Inscrire l'élève"
    onFinish={async () => { await api.inscrire(values); }}
  />
*/

export interface WizardStep {
  id: string;
  label: string;
  description?: React.ReactNode;
  /** true pour avancer ; false pour rester (affichez vos erreurs dans les champs) */
  validate?: () => boolean | Promise<boolean>;
  /** Montre « Facultatif » sous le nom de l'étape */
  optional?: boolean;
  content: React.ReactNode;
}

export function Wizard({
  steps,
  onFinish,
  finishLabel = "Terminer",
  nextLabel = "Suivant",
  backLabel = "Précédent",
  step: controlled,
  onStepChange,
  done,
  className,
}: {
  steps: WizardStep[];
  /** Après la dernière étape. Lancez une erreur (throw) pour rester sur l'étape. */
  onFinish: () => void | Promise<void>;
  finishLabel?: string;
  nextLabel?: string;
  backLabel?: string;
  /** Étape affichée (si vous la pilotez) */
  step?: number;
  onStepChange?: (i: number) => void;
  /** Écran affiché une fois terminé */
  done?: React.ReactNode;
  className?: string;
}) {
  const [inner, setInner] = useState(0);
  const cur = controlled ?? inner;
  const [reached, setReached] = useState(cur);
  const [busy, setBusy] = useState(false);
  const [finished, setFinished] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  const go = (i: number) => {
    setInner(i);
    onStepChange?.(i);
    setReached((r) => Math.max(r, i));
  };

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [cur, finished]);

  const step = steps[cur];
  const last = cur === steps.length - 1;

  const next = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const ok = step.validate ? await step.validate() : true;
      if (!ok) {
        // Met le focus sur le premier champ en erreur
        requestAnimationFrame(() => document.querySelector<HTMLElement>(`#wz-${step.id} [aria-invalid="true"]`)?.focus());
        return;
      }
      if (last) {
        await onFinish();
        if (done) setFinished(true);
      } else go(cur + 1);
    } catch {
      /* l'appelant affiche son erreur ; on reste sur l'étape */
    } finally {
      setBusy(false);
    }
  };

  if (finished && done)
    return (
      <div className={cn("flex flex-col items-center gap-3 py-8 text-center", className)}>
        <h2 ref={heading} tabIndex={-1} className="sr-only">
          Terminé
        </h2>
        {done}
      </div>
    );

  return (
    <div className={cn("flex min-w-0 flex-col gap-6", className)}>
      {/* Étapes — téléphone : barre + « Étape 2 sur 4 » */}
      <div className="sm:hidden">
        <div className="flex items-baseline justify-between text-xs text-muted">
          <span>
            Étape {cur + 1} sur {steps.length}
          </span>
          {steps[cur + 1] && <span>Ensuite : {steps[cur + 1].label}</span>}
        </div>
        <div className="mt-2 flex gap-1">
          {steps.map((s, i) => (
            <i key={s.id} className={cn("h-1 flex-1 rounded-full", i <= cur ? "bg-accent" : "bg-line")} />
          ))}
        </div>
      </div>
      <ol className="m-0 hidden list-none gap-2 p-0 sm:flex">
        {steps.map((s, i) => {
          const state = i < cur ? "done" : i === cur ? "cur" : "todo";
          const can = i !== cur && i <= reached && !busy;
          return (
            <li key={s.id} className="flex min-w-0 flex-1 items-center gap-2">
              <button
                type="button"
                disabled={!can}
                onClick={() => go(i)}
                aria-current={state === "cur" ? "step" : undefined}
                className={cn(
                  "group flex min-w-0 flex-1 items-center gap-2.5 rounded-md border-0 bg-transparent p-1 text-left",
                  can ? "cursor-pointer hover:bg-head" : "cursor-default",
                )}
              >
                <span
                  className={cn(
                    "inline-flex size-7 flex-none items-center justify-center rounded-full text-[13px] font-semibold",
                    state === "done" && "bg-accent text-on-accent",
                    state === "cur" && "bg-accent-100 text-accent-700 shadow-[inset_0_0_0_2px_var(--accent)]",
                    state === "todo" && "bg-soft text-muted",
                  )}
                >
                  {state === "done" ? <Icon name="check" size={15} strokeWidth={2.4} /> : i + 1}
                </span>
                <span className="min-w-0">
                  <b className={cn("ui-trunc text-[13px] font-semibold", state === "todo" ? "text-muted" : "text-ink")}>{s.label}</b>
                  <small className="ui-trunc text-xs text-muted">{s.optional ? "Facultatif" : state === "done" ? "Terminé" : state === "cur" ? "En cours" : "À faire"}</small>
                </span>
              </button>
              {i < steps.length - 1 && <i aria-hidden="true" className={cn("h-px w-6 flex-none", i < cur ? "bg-accent" : "bg-line")} />}
            </li>
          );
        })}
      </ol>

      <form id={`wz-${step.id}`} noValidate onSubmit={next} className="flex min-w-0 flex-col gap-5">
        <div>
          <h2 ref={heading} tabIndex={-1} className="text-lg font-semibold outline-none">
            {step.label}
          </h2>
          {step.description && <p className="mt-1 text-[13px] text-muted">{step.description}</p>}
        </div>
        <div className="flex min-w-0 flex-col gap-4">{step.content}</div>
        <div className="flex flex-wrap items-center gap-2.5 border-t border-line-soft pt-4">
          {cur > 0 && (
            <Button variant="secondary" icon="left" onClick={() => go(cur - 1)} disabled={busy}>
              {backLabel}
            </Button>
          )}
          <span className="flex-1" />
          {step.optional && !last && (
            <Button variant="ghost" onClick={() => go(cur + 1)} disabled={busy}>
              Passer
            </Button>
          )}
          <Button type="submit" loading={busy} iconRight={last ? undefined : "right"} className="max-sm:flex-1">
            {last ? finishLabel : nextLabel}
          </Button>
        </div>
      </form>
    </div>
  );
}
