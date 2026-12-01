"use client";

import { useId, useState } from "react";
import { Avatar, type AvatarTone } from "./avatar";
import { Count } from "./badge";
import { Kbd } from "./field";
import { Icon, type IconName } from "./icon";
import { cn } from "./lib/utils";

/* ----------------------------- Menu latéral ----------------------------- */

export function Sidebar({ className, children }: { className?: string; children: React.ReactNode }) {
  return <aside className={cn("flex flex-col gap-3 rounded-lg border border-line bg-card p-3", className)}>{children}</aside>;
}

export function SearchButton({ onClick, label = "Rechercher", shortcut = "Ctrl K" }: { onClick?: () => void; label?: string; shortcut?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-line bg-card px-2.5 text-sm text-muted hover:bg-head"
    >
      <Icon name="search" />
      {label}
      <Kbd className="ml-auto">{shortcut}</Kbd>
    </button>
  );
}

export function NavGroup({ label, action, className, children }: { label?: React.ReactNode; action?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <nav className={cn("flex flex-col gap-0.5", className)} aria-label={typeof label === "string" ? label : undefined}>
      {label && (
        <span className="flex items-center justify-between px-2.5 py-1 text-xs font-semibold text-muted">
          {label}
          {action}
        </span>
      )}
      {children}
    </nav>
  );
}

export function NavItem({
  icon,
  dot,
  href = "#",
  current,
  count,
  onClick,
  children,
}: {
  icon?: IconName;
  /** Pastille de couleur à la place de l'icône (listes enregistrées) */
  dot?: string;
  href?: string;
  current?: boolean;
  count?: React.ReactNode;
  onClick?: (e: React.MouseEvent) => void;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      onClick={onClick}
      aria-current={current ? "page" : undefined}
      className={cn(
        "flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-sm font-medium text-ink-2 no-underline hover:bg-soft",
        "aria-[current=page]:bg-accent-100 aria-[current=page]:text-accent-700",
      )}
    >
      {icon && <Icon name={icon} size={18} />}
      {dot && <i className="mx-[5px] size-2 flex-none rounded-full" style={{ background: dot }} />}
      <span className="ui-trunc flex-1">{children}</span>
      {count != null && <Count className="ml-auto">{count}</Count>}
    </a>
  );
}

/** Rail d'icônes (menu réduit). */
export function IconRail({ items, className }: { items: Array<{ icon: IconName; label: string; href?: string; current?: boolean }>; className?: string }) {
  return (
    <nav className={cn("flex gap-1.5 px-1", className)} aria-label="Menu réduit">
      {items.map((it) => (
        <a
          key={it.label}
          href={it.href ?? "#"}
          aria-label={it.label}
          data-tip={it.label}
          aria-current={it.current ? "page" : undefined}
          className="inline-flex size-9 items-center justify-center rounded-full text-muted hover:bg-soft hover:text-ink aria-[current=page]:bg-card aria-[current=page]:text-accent aria-[current=page]:shadow-[0_1px_3px_rgb(0_0_0/.12),0_0_0_1px_var(--line)]"
        >
          <Icon name={it.icon} size={17} />
        </a>
      ))}
    </nav>
  );
}

/* ----------------------------- Fil d'Ariane ----------------------------- */

export function Breadcrumbs({ items, className }: { items: Array<{ label: string; href?: string }>; className?: string }) {
  return (
    <nav aria-label="Fil d'Ariane" className={cn("flex flex-wrap items-center gap-2 text-sm", className)}>
      {items.map((it, i) => {
        const last = i === items.length - 1;
        return (
          <span key={i} className="flex items-center gap-2">
            {last ? (
              <b aria-current="page" className="font-semibold">
                {it.label}
              </b>
            ) : (
              <a href={it.href ?? "#"} className="text-muted no-underline hover:text-ink">
                {it.label}
              </a>
            )}
            {!last && <i className="not-italic text-faint">/</i>}
          </span>
        );
      })}
    </nav>
  );
}

/* --------------------------------- Onglets -------------------------------- */

export interface TabItem<V extends string = string> {
  value: V;
  label: React.ReactNode;
  count?: React.ReactNode;
  icon?: IconName;
}

/** Onglets soulignés. Flèches gauche / droite pour passer d'un onglet à l'autre. */
export function Tabs<V extends string>({
  items,
  value,
  onChange,
  label,
  className,
}: {
  items: TabItem<V>[];
  value: V;
  onChange: (v: V) => void;
  label: string;
  className?: string;
}) {
  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const i = items.findIndex((t) => t.value === value);
    let n = -1;
    if (e.key === "ArrowRight") n = (i + 1) % items.length;
    else if (e.key === "ArrowLeft") n = (i - 1 + items.length) % items.length;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = items.length - 1;
    if (n < 0) return;
    e.preventDefault();
    onChange(items[n].value);
    (e.currentTarget.querySelectorAll("[role=tab]")[n] as HTMLElement | undefined)?.focus();
  };
  return (
    <div role="tablist" aria-label={label} onKeyDown={onKey} className={cn("flex gap-5 overflow-x-auto border-b border-line [scrollbar-width:none]", className)}>
      {items.map((t) => {
        const on = t.value === value;
        return (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(t.value)}
            className={cn(
              "inline-flex flex-none cursor-pointer items-center gap-1.5 border-0 border-b-2 border-transparent bg-transparent px-0 pb-2.5 pt-0 font-medium text-muted",
              "hover:text-ink aria-selected:border-accent aria-selected:font-semibold aria-selected:text-ink",
            )}
          >
            {t.icon && <Icon name={t.icon} size={15} />}
            {t.label}
            {t.count != null && <Count>{t.count}</Count>}
          </button>
        );
      })}
    </div>
  );
}

