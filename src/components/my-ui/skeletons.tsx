"use client";

/*
  Squelettes de chargement prêts à l'emploi.
  Ils sont construits avec <Skeleton> (feedback.tsx) et suivent le thème (clair / sombre).

  Le plus simple :
    <WithSkeleton loading={isLoading} skeleton={<SkeletonTable rows={8} />}>
      <DataTable … />
    </WithSkeleton>

  Pièces disponibles :
    SkeletonText        lignes de texte
    SkeletonAvatar      rond (taille d'un Avatar)
    SkeletonButton      bouton
    SkeletonPerson      avatar + nom + sous-titre
    SkeletonPageHeader  titre + sous-titre + boutons
    SkeletonTabs        onglets soulignés
    SkeletonStatLine    ligne de chiffres (comme StatLine)
    SkeletonStats       tuiles de chiffres (comme StatTile / KpiCard)
    SkeletonFilters     recherche + filtres
    SkeletonTable       tableau (devient une liste de cartes sur téléphone)
    SkeletonList        liste de personnes / lignes
    SkeletonCard        carte avec titre et texte
    SkeletonKeyValue    fiche « libellé : valeur »
    SkeletonForm        formulaire (libellés + champs)
    SkeletonPage        page entière : en-tête, onglets, chiffres, filtres, tableau

  Chaque squelette annonce « Chargement… » aux lecteurs d'écran.
  Quand on les assemble soi-même, mettre label={false} sur les morceaux intérieurs
  et entourer le tout de <SkeletonGroup>.
*/

import { Skeleton } from "./feedback";
import { cn } from "./lib/utils";

/* --------------------------------- Base --------------------------------- */

type Label = string | false;

/** Largeurs variées mais stables (pas de hasard → pas de différence serveur / navigateur). */
const WIDTHS = ["w-3/4", "w-1/2", "w-2/3", "w-2/5", "w-5/6", "w-3/5"];
const wAt = (i: number) => WIDTHS[i % WIDTHS.length];

/** Conteneur qui annonce le chargement (role="status") ou reste muet (label={false}). */
function Busy({ label = "Chargement…", className, children }: { label?: Label; className?: string; children: React.ReactNode }) {
  if (label === false)
    return (
      <div aria-hidden="true" className={className}>
        {children}
      </div>
    );
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="contents">
        {children}
      </div>
    </div>
  );
}

/** Regroupe plusieurs squelettes sous une seule annonce « Chargement… ». */
export function SkeletonGroup({ label = "Chargement…", className, children }: { label?: string; className?: string; children: React.ReactNode }) {
  return (
    <Busy label={label} className={className}>
      {children}
    </Busy>
  );
}

/**
 * Affiche le squelette pendant le chargement, sinon le contenu.
 *   <WithSkeleton loading={isLoading} skeleton={<SkeletonList rows={6} />}>…</WithSkeleton>
 */
export function WithSkeleton({ loading, skeleton, children }: { loading: boolean; skeleton: React.ReactNode; children: React.ReactNode }) {
  return <>{loading ? skeleton : children}</>;
}

/* --------------------------------- Petites pièces --------------------------------- */

/** Lignes de texte. La dernière est plus courte, comme un vrai paragraphe. */
export function SkeletonText({
  lines = 3,
  lastWidth = "w-3/5",
  size = "md",
  label,
  className,
}: {
  lines?: number;
  /** Classe de largeur de la dernière ligne */
  lastWidth?: string;
  /** sm : légende · md : texte · lg : titre */
  size?: "sm" | "md" | "lg";
  label?: Label;
  className?: string;
}) {
  const h = { sm: "h-2", md: "h-2.5", lg: "h-4" }[size];
  return (
    <Busy label={label} className={cn("flex flex-col gap-2", className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={cn(h, i === lines - 1 && lines > 1 ? lastWidth : "w-full")} />
      ))}
    </Busy>
  );
}

const AVATAR = { xs: "size-6", sm: "size-[30px]", md: "size-8", lg: "size-10", xl: "size-14", xxl: "size-20" } as const;

