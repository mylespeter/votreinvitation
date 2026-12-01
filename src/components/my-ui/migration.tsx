"use client";

/*
  Outils pour migrer les pages (shadcn / lucide / sonner → my-ui).
  À utiliser dans TOUTES les pages migrées pour qu'elles se ressemblent :

    const toast = useNotify();                 // toast.success("…", { description })  (comme sonner)
    const { confirm, dialog } = useConfirm();  // if (!(await confirm({ title: "Supprimer ?" }))) return;  + {dialog} dans le JSX
    <PhotoAvatar photo={u.photo} name="Jean Mbayo" />
    <TableLoading isLoading={isLoading} hasRows={rows.length > 0}><DataTable … /></TableLoading>
    <StatLine items={[{ icon: "users", value: 12, label: "Employés" }]} />
    parseISODate("2026-11-05") ↔ toISODate(date)   // pour DatePicker avec des dates texte
*/

import { useCallback, useMemo, useState } from "react";
import { Avatar } from "./avatar";
import { ConfirmDialog } from "./dialog";
import { Skeleton } from "./feedback";
import { Icon, type IconName } from "./icon";
import { cn, initials } from "./lib/utils";
import { useToast } from "./toast";

/* --------------------------------- Notifications --------------------------------- */

type NotifyOptions = { description?: React.ReactNode; duration?: number; action?: { label: string; onClick: () => void } };

/**
 * Même usage que sonner : toast.success / error / info / warning / loading.
 * Les descriptions texte gardent leurs retours à la ligne (\n).
 * Nécessite <ToastProvider> dans app/layout.tsx.
 */
export function useNotify() {
  const { toast, dismiss } = useToast();
  return useMemo(() => {
    const wrap = (tone: "success" | "error" | "info" | "warning" | "loading") => (title: React.ReactNode, o?: NotifyOptions) =>
      toast(title, {
        tone,
        duration: o?.duration,
        action: o?.action,
        description: typeof o?.description === "string" ? <span className="whitespace-pre-line">{o.description}</span> : o?.description,
      });
    return { success: wrap("success"), error: wrap("error"), info: wrap("info"), warning: wrap("warning"), loading: wrap("loading"), dismiss };
  }, [toast, dismiss]);
}

/* --------------------------------- Confirmation --------------------------------- */

export interface ConfirmOptions {
  title: React.ReactNode;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** "danger" (bouton rouge) pour une suppression */
  tone?: "danger" | "primary";
}

/**
 * Remplace window.confirm par la fenêtre du kit.
 *   const { confirm, dialog } = useConfirm();
 *   if (!(await confirm({ title: "Supprimer ce bulletin ?", tone: "danger", confirmLabel: "Supprimer" }))) return;
 *   …  et poser {dialog} une fois dans le JSX de la page.
 */
export function useConfirm() {
  const [state, setState] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);
  const confirm = useCallback((o: ConfirmOptions) => new Promise<boolean>((resolve) => setState({ ...o, resolve })), []);
  const dialog = (
    <ConfirmDialog
      open={!!state}
      title={state?.title ?? ""}
      description={state?.description}
      confirmLabel={state?.confirmLabel ?? "Confirmer"}
      cancelLabel={state?.cancelLabel}
      tone={state?.tone ?? "primary"}
      onConfirm={() => state?.resolve(true)}
      onClose={() => {
        state?.resolve(false);
        setState(null);
      }}
    />
  );
  return { confirm, dialog };
}

/* --------------------------------- Personnes --------------------------------- */

const PX = { xs: "size-6", sm: "size-[30px]", md: "size-8", lg: "size-10", xl: "size-14", xxl: "size-20" } as const;

/** Photo de la personne (URL), sinon ses initiales (Avatar du kit). */
export function PhotoAvatar({
  photo,
  name,
  size = "lg",
  muted,
  className,
}: {
  photo?: string | null;
  /** « Prénom Nom » ou nom d'utilisateur */
  name: string;
  size?: keyof typeof PX;
  /** Gris (compte inactif, candidat…) */
  muted?: boolean;
  className?: string;
}) {
  if (photo) return <img src={photo} alt="" className={cn("flex-none rounded-full border border-line object-cover", PX[size], muted && "grayscale", className)} />;
  return (
    <Avatar
      initials={initials(name)}
      tone={muted ? "gray" : "accent"}
      size={size === "xxl" ? "xl" : size}
      className={cn(size === "xxl" && "size-20 text-2xl", className)}
    />
  );
}

/** Cellule « avatar + nom + sous-titre » pour les tableaux. */
export function PersonCell({ photo, name, sub, muted }: { photo?: string | null; name: string; sub?: React.ReactNode; muted?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <PhotoAvatar photo={photo} name={name} muted={muted} />
      <div className="flex min-w-0 flex-col">
        <span className={cn("ui-trunc text-sm font-medium", muted ? "text-ink-2" : "text-ink")}>{name}</span>
        {sub && <span className="ui-trunc text-xs text-muted">{sub}</span>}
      </div>
    </div>
  );
}

/* --------------------------------- Chargement --------------------------------- */

/**
 * Autour d'un DataTable : squelette au premier chargement,
 * puis l'ancien tableau grisé pendant les rechargements (pas de clignotement).
 */
export function TableLoading({ isLoading, hasRows, rows = 5, children }: { isLoading: boolean; hasRows: boolean; rows?: number; children: React.ReactNode }) {
  if (isLoading && !hasRows)
    return (
      <div aria-busy="true" className="flex flex-col gap-3 rounded-lg border border-line bg-card p-4">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="size-10 flex-none rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-2.5 w-1/5" />
            </div>
          </div>
        ))}
      </div>
    );
  return (
    <div aria-busy={isLoading} className={cn("transition-opacity", isLoading && "pointer-events-none opacity-50")}>
      {children}
    </div>
  );
}

/* --------------------------------- Chiffres --------------------------------- */

const TONE_TEXT = { ok: "text-ok-ink", info: "text-info", warn: "text-warn-ink", bad: "text-bad-ink", accent: "text-accent-700" };

/** Ligne de chiffres en haut d'un onglet : « 12 Employés | 10 Actifs | … ». */
export function StatLine({ items, className }: { items: Array<{ icon?: IconName; value: React.ReactNode; label: string; tone?: keyof typeof TONE_TEXT }>; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-y-2 py-1 text-sm text-ink-2", className)}>
      {items.map((it, i) => (
        <div key={it.label} className={cn("flex items-center gap-2", i > 0 && "border-l border-line pl-5", i < items.length - 1 && "pr-5")}>
          {it.icon && <Icon name={it.icon} size={15} className="text-muted" />}
          <span className={cn("text-lg font-semibold tabular-nums", it.tone ? TONE_TEXT[it.tone] : "text-ink")}>{it.value}</span>
          {it.label}
        </div>
      ))}
    </div>
  );
}

/* --------------------------------- Dates texte --------------------------------- */

/** "2026-11-05" → Date locale (sans décalage de fuseau). Vide ou invalide → null. */
export function parseISODate(s?: string | null): Date | null {
  if (!s) return null;
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
}

/** Date → "2026-11-05" (date locale, pour les API qui attendent une date texte). */
export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
