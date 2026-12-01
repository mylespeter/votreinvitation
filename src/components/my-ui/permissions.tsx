"use client";

import { Fragment, useMemo, useState } from "react";
import { Checkbox } from "./choice";
import { Icon } from "./icon";
import { cn, norm } from "./lib/utils";

/*
  Tableau des rôles et permissions.
  value = { direction: ["eleves.voir", "eleves.modifier", …], comptable: [...] }
  - une case par rôle et par permission ; une case de groupe coche tout le module ;
  - un rôle `locked` (Propriétaire) est affiché coché et non modifiable ;
  - les cases modifiées depuis `initial` sont marquées d'un point.
  Sur téléphone : la 1re colonne reste fixe et le tableau défile de côté.
*/

export interface PermissionRole {
  key: string;
  label: string;
  /** Petit texte sous le nom (« 3 personnes ») */
  sub?: string;
  /** Toutes les permissions, non modifiable */
  locked?: boolean;
}
export interface PermissionGroup {
  label: string;
  permissions: Array<{ key: string; label: string; description?: string; sensitive?: boolean }>;
}
export type PermissionValue = Record<string, string[]>;

export function PermissionMatrix({
  roles,
  groups,
  value,
  onChange,
  initial,
  search = true,
  className,
}: {
  roles: PermissionRole[];
  groups: PermissionGroup[];
  value: PermissionValue;
  onChange: (next: PermissionValue) => void;
  /** Valeur enregistrée : sert à marquer les cases modifiées */
  initial?: PermissionValue;
  /** Champ de recherche au-dessus */
  search?: boolean;
  className?: string;
}) {
  const [q, setQ] = useState("");
  const has = (role: PermissionRole, p: string) => role.locked || (value[role.key] ?? []).includes(p);
  const was = (role: string, p: string) => (initial?.[role] ?? []).includes(p);

  const set = (role: string, keys: string[], on: boolean) => {
    const cur = new Set(value[role] ?? []);
    keys.forEach((k) => (on ? cur.add(k) : cur.delete(k)));
    onChange({ ...value, [role]: [...cur] });
  };

  const shown = useMemo(() => {
    const n = norm(q.trim());
    if (!n) return groups;
    return groups
      .map((g) => ({ ...g, permissions: norm(g.label).includes(n) ? g.permissions : g.permissions.filter((p) => norm(p.label + " " + (p.description ?? "")).includes(n)) }))
      .filter((g) => g.permissions.length);
  }, [groups, q]);

  const changes = initial
    ? roles.reduce((a, r) => a + groups.flatMap((g) => g.permissions).filter((p) => !r.locked && has(r, p.key) !== was(r.key, p.key)).length, 0)
    : 0;

  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)}>
      {(search || initial) && (
        <div className="flex flex-wrap items-center gap-3">
          {search && (
            <label className="flex h-9 min-w-0 max-w-[320px] flex-1 items-center gap-2 rounded-md border border-line-strong bg-card px-3 focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--accent-200)]">
              <Icon name="search" size={15} className="text-muted" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Chercher une permission"
                aria-label="Chercher une permission"
                className="min-w-0 flex-1 border-0 bg-transparent text-sm text-ink outline-none placeholder:text-faint"
              />
            </label>
          )}
          {initial && (
            <span className={cn("text-[13px]", changes ? "font-medium text-warn-ink" : "text-muted")}>
              {changes ? `${changes} modification${changes > 1 ? "s" : ""} non enregistrée${changes > 1 ? "s" : ""}` : "Aucune modification"}
            </span>
          )}
        </div>
      )}
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full min-w-[560px] border-collapse text-sm">
          <thead>
            <tr className="bg-head">
              <th scope="col" className="sticky left-0 z-[2] min-w-[200px] border-b border-line bg-head px-4 py-2.5 text-left text-xs font-semibold text-muted">
                Permission
              </th>
              {roles.map((r) => (
                <th key={r.key} scope="col" className="min-w-[96px] border-b border-line px-2 py-2.5 text-center align-bottom">
                  <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-ink">
                    {r.locked && <Icon name="lock" size={13} className="text-muted" label="Non modifiable" />}
                    {r.label}
                  </span>
                  {r.sub && <small className="block text-[11px] font-normal text-muted">{r.sub}</small>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((g) => {
              const keys = g.permissions.map((p) => p.key);
              return (
                <Fragment key={g.label}>
                  <tr className="bg-head/60">
                    <th scope="rowgroup" className="sticky left-0 z-[1] border-b border-line-soft bg-head px-4 py-2 text-left text-[13px] font-semibold text-ink">
                      {g.label}
                    </th>
                    {roles.map((r) => {
                      const n = keys.filter((k) => has(r, k)).length;
                      return (
                        <td key={r.key} className="border-b border-line-soft bg-head/60 px-2 py-2 text-center">
                          <Checkbox
                            aria-label={`${g.label} : tout pour ${r.label}`}
                            checked={n === keys.length}
                            indeterminate={n > 0 && n < keys.length}
                            disabled={r.locked}
                            onChange={(e) => set(r.key, keys, e.target.checked)}
                            className="mx-auto"
                          />
                        </td>
                      );
                    })}
                  </tr>
                  {g.permissions.map((p) => (
                    <tr key={p.key} className="hover:bg-head/50">
                      <th scope="row" className="sticky left-0 z-[1] border-b border-line-soft bg-card px-4 py-2.5 text-left font-normal">
                        <span className="flex items-center gap-1.5 pl-3 text-[13px] font-medium text-ink">
                          {p.label}
                          {p.sensitive && (
                            <span data-tip="Permission sensible" className="inline-flex text-warn-ink">
                              <Icon name="shield" size={13} label="Sensible" />
                            </span>
                          )}
                        </span>
                        {p.description && <small className="block pl-3 text-xs text-muted">{p.description}</small>}
                      </th>
                      {roles.map((r) => {
                        const on = has(r, p.key);
                        const changed = initial && !r.locked && on !== was(r.key, p.key);
                        return (
                          <td key={r.key} className={cn("border-b border-line-soft px-2 py-2.5 text-center", changed && "bg-warn-bg/50")}>
                            <span className="relative inline-flex">
                              <Checkbox aria-label={`${p.label} pour ${r.label}`} checked={on} disabled={r.locked} onChange={(e) => set(r.key, [p.key], e.target.checked)} />
                              {changed && <i aria-hidden="true" className="absolute -right-2 -top-1.5 size-1.5 rounded-full bg-warn" />}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </Fragment>
              );
            })}
            {!shown.length && (
              <tr>
                <td colSpan={roles.length + 1} className="px-4 py-8 text-center text-[13px] text-muted">
                  Aucune permission ne correspond à « {q} ».
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