/** Rond de la taille d'un Avatar / PhotoAvatar. */
export function SkeletonAvatar({ size = "lg", className }: { size?: keyof typeof AVATAR; className?: string }) {
  return <Skeleton className={cn("flex-none rounded-full", AVATAR[size], className)} />;
}

/** Bouton (mêmes hauteurs que Button). */
export function SkeletonButton({ size = "md", width = "w-28", className }: { size?: "sm" | "md" | "lg"; width?: string; className?: string }) {
  const h = { sm: "h-7", md: "h-9", lg: "h-10" }[size];
  return <Skeleton className={cn("flex-none rounded-md", h, width, className)} />;
}

/** Avatar + nom + sous-titre (comme PersonCell). */
export function SkeletonPerson({ avatar = "lg", sub = true, index = 0, className }: { avatar?: keyof typeof AVATAR | false; sub?: boolean; index?: number; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-1 items-center gap-3", className)}>
      {avatar && <SkeletonAvatar size={avatar} />}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Skeleton className={cn("h-3 max-w-[220px]", wAt(index))} />
        {sub && <Skeleton className="h-2 w-1/4 max-w-[110px]" />}
      </div>
    </div>
  );
}

/* --------------------------------- Haut de page --------------------------------- */

/** Titre + sous-titre à gauche, boutons à droite. */
export function SkeletonPageHeader({ actions = 1, label, className }: { actions?: number; label?: Label; className?: string }) {
  return (
    <Busy label={label} className={cn("flex flex-col justify-between gap-3 sm:flex-row sm:items-center", className)}>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-6 w-64 max-w-full rounded-md" />
        <Skeleton className="h-3 w-80 max-w-full" />
      </div>
      {actions > 0 && (
        <div className="flex gap-2">
          {Array.from({ length: actions }).map((_, i) => (
            <SkeletonButton key={i} width={i === actions - 1 ? "w-32" : "w-24"} />
          ))}
        </div>
      )}
    </Busy>
  );
}

/** Onglets soulignés (comme Tabs). */
export function SkeletonTabs({ count = 3, label, className }: { count?: number; label?: Label; className?: string }) {
  return (
    <Busy label={label} className={cn("flex gap-6 overflow-hidden border-b border-line pb-3", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className={cn("h-3.5 flex-none", i === 0 ? "w-28" : "w-24")} />
      ))}
    </Busy>
  );
}

/** Ligne de chiffres (comme StatLine). */
export function SkeletonStatLine({ count = 3, label, className }: { count?: number; label?: Label; className?: string }) {
  return (
    <Busy label={label} className={cn("flex flex-wrap items-center gap-x-5 gap-y-2 py-1 sm:gap-x-0", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={cn("flex items-center gap-2", i > 0 && "sm:border-l sm:border-line sm:pl-5", i < count - 1 && "sm:pr-5")}>
          <Skeleton className="h-5 w-10 rounded-md" />
          <Skeleton className="h-2.5 w-16" />
        </div>
      ))}
    </Busy>
  );
}

/** Tuiles de chiffres (comme StatTile / KpiCard). */
export function SkeletonStats({ count = 4, label, className }: { count?: number; label?: Label; className?: string }) {
  return (
    <Busy label={label} className={cn("grid grid-cols-2 gap-3 lg:grid-cols-4", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex flex-col gap-3 rounded-lg border border-line bg-card p-4">
          <Skeleton className="h-2.5 w-1/2" />
          <Skeleton className="h-6 w-2/3 rounded-md" />
          <Skeleton className="h-2 w-1/3" />
        </div>
      ))}
    </Busy>
  );
}

/** Recherche + filtres en pilule. */
export function SkeletonFilters({ filters = 3, search = true, label, className }: { filters?: number; search?: boolean; label?: Label; className?: string }) {
  return (
    <Busy label={label} className={cn("flex flex-col gap-2 lg:flex-row lg:items-center", className)}>
      {search && <Skeleton className="h-9 w-full rounded-md lg:max-w-[320px]" />}
      <div className="flex flex-wrap gap-1.5">
        {Array.from({ length: filters }).map((_, i) => (
          <Skeleton key={i} className={cn("h-8 rounded-full", i % 2 ? "w-28" : "w-32")} />
        ))}
      </div>
    </Busy>
  );
}

