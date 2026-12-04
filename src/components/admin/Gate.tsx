// src/components/admin/Gate.tsx
"use client";

import type { ReactNode } from "react";
import { EmptyState, SkeletonPage } from "@/components/my-ui";
import { useStore } from "@/lib/store";

/**
 * Protège une page selon le rôle.
 *  need="manage" : admin ou client · need="admin" : admin seulement.
 * (La base de données applique aussi ces règles : ceci n'est que l'affichage.)
 */
export function Gate({
  need,
  children,
  skeleton,
}: {
  need: "manage" | "admin";
  children: ReactNode;
  skeleton?: ReactNode;
}) {
  const { loading, me, canManage, isAdmin } = useStore();
  if (loading) return <>{skeleton ?? <SkeletonPage tabs={0} stats="tiles" filters={3} rows={8} />}</>;
  const ok = need === "admin" ? isAdmin : canManage;
  if (ok) return <>{children}</>;
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 p-4 sm:p-6">
      <EmptyState icon="lock" title={me && !me.active ? "Compte désactivé" : "Accès réservé"} className="py-16">
        {me && !me.active
          ? "Votre compte n'est pas encore activé. Contactez l'administrateur."
          : need === "admin"
            ? "Cette page est réservée aux administrateurs."
            : "Votre rôle ne donne pas accès à cette page pour le moment."}
      </EmptyState>
    </div>
  );
}

/** Conteneur standard des pages (comme les pages my-ui) */
export function Page({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex w-full bg-white max-w-7xl flex-col gap-5 p-4 sm:p-6">{children}</div>;
}

/** En-tête standard : titre, sous-titre, actions */
export function PageHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div className="min-w-0">
        <h1 className="m-0 text-xl font-semibold">{title}</h1>
        {subtitle && <p className="m-0 mt-0.5 text-[13px] text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
