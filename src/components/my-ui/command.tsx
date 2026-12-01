"use client";

import { Fragment, useEffect, useId, useMemo, useRef, useState } from "react";
import { Avatar, type AvatarTone } from "./avatar";
import { Dialog } from "./dialog";
import { Kbd } from "./field";
import { Icon, type IconName } from "./icon";
import { cn, norm, safeId } from "./lib/utils";

/*
  Palette de commandes (Ctrl K / ⌘K).
  const [open, setOpen] = useState(false);
  useHotkey("mod+k", () => setOpen(true));
  <CommandPalette open={open} onClose={() => setOpen(false)} groups={…} />
*/

export interface CommandItem {
  id: string;
  label: string;
  sub?: string;
  icon?: IconName;
  avatar?: { name: string; tone?: AvatarTone };
  /** Mots supplémentaires pour la recherche */
  keywords?: string;
  onSelect: () => void;
}
export interface CommandGroup {
  label: string;
  items: CommandItem[];
  /** N'apparaît que quand on tape quelque chose (ex. les élèves) */
  onlyWhenSearching?: boolean;
  max?: number;
}

/** Surligne la partie qui correspond à la recherche. */
export function Highlight({ text, query }: { text: string; query: string }) {
  const q = norm(query.trim());
  const i = q ? norm(text).indexOf(q) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-[2px] bg-accent-200 text-inherit">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

export function CommandPalette({
  open,
  onClose,
  groups,
  placeholder = "Rechercher un élève, une page, une action…",
}: {
  open: boolean;
  onClose: () => void;
  groups: CommandGroup[];
  placeholder?: string;
}) {
  const [q, setQ] = useState("");
  const [act, setAct] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const uid = `cmd${safeId(useId())}`;

  useEffect(() => {
    if (open) {
      setQ("");
      setAct(0);
      requestAnimationFrame(() => input.current?.focus());
    }
  }, [open]);

  const flat = useMemo(() => {
    const qq = norm(q.trim());
    const out: Array<CommandItem & { group: string }> = [];
    for (const g of groups) {
      if (g.onlyWhenSearching && !qq) continue;
      const hits = g.items.filter((it) => !qq || norm(`${it.label} ${it.sub ?? ""} ${it.keywords ?? ""}`).includes(qq));
      hits.slice(0, g.max ?? 99).forEach((it) => out.push({ ...it, group: g.label }));
    }
    return out;
  }, [q, groups]);

  useEffect(() => setAct(0), [q]);
  useEffect(() => {
    list.current?.querySelector(`#${uid}-o${act}`)?.scrollIntoView({ block: "nearest" });
  }, [act, uid]);

  const run = (i: number) => {
    const it = flat[i];
    if (!it) return;
    onClose();
    it.onSelect();
  };

  let lastGroup = "";
  return (
    <Dialog open={open} onClose={onClose} variant="palette" aria-label="Palette de commandes">
      <div className="flex items-center gap-2.5 border-b border-line px-4 py-3.5 text-muted">
        <Icon name="search" />
        <input
          ref={input}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setAct((a) => Math.min(flat.length - 1, a + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setAct((a) => Math.max(0, a - 1));
            } else if (e.key === "Enter") {
              e.preventDefault();
              run(act);
            }
          }}
          role="combobox"
          aria-expanded="true"
          aria-controls={`${uid}-list`}
          aria-autocomplete="list"
          aria-activedescendant={flat[act] ? `${uid}-o${act}` : undefined}
          aria-label="Rechercher"
          placeholder={placeholder}
          autoComplete="off"
          className="min-w-0 flex-1 border-0 bg-transparent text-[15px] text-ink outline-none placeholder:text-faint"
        />
        <Kbd>Échap</Kbd>
      </div>
      <ul ref={list} id={`${uid}-list`} role="listbox" aria-label="Résultats" className="m-0 max-h-[min(380px,55vh)] list-none overflow-auto p-1.5">
        {!flat.length && (
          <li role="presentation" className="px-4 py-7 text-center text-sm text-muted">
            Aucun résultat pour « {q} »
          </li>
        )}
        {flat.map((it, i) => {
          const head = it.group !== lastGroup;
          lastGroup = it.group;
          return (
            <Fragment key={it.id}>
            {head && (
              <li key={`g-${it.group}`} role="presentation" className="px-2.5 pb-1 pt-2.5 text-[11px] font-semibold uppercase tracking-[.04em] text-muted">
                {it.group}
              </li>
            )}
            <li
              id={`${uid}-o${i}`}
              role="option"
              aria-selected={i === act}
              onMouseMove={() => i !== act && setAct(i)}
              onClick={() => run(i)}
              className={cn("flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm", i === act && "bg-accent-100 text-accent-700")}
            >
              {it.avatar ? (
                <Avatar name={it.avatar.name} tone={it.avatar.tone} size="xs" />
              ) : (
                <span className="inline-flex size-7 flex-none items-center justify-center rounded-[7px] bg-soft text-ink-2">
                  <Icon name={it.icon ?? "right"} size={15} />
                </span>
              )}
              <span className="ui-trunc flex-[0_1_auto]">
                <Highlight text={it.label} query={q} />
              </span>
              {it.sub && <small className="ml-auto whitespace-nowrap pl-3 text-xs text-muted">{it.sub}</small>}
            </li>
            </Fragment>
          );
        })}
      </ul>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5 border-t border-line bg-head px-4 py-2.5 text-xs text-muted max-sm:hidden">
        <span>
          <Kbd>↑</Kbd> <Kbd>↓</Kbd> naviguer
        </span>
        <span>
          <Kbd>Entrée</Kbd> ouvrir
        </span>
        <span>
          <Kbd>Échap</Kbd> fermer
        </span>
      </div>
    </Dialog>
  );
}