/* --------------------------------- Listes et tableaux --------------------------------- */

/**
 * Tableau en chargement (même cadre que DataTable).
 * Sur un écran étroit, il devient une liste de cartes, comme DataTable.
 */
export function SkeletonTable({
  rows = 5,
  columns = 5,
  avatar = true,
  actions = true,
  label,
  className,
}: {
  rows?: number;
  /** Nombre de colonnes (la 1re = personne / nom) */
  columns?: number;
  /** La 1re colonne a un avatar */
  avatar?: boolean;
  /** Bouton « Voir » en fin de ligne */
  actions?: boolean;
  label?: Label;
  className?: string;
}) {
  const others = Math.max(columns - 1, 0);
  return (
    <Busy label={label} className={cn("@container overflow-hidden rounded-lg border border-line bg-card", className)}>
      {/* En-tête (grand écran) */}
      <div className="hidden items-center gap-4 border-b border-line bg-head px-4 py-3 @2xl:flex">
        <div className="flex flex-[2]">
          <Skeleton className="h-2.5 w-24" />
        </div>
        {Array.from({ length: others }).map((_, c) => (
          <div key={c} className="flex flex-1">
            <Skeleton className="h-2.5 w-16" />
          </div>
        ))}
        {actions && <div className="w-[68px] flex-none" />}
      </div>

      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex flex-col gap-3 border-b border-line-soft px-4 py-3.5 last:border-b-0 @2xl:flex-row @2xl:items-center @2xl:gap-4">
          <div className="flex items-center justify-between gap-3 @2xl:flex-[2]">
            <SkeletonPerson avatar={avatar ? "lg" : false} index={r} />
            {/* Montant à droite sur téléphone */}
            <Skeleton className="h-3 w-16 flex-none @2xl:hidden" />
          </div>
          {/* Colonnes (grand écran) */}
          {Array.from({ length: others }).map((_, c) => (
            <div key={c} className="hidden flex-1 @2xl:flex">
              <Skeleton className={cn("h-2.5", wAt(r + c + 1))} />
            </div>
          ))}
          {/* Détails en lignes (téléphone) */}
          <div className="flex flex-col gap-2 @2xl:hidden">
            {Array.from({ length: Math.min(others, 2) }).map((_, c) => (
              <div key={c} className="flex justify-between gap-3">
                <Skeleton className="h-2 w-16" />
                <Skeleton className={cn("h-2", c ? "w-20" : "w-24")} />
              </div>
            ))}
          </div>
          {actions && <Skeleton className="h-8 w-full flex-none rounded-md @2xl:w-[68px]" />}
        </div>
      ))}
    </Busy>
  );
}

/** Liste de lignes : avatar + deux lignes + valeur à droite. */
export function SkeletonList({
  rows = 5,
  avatar = "lg",
  aside = true,
  bordered = true,
  label,
  className,
}: {
  rows?: number;
  avatar?: keyof typeof AVATAR | false;
  /** Petite valeur à droite (montant, date…) */
  aside?: boolean;
  /** Dans un cadre de carte */
  bordered?: boolean;
  label?: Label;
  className?: string;
}) {
  return (
    <Busy label={label} className={cn("flex flex-col", bordered && "rounded-lg border border-line bg-card", className)}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className={cn("flex items-center gap-3 py-3", bordered ? "border-b border-line-soft px-4 last:border-b-0" : "")}>
          <SkeletonPerson avatar={avatar} index={i} />
          {aside && <Skeleton className="h-3 w-16 flex-none" />}
        </div>
      ))}
    </Busy>
  );
}

/* --------------------------------- Cartes et fiches --------------------------------- */

