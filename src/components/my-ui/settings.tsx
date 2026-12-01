"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "./button";
import { Icon, type IconName } from "./icon";
import { cn } from "./lib/utils";

/*
  Page de réglages :
  <SettingsLayout nav={[{ id: "ecole", label: "École", icon: "home" }, …]}>
    <SettingsSection id="ecole" title="Identité de l'école" description="…">
      <Field …/> <Field …/>
    </SettingsSection>
    <SettingsSection id="notif" title="Notifications">
      <SettingsRow label="SMS de retard" description="…"><Switch …/></SettingsRow>
    </SettingsSection>
  </SettingsLayout>
  <SaveBar dirty={form.dirty} onSave={…} onReset={form.reset} />
*/

export interface SettingsNavItem {
  id: string;
  label: string;
  icon?: IconName;
  /** Petit texte à droite (« 3 », « Nouveau ») */
  badge?: React.ReactNode;
}

/** Menu des sections à gauche (suit le défilement), contenu à droite. Sur téléphone : onglets défilants en haut. */
export function SettingsLayout({
  nav,
  title,
  description,
  className,
  children,
}: {
  nav: SettingsNavItem[];
  title?: React.ReactNode;
  description?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const [active, setActive] = useState(nav[0]?.id);
  const lock = useRef(0);

  useEffect(() => {
    const els = nav.map((n) => document.getElementById(n.id)).filter(Boolean) as HTMLElement[];
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (Date.now() < lock.current) return;
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) setActive(vis[0].target.id);
      },
      { rootMargin: "-80px 0px -55% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [nav]);

  const go = (id: string) => {
    setActive(id);
    lock.current = Date.now() + 800;
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
    el?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  };

  return (
    <div className={cn("flex min-w-0 flex-col gap-6", className)}>
      {(title || description) && (
        <div>
          {title && <h1 className="text-xl font-semibold leading-7">{title}</h1>}
          {description && <p className="mt-1 text-muted">{description}</p>}
        </div>
      )}
      <div className="grid min-w-0 gap-8 lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Sections des réglages" className="min-w-0 lg:sticky lg:top-20 lg:self-start">
          <ul className="m-0 flex list-none gap-1 overflow-x-auto p-0 max-lg:-mx-1 max-lg:px-1 max-lg:pb-1 lg:flex-col">
            {nav.map((n) => (
              <li key={n.id} className="flex-none">
                <a
                  href={`#${n.id}`}
                  aria-current={active === n.id ? "true" : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    go(n.id);
                  }}
                  className={cn(
                    "flex h-9 items-center gap-2.5 whitespace-nowrap rounded-md px-3 text-sm font-medium text-ink-2 no-underline hover:bg-head hover:text-ink",
                    "aria-[current]:bg-accent-100 aria-[current]:text-accent-700 max-lg:border max-lg:border-line max-lg:aria-[current]:border-accent-300",
                  )}
                >
                  {n.icon && <Icon name={n.icon} size={16} />}
                  {n.label}
                  {n.badge != null && <span className="ml-auto text-xs text-muted">{n.badge}</span>}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="@container flex min-w-0 flex-col gap-8">{children}</div>
      </div>
    </div>
  );
}

/** Bloc de réglages : titre et explication à gauche, champs à droite (empilés quand la zone fait moins de 768 px). */
export function SettingsSection({
  id,
  title,
  description,
  footer,
  danger,
  className,
  children,
}: {
  id: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Bas de carte : bouton propre à la section */
  footer?: React.ReactNode;
  /** Section sensible (suppression…) : bordure rouge */
  danger?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-t`} className={cn("grid scroll-mt-24 gap-x-8 gap-y-3 @3xl:grid-cols-[minmax(0,240px)_minmax(0,1fr)]", className)}>
      <div className="min-w-0">
        <h2 id={`${id}-t`} tabIndex={-1} className={cn("text-[15px] font-semibold outline-none", danger && "text-bad-ink")}>
          {title}
        </h2>
        {description && <p className="mt-1 text-[13px] leading-5 text-muted">{description}</p>}
      </div>
      <div className={cn("flex min-w-0 flex-col rounded-lg border bg-card", danger ? "border-bad/40" : "border-line")}>
        <div className="flex flex-col gap-4 p-5 max-sm:p-4">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line-soft bg-head px-5 py-3 max-sm:px-4">{footer}</div>}
      </div>
    </section>
  );
}

/** Ligne libellé + contrôle à droite (interrupteur, liste…). Séparées par un trait fin. */
export function SettingsRow({
  label,
  description,
  htmlFor,
  className,
  children,
}: {
  label: React.ReactNode;
  description?: React.ReactNode;
  htmlFor?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const Label = htmlFor ? "label" : "span";
  return (
    <div className={cn("flex items-center justify-between gap-4 border-b border-line-soft pb-4 last:border-b-0 last:pb-0 max-sm:flex-wrap", className)}>
      <div className="min-w-[min(100%,180px)] flex-1">
        <Label {...(htmlFor ? { htmlFor } : {})} className="block text-sm font-medium text-ink">
          {label}
        </Label>
        {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
      </div>
      <div className="ml-auto max-w-full flex-none sm:max-w-[260px]">{children}</div>
    </div>
  );
}

/* ------------------------------ Enregistrement ------------------------------ */

/**
 * Suit les modifications d'un formulaire.
 * const form = useDirtyState({ nom: "Les Étoiles", sms: true });
 * form.values.nom · form.set("nom", v) · form.dirty · form.reset() · form.commit()
 */
export function useDirtyState<T extends Record<string, unknown>>(initial: T) {
  const [saved, setSaved] = useState(initial);
  const [values, setValues] = useState(initial);
  const set = useCallback(<K extends keyof T>(k: K, v: T[K]) => setValues((s) => ({ ...s, [k]: v })), []);
  const changed = useMemo(() => (Object.keys(values) as Array<keyof T>).filter((k) => JSON.stringify(values[k]) !== JSON.stringify(saved[k])), [values, saved]);
  return {
    values,
    set,
    setValues,
    dirty: changed.length > 0,
    changed,
    reset: () => setValues(saved),
    /** À appeler après un enregistrement réussi */
    commit: (v: T = values) => {
      setSaved(v);
      setValues(v);
    },
  };
}

/**
 * Barre « Modifications non enregistrées » collée en bas de l'écran.
 * Prévient aussi si on quitte la page sans enregistrer.
 */
export function SaveBar({
  dirty,
  count,
  saving,
  onSave,
  onReset,
  message = "Modifications non enregistrées",
  sticky = true,
  className,
}: {
  dirty: boolean;
  /** Nombre de champs modifiés */
  count?: number;
  saving?: boolean;
  onSave: () => void;
  onReset: () => void;
  message?: React.ReactNode;
  /** false pour l'afficher dans le flux (démo, fenêtre) */
  sticky?: boolean;
  className?: string;
}) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (!dirty && !saving) return null;
  return (
    <div role="region" aria-label="Enregistrer les modifications" className={cn(sticky && "sticky bottom-4 z-30", "ui-no-print flex justify-center", className)}>
      <div className="flex w-full max-w-[640px] flex-wrap items-center gap-3 rounded-xl bg-inverse px-4 py-2.5 text-on-inverse shadow-menu animate-pop-up max-sm:px-3">
        <span className="inline-flex min-w-0 flex-1 items-center gap-2 text-sm font-medium">
          <i className="size-2 flex-none rounded-full bg-warn" />
          {message}
          {count ? <span className="opacity-70">· {count}</span> : null}
        </span>
        <div className="flex gap-2 max-sm:w-full [&>*]:max-sm:flex-1">
          <Button size="sm" variant="ghost" onClick={onReset} disabled={saving} className="text-on-inverse hover:bg-white/10 dark:hover:bg-black/10">
            Annuler
          </Button>
          <Button size="sm" onClick={onSave} loading={saving}>
            Enregistrer
          </Button>
        </div>
      </div>
    </div>
  );
}