/** Onglet de fiche ouverte (comme un navigateur). */
export function OpenTab({
  label,
  initials,
  tone = "green",
  active,
  onClose,
  onClick,
}: {
  label: string;
  initials?: string;
  tone?: AvatarTone;
  active?: boolean;
  onClose?: () => void;
  onClick?: () => void;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-8 items-center gap-2 rounded-full border border-line pl-1.5 pr-2 text-[13px]",
        active ? "bg-card font-medium text-ink" : "bg-head text-ink-2",
      )}
    >
      <button type="button" onClick={onClick} className="inline-flex cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-inherit">
        <Avatar name={label} initials={initials} tone={active ? "accent" : tone} size="xs" className="size-5 text-[9px]" />
        {label}
      </button>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label={`Fermer l'onglet ${label}`}
          data-tip="Fermer l'onglet"
          className="inline-flex cursor-pointer border-0 bg-transparent p-0.5 text-muted hover:text-ink"
        >
          <Icon name="x" size={12} />
        </button>
      )}
    </span>
  );
}

/* --------------------------------- Étapes --------------------------------- */

export function Steps({ steps, current, className }: { steps: Array<{ label: string }>; current: number; className?: string }) {
  return (
    <ol className={cn("m-0 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-4", className)}>
      {steps.map((s, i) => {
        const state = i < current ? "done" : i === current ? "cur" : "todo";
        return (
          <li key={s.label} className="flex flex-col gap-1.5" aria-current={state === "cur" ? "step" : undefined}>
            <i className={cn("h-1 rounded-full", state === "done" ? "bg-accent" : state === "cur" ? "bg-accent-300" : "bg-line")} />
            <b className={cn("text-[13px] font-semibold", state === "todo" && "text-muted")}>{s.label}</b>
            <span className="text-xs text-muted">{state === "done" ? "Terminé" : state === "cur" ? "En cours" : "À faire"}</span>
          </li>
        );
      })}
    </ol>
  );
}

/* ------------------------------- Pagination ------------------------------- */

export const pageBtn =
  "inline-flex h-9 min-w-10 cursor-pointer items-center justify-center rounded-md border border-line-strong bg-card px-2 text-[13px] font-medium text-ink-2 tabular-nums hover:bg-head " +
  "aria-[current=page]:border-accent aria-[current=page]:bg-accent aria-[current=page]:text-on-accent disabled:cursor-not-allowed disabled:opacity-45";

/** Liste des pages à afficher : 1 2 3 … 26 */
export function pageList(page: number, pages: number): Array<number | "…"> {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const set = new Set([1, 2, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  if (page <= 3) [3].forEach((n) => set.add(n));
  const arr = [...set].sort((a, b) => a - b);
  const out: Array<number | "…"> = [];
  arr.forEach((n, i) => {
    if (i && n - arr[i - 1] > 1) out.push("…");
    out.push(n);
  });
  return out;
}

export function Pagination({
  page,
  pages,
  onChange,
  total,
  perPage = 10,
  showJump = true,
  className,
}: {
  page: number;
  pages: number;
  onChange: (p: number) => void;
  total?: number;
  perPage?: number;
  showJump?: boolean;
  className?: string;
}) {
  const [jump, setJump] = useState("");
  const jumpId = `pg${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <nav aria-label="Pagination" className={cn("flex flex-wrap items-center gap-2", className)}>
      <button type="button" className={pageBtn} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Page précédente" data-tip="Page précédente">
        <Icon name="left" />
      </button>
      {pageList(page, pages).map((p, i) =>
        p === "…" ? (
          <span key={`e${i}`} className="text-muted">
            …
          </span>
        ) : (
          <button key={p} type="button" className={pageBtn} aria-current={p === page ? "page" : undefined} aria-label={`Page ${p}`} onClick={() => onChange(p)}>
            {pad(p)}
          </button>
        ),
      )}
      <button type="button" className={pageBtn} disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Page suivante" data-tip="Page suivante">
        <Icon name="right" />
      </button>
      {(total != null || showJump) && (
        <div className="ml-auto flex flex-wrap items-center gap-4 text-sm max-sm:ml-0 max-sm:w-full max-sm:justify-between">
          {total != null && (
            <span>
              Résultats {(page - 1) * perPage + 1}–{Math.min(total, page * perPage)} sur {total}
            </span>
          )}
          {showJump && (
            <form
              className="flex items-center gap-2 font-medium"
              onSubmit={(e) => {
                e.preventDefault();
                const n = parseInt(jump, 10);
                if (n >= 1 && n <= pages) onChange(n);
                setJump("");
              }}
            >
              <label htmlFor={jumpId}>Aller à :</label>
              <input
                id={jumpId}
                value={jump}
                onChange={(e) => setJump(e.target.value.replace(/\D/g, ""))}
                inputMode="numeric"
                placeholder="N° de page"
                className="h-9 w-[130px] rounded-md border border-line-strong bg-card px-3 text-[13px] font-normal text-ink outline-none placeholder:text-faint focus:border-accent focus:shadow-[0_0_0_3px_var(--accent-200)]"
              />
            </form>
          )}
        </div>
      )}
    </nav>
  );
}