/** Carte : titre (+ bouton) et quelques lignes de texte. */
export function SkeletonCard({
  lines = 3,
  header = true,
  action = false,
  media = false,
  label,
  className,
}: {
  lines?: number;
  header?: boolean;
  /** Bouton à droite du titre */
  action?: boolean;
  /** Zone d'image / graphique */
  media?: boolean;
  label?: Label;
  className?: string;
}) {
  return (
    <Busy label={label} className={cn("flex flex-col gap-4 rounded-lg border border-line bg-card p-4", className)}>
      {header && (
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-2 w-1/4" />
          </div>
          {action && <SkeletonButton size="sm" width="w-20" />}
        </div>
      )}
      {media && <Skeleton className="h-40 w-full rounded-md" />}
      {lines > 0 && <SkeletonText lines={lines} label={false} />}
    </Busy>
  );
}

/** Fiche « libellé : valeur » (comme KeyValue). */
export function SkeletonKeyValue({ rows = 6, label, className }: { rows?: number; label?: Label; className?: string }) {
  return (
    <Busy label={label} className={cn("overflow-hidden rounded-[10px] border border-line", className)}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-3 border-t border-line-soft px-3 py-3 first:border-t-0">
          <Skeleton className="h-2.5 w-20" />
          <Skeleton className={cn("h-2.5 max-w-[45%]", wAt(i))} />
        </div>
      ))}
    </Busy>
  );
}

/** Formulaire : libellé + champ, sur 1 ou 2 colonnes, avec les boutons en bas. */
export function SkeletonForm({
  fields = 4,
  columns = 2,
  actions = true,
  label,
  className,
}: {
  fields?: number;
  columns?: 1 | 2;
  actions?: boolean;
  label?: Label;
  className?: string;
}) {
  return (
    <Busy label={label} className={cn("flex flex-col gap-5", className)}>
      <div className={cn("grid grid-cols-1 gap-4", columns === 2 && "sm:grid-cols-2")}>
        {Array.from({ length: fields }).map((_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <Skeleton className={cn("h-2.5", i % 2 ? "w-20" : "w-28")} />
            <Skeleton className="h-9 w-full rounded-md" />
          </div>
        ))}
      </div>
      {actions && (
        <div className="flex justify-end gap-2">
          <SkeletonButton width="w-24" />
          <SkeletonButton width="w-28" />
        </div>
      )}
    </Busy>
  );
}

/* --------------------------------- Page entière --------------------------------- */

/**
 * Page de liste en chargement : en-tête, onglets, chiffres, filtres, tableau.
 * Chaque partie se règle ou se retire (0 / false).
 *   if (isLoading) return <SkeletonPage tabs={3} stats="line" filters={4} rows={8} />;
 */
export function SkeletonPage({
  actions = 1,
  tabs = 0,
  stats = false,
  statCount,
  filters = 3,
  search = true,
  rows = 6,
  columns = 5,
  avatar = true,
  label = "Chargement de la page…",
  className,
}: {
  /** Boutons de l'en-tête */
  actions?: number;
  /** Nombre d'onglets (0 = aucun) */
  tabs?: number;
  /** "line" : comme StatLine · "tiles" : tuiles · false : aucun */
  stats?: "line" | "tiles" | false;
  statCount?: number;
  /** Nombre de filtres en pilule (0 = aucun) */
  filters?: number;
  search?: boolean;
  /** Lignes du tableau (0 = pas de tableau) */
  rows?: number;
  columns?: number;
  avatar?: boolean;
  label?: string;
  /** Largeur et marges de la page (par défaut comme les pages migrées) */
  className?: string;
}) {
  return (
    <Busy label={label} className={cn("mx-auto flex w-full max-w-7xl flex-col gap-5 p-4 sm:p-6", className)}>
      <SkeletonPageHeader actions={actions} label={false} />
      {tabs > 0 && <SkeletonTabs count={tabs} label={false} />}
      {stats === "line" && <SkeletonStatLine count={statCount ?? 3} label={false} />}
      {stats === "tiles" && <SkeletonStats count={statCount ?? 4} label={false} />}
      {(filters > 0 || search) && <SkeletonFilters filters={filters} search={search} label={false} />}
      {rows > 0 && <SkeletonTable rows={rows} columns={columns} avatar={avatar} label={false} />}
    </Busy>
  );
}
