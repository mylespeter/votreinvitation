"use client";

import { useEffect, useMemo, useState } from "react";
import { Checkbox } from "./choice";
import { Icon, type IconName } from "./icon";
import { pageBtn } from "./nav";
import { Select } from "./select";
import { cn } from "./lib/utils";

/*
  Tableau de données sans défilement horizontal.
  Il s'adapte à SA largeur (container queries), pas à celle de l'écran :
  - < 1040 px : colonnes `hide: "lg"` masquées ;
  - < 880 px  : colonnes `hide: "md"` masquées, bouton « Voir » réduit à l'icône ;
  - ≤ 640 px  : chaque ligne devient une carte (titre, statut, lignes libellé / valeur, actions).
  Les textes trop longs sont coupés avec <Truncate> : texte complet au survol ou au toucher.

  Le filtrage et la recherche restent chez le parent : il passe les lignes déjà filtrées.
  Le tri, la sélection et la pagination sont gérés ici.
*/

export interface Column<T> {
  key: string;
  header: React.ReactNode;
  icon?: IconName;
  /** Largeur fixe : "124px", "17%". Sans largeur, la colonne prend la place restante. */
  width?: string;
  align?: "left" | "right";
  /** Rend la colonne triable */
  sort?: (row: T) => string | number;
  /** Premier sens de tri au clic (ex. -1 pour un solde : du plus élevé au plus bas) */
  firstDir?: 1 | -1;
  cell: (row: T) => React.ReactNode;
  /** Masquer quand la place manque */
  hide?: "lg" | "md";
  /** Place dans la carte mobile */
  mobile?: "title" | "aside" | "row" | "actions" | "hidden";
  /** Libellé dans la carte mobile (par défaut : header s'il est du texte) */
  label?: string;
}

export interface SortState {
  key: string;
  dir: 1 | -1;
}

export interface DataTableProps<T> {
  rows: T[];
  columns: Column<T>[];
  getId: (row: T) => string | number;
  caption: string;
  /** Barre au-dessus (vues, recherche, boutons) */
  toolbar?: React.ReactNode;
  /** Filtres sous la barre */
  filters?: React.ReactNode;
  /** « élève » → « 12 élèves » */
  itemLabel?: [string, string];
  selectable?: boolean;
  defaultSelected?: Array<string | number>;
  onSelectionChange?: (ids: Array<string | number>) => void;
  /** Boutons de la barre d'actions groupées */
  bulkActions?: (ids: Array<string | number>, clear: () => void) => React.ReactNode;
  defaultSort?: SortState;
  perPageOptions?: number[];
  defaultPerPage?: number;
  /** Texte à gauche du pied (ex. solde total) */
  summary?: (rows: T[]) => React.ReactNode;
  /** Contenu quand aucune ligne */
  empty?: React.ReactNode;
  className?: string;
}

const cmp = (a: string | number, b: string | number) => (typeof a === "string" ? a.localeCompare(String(b), "fr") : a - (b as number));

export function DataTable<T>({
  rows,
  columns,
  getId,
  caption,
  toolbar,
  filters,
  itemLabel = ["ligne", "lignes"],
  selectable = true,
  defaultSelected = [],
  onSelectionChange,
  bulkActions,
  defaultSort,
  perPageOptions = [5, 10, 25],
  defaultPerPage = perPageOptions[0],
  summary,
  empty,
  className,
}: DataTableProps<T>) {
  const [sort, setSort] = useState<SortState | undefined>(defaultSort);
  const [page, setPage] = useState(1);
  const [per, setPer] = useState(defaultPerPage);
  const [sel, setSel] = useState<Set<string | number>>(() => new Set(defaultSelected));

  const sorted = useMemo(() => {
    const col = sort && columns.find((c) => c.key === sort.key);
    if (!col?.sort) return rows;
    const f = col.sort;
    return [...rows].sort((a, b) => cmp(f(a), f(b)) * sort!.dir);
  }, [rows, columns, sort]);

  const pages = Math.max(1, Math.ceil(sorted.length / per));
  useEffect(() => {
    if (page > pages) setPage(pages);
  }, [page, pages]);
  // Revenir à la page 1 quand les filtres changent la liste
  const sig = rows.map(getId).join(",");
  useEffect(() => setPage(1), [sig]);

  const p = Math.min(page, pages);
  const start = (p - 1) * per;
  const view = sorted.slice(start, start + per);
  const onPage = view.filter((r) => sel.has(getId(r))).length;
  const allOn = view.length > 0 && onPage === view.length;
  const someOn = onPage > 0 && !allOn;

  const updateSel = (next: Set<string | number>) => {
    setSel(next);
    onSelectionChange?.([...next]);
  };
  const toggleRow = (id: string | number, on: boolean) => {
    const n = new Set(sel);
    if (on) n.add(id);
    else n.delete(id);
    updateSel(n);
  };
  const togglePage = (on: boolean) => {
    const n = new Set(sel);
    view.forEach((r) => (on ? n.add(getId(r)) : n.delete(getId(r))));
    updateSel(n);
  };
  const clear = () => updateSel(new Set());

  const sortBy = (c: Column<T>) => {
    setSort((s) => ({ key: c.key, dir: s?.key === c.key ? ((-s.dir) as 1 | -1) : (c.firstDir ?? 1) }));
    setPage(1);
  };

  // Options du tri sur téléphone (les en-têtes sont cachés)
  const sortOptions = useMemo(
    () =>
      columns
        .filter((c) => c.sort)
        .flatMap((c) => {
          const name = c.label ?? (typeof c.header === "string" ? c.header : c.key);
          const sample = rows[0] ? c.sort!(rows[0]) : "";
          const [a, z] = typeof sample === "number" ? ["↑", "↓"] : ["A → Z", "Z → A"];
          return [
            { value: `${c.key}:1`, label: `${name} (${a})`, short: `${name} ${a}` },
            { value: `${c.key}:-1`, label: `${name} (${z})`, short: `${name} ${z}` },
          ];
        }),
    [columns, rows],
  );

  const n = sorted.length;
  const word = (k: number) => (k > 1 ? itemLabel[1] : itemLabel[0]);

  return (
    <div className={cn("ui-dt flex min-w-0 flex-col gap-3", className)}>
      {toolbar}

      <div className="flex flex-wrap items-center gap-1.5">
        {filters}
        <span className="ui-dt-desktop ml-auto text-[13px] text-muted" aria-live="polite">
          {n} {word(n)}
        </span>
      </div>

      {selectable && (
        <div className="ui-dt-mobile items-center justify-between gap-2.5">
          <Checkbox label="Tout sélectionner" checked={allOn} indeterminate={someOn} onChange={(e) => togglePage(e.target.checked)} className="text-[13px] font-medium" />
          {sortOptions.length > 0 && (
            <Select
              variant="filter"
              aria-label="Trier"
              prefix="Trier :"
              placeholder="Personnalisé"
              options={sortOptions}
              value={sort ? `${sort.key}:${sort.dir}` : ""}
              onChange={(v) => {
                const [key, d] = v.split(":");
                setSort({ key, dir: Number(d) as 1 | -1 });
                setPage(1);
              }}
            />
          )}
        </div>
      )}

      {selectable && sel.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[10px] bg-inverse px-3 py-2 text-[13px] font-semibold text-on-inverse">
          <span>
            {sel.size} {word(sel.size)} sélectionné{sel.size > 1 ? "s" : ""}
          </span>
          <div className="flex flex-wrap gap-1.5 [&>button]:h-[30px] [&>button]:cursor-pointer [&>button]:rounded-sm [&>button]:border [&>button]:border-on-inverse/30 [&>button]:bg-transparent [&>button]:px-2.5 [&>button]:text-xs [&>button]:font-medium [&>button]:text-on-inverse [&>button:hover]:bg-on-inverse/10">
            {bulkActions?.([...sel], clear)}
            <button type="button" onClick={clear} className="!border-0 !text-inverse-danger">
              Désélectionner
            </button>
          </div>
        </div>
      )}

      {n > 0 ? (
        <div className="ui-dt-wrap overflow-hidden rounded-[10px] border border-line bg-card">
          <table className="w-full table-fixed border-collapse text-sm">
            <caption className="sr-only">{caption}</caption>
            <thead>
              <tr>
                {selectable && (
                  <th scope="col" className="w-11 border-b border-r border-line bg-head p-0 text-center">
                    <Checkbox
                      aria-label="Tout sélectionner sur cette page"
                      checked={allOn}
                      indeterminate={someOn}
                      onChange={(e) => togglePage(e.target.checked)}
                      className="align-middle"
                    />
                  </th>
                )}
                {columns.map((c) => {
                  const active = sort?.key === c.key;
                  const inner = (
                    <>
                      {c.icon && <Icon name={c.icon} size={14} className="text-muted" />}
                      <span className={cn("ui-trunc", c.align === "right" && "ml-auto")}>{c.header}</span>
                      {c.sort && <Icon name="sort" size={12} className={cn("flex-none", c.align === "right" ? "" : "ml-auto", active ? "text-accent" : "text-faint")} />}
                    </>
                  );
                  const pad = "flex w-full min-w-0 items-center gap-1.5 border-0 bg-transparent px-3 py-2.5 text-left font-[inherit] text-inherit";
                  return (
                    <th
                      key={c.key}
                      scope="col"
                      data-hide={c.hide}
                      aria-sort={c.sort ? (active ? (sort!.dir > 0 ? "ascending" : "descending") : "none") : undefined}
                      style={c.width ? { width: c.width } : undefined}
                      className="overflow-hidden whitespace-nowrap border-b border-r border-line bg-head p-0 text-left text-[13px] font-medium text-ink-2 last:border-r-0"
                    >
                      {c.sort ? (
                        <button type="button" onClick={() => sortBy(c)} data-tip={`Trier par ${c.label ?? (typeof c.header === "string" ? c.header.toLowerCase() : c.key)}`} className={cn(pad, "cursor-pointer hover:bg-soft hover:text-ink")}>
                          {inner}
                        </button>
                      ) : (
                        <span className={pad}>{inner}</span>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {view.map((r) => {
                const id = getId(r);
                const on = sel.has(id);
                return (
                  <tr key={id} data-selected={on || undefined} className="group">
                    {selectable && (
                      <td data-role="check" className={cn("w-11 border-b border-r border-line-soft p-0 text-center align-middle group-last:border-b-0", on ? "bg-accent-50" : "group-hover:bg-head")}>
                        <Checkbox aria-label={`Sélectionner la ligne`} checked={on} onChange={(e) => toggleRow(id, e.target.checked)} className="align-middle" />
                      </td>
                    )}
                    {columns.map((c) => {
                      const role = c.mobile ?? "row";
                      if (role === "hidden") return null;
                      const label = c.label ?? (typeof c.header === "string" ? c.header : undefined);
                      return (
                        <td
                          key={c.key}
                          data-role={role}
                          data-hide={c.hide}
                          data-label={role === "row" ? label : undefined}
                          className={cn(
                            "overflow-hidden border-b border-r border-line-soft px-3 py-[9px] align-middle last:border-r-0 group-last:border-b-0",
                            c.align === "right" && "text-right",
                            on ? "bg-accent-50" : "group-hover:bg-head",
                          )}
                        >
                          {c.cell(r)}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        empty
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <span className="ui-dt-total flex-[1_1_auto] text-[13px] text-muted">{summary?.(sorted)}</span>
        <div className="flex items-center gap-2 text-[13px] text-muted">
          <span>Lignes</span>
          <Select
            variant="sm"
            aria-label="Lignes par page"
            options={perPageOptions.map((v) => ({ value: String(v), label: String(v) }))}
            value={String(per)}
            onChange={(v) => {
              setPer(Number(v));
              setPage(1);
            }}
          />
        </div>
        <span className="ui-dt-range whitespace-nowrap text-[13px] text-ink-2">{n ? `${start + 1}–${start + view.length} sur ${n}` : "0 résultat"}</span>
        <nav aria-label="Pagination du tableau" className="ml-auto flex items-center gap-1.5">
          <button type="button" className={cn(pageBtn, "h-[34px] min-w-9")} disabled={p <= 1} onClick={() => setPage(p - 1)} aria-label="Page précédente" data-tip="Page précédente">
            <Icon name="left" />
          </button>
          <span className="ui-dt-pages flex gap-1.5">
            {Array.from({ length: pages }, (_, i) => i + 1).map((k) => (
              <button
                key={k}
                type="button"
                className={cn(pageBtn, "h-[34px] min-w-9")}
                aria-current={k === p ? "page" : undefined}
                aria-label={`Page ${k}`}
                onClick={() => setPage(k)}
              >
                {String(k).padStart(2, "0")}
              </button>
            ))}
          </span>
          <span className="ui-dt-pagetxt whitespace-nowrap px-1.5 text-[13px] font-medium" aria-live="polite">
            Page {p} / {pages}
          </span>
          <button type="button" className={cn(pageBtn, "h-[34px] min-w-9")} disabled={p >= pages} onClick={() => setPage(p + 1)} aria-label="Page suivante" data-tip="Page suivante">
            <Icon name="right" />
          </button>
        </nav>
      </div>
    </div>
  );
}

/* --------------------- Petits éléments pour les cellules --------------------- */

/** Boutons d'action d'une ligne (s'élargissent dans la carte mobile). */
export function TableActions({ children }: { children: React.ReactNode }) {
  return <div className="ui-dt-act flex items-center justify-end gap-1">{children}</div>;
}

/** Bouton « Voir » : texte + icône, puis icône seule quand la place manque. */
export function TableViewButton({ label = "Voir", tip, href, onClick }: { label?: string; tip?: string; href?: string; onClick?: () => void }) {
  const cls =
    "ui-dt-act-btn inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-line-strong bg-card px-3 text-[13px] font-medium text-ink no-underline hover:bg-head";
  const inner = (
    <>
      <Icon name="eye" size={14} />
      <span className="ui-dt-act-label">{label}</span>
    </>
  );
  return href ? (
    <a href={href} className={cls} aria-label={tip} data-tip={tip}>
      {inner}
    </a>
  ) : (
    <button type="button" onClick={onClick} className={cls} aria-label={tip} data-tip={tip}>
      {inner}
    </button>
  );
}

/** Bouton d'icône d'une ligne (plus d'actions…). */
export function TableIconButton({ icon = "more", label, onClick }: { icon?: IconName; label: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      data-tip={label}
      className="ui-dt-act-icon inline-flex size-7 flex-none cursor-pointer items-center justify-center rounded-sm border-0 bg-transparent text-muted hover:bg-soft hover:text-ink"
    >
      <Icon name={icon} />
    </button>
  );
}
