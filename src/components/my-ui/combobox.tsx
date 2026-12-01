"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Avatar, type AvatarTone } from "./avatar";
import { Highlight } from "./command";
import { useField } from "./field";
import { Icon, type IconName } from "./icon";
import { useTooltip } from "./tooltip";
import { popupClass, useAnchoredPopup } from "./lib/popup";
import { cn, norm, safeId } from "./lib/utils";

/*
  Liste déroulante avec recherche, pour les longues listes (élèves, enseignants).
  Ouvrir : clic, Entrée, Espace, ↓ ou une lettre (qui démarre la recherche).
  Dans la recherche : ↑ ↓ pour choisir, Entrée pour valider, Échap pour fermer.
  En choix multiple, la liste reste ouverte et Entrée coche / décoche.
*/

export interface ComboOption {
  value: string;
  label: string;
  /** Deuxième ligne : classe, matricule… */
  sub?: string;
  /** Mots en plus pour la recherche (matricule, téléphone…) */
  keywords?: string;
  avatar?: { name: string; tone?: AvatarTone };
  disabled?: boolean;
}

interface Base {
  options: ComboOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  /** « 3 élèves » en choix multiple */
  plural?: string;
  icon?: IconName;
  /** Nombre maximum de résultats affichés (les longues listes restent rapides) */
  limit?: number;
  invalid?: boolean;
  disabled?: boolean;
  name?: string;
  id?: string;
  className?: string;
  "aria-label"?: string;
}
export interface ComboboxSingleProps extends Base {
  multiple?: false;
  value?: string;
  defaultValue?: string;
  onChange?: (v: string) => void;
}
export interface ComboboxMultiProps extends Base {
  multiple: true;
  value?: string[];
  defaultValue?: string[];
  onChange?: (v: string[]) => void;
}
export type ComboboxProps = ComboboxSingleProps | ComboboxMultiProps;

const arr = (v: string | string[] | undefined) => (v === undefined ? undefined : Array.isArray(v) ? v : v ? [v] : []);

export function Combobox(props: ComboboxProps) {
  const { options, placeholder = "Choisir…", searchPlaceholder = "Rechercher…", emptyText = "Aucun résultat.", plural, icon, limit = 100, disabled, name, className } = props;
  const multi = props.multiple === true;
  const field = useField();
  const tip = useTooltip();
  const uid = safeId(useId());
  const btnId = props.id ?? field?.id ?? `cb${uid}`;
  const listId = `${btnId}-list`;
  const invalid = props.invalid ?? field?.invalid;

  const controlled = props.value !== undefined;
  const [inner, setInner] = useState<string[]>(() => arr(props.defaultValue) ?? []);
  const selected = controlled ? arr(props.value)! : inner;

  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [act, setAct] = useState(0);
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  const close = useCallback((focus?: boolean) => {
    setOpen(false);
    if (focus) btn.current?.focus();
  }, []);
  const { host, up } = useAnchoredPopup({ open, anchorRef: btn, popRef: pop, onClose: close });

  const matches = useMemo(() => {
    const qq = norm(q.trim());
    const all = qq ? options.filter((o) => norm(`${o.label} ${o.sub ?? ""} ${o.keywords ?? ""}`).includes(qq)) : options;
    return all;
  }, [q, options]);
  const shown = matches.slice(0, limit);

  const openWith = (text = "") => {
    if (disabled) return;
    tip.hide();
    setQ(text);
    const i = options.findIndex((o) => o.value === selected[0]);
    setAct(text ? 0 : Math.max(0, i));
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => {
      input.current?.focus();
      list.current?.querySelector(`#${btnId}-o${act}`)?.scrollIntoView({ block: "center" });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, host]);

  const go = (i: number) => {
    const n = Math.max(0, Math.min(shown.length - 1, i));
    setAct(n);
    requestAnimationFrame(() => list.current?.querySelector(`#${btnId}-o${n}`)?.scrollIntoView({ block: "nearest" }));
  };

  const commit = (o: ComboOption | undefined) => {
    if (!o || o.disabled) return;
    let next: string[];
    if (multi) next = selected.includes(o.value) ? selected.filter((v) => v !== o.value) : [...selected, o.value];
    else next = [o.value];
    if (!controlled) setInner(next);
    if (multi) (props as ComboboxMultiProps).onChange?.(next);
    else {
      (props as ComboboxSingleProps).onChange?.(next[0]);
      close(true);
    }
  };

  const chosen = options.filter((o) => selected.includes(o.value));
  const text = !chosen.length ? placeholder : !multi || chosen.length === 1 ? chosen[0].label : `${chosen.length} ${plural ?? "choisis"}`;
  const first = chosen[0];

  return (
    <div className={cn("relative min-w-0", className)}>
      {name && (selected.length ? selected : [""]).map((v, i) => <input key={i} type="hidden" name={name} value={v} />)}
      <button
        ref={btn}
        id={btnId}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? `${btnId}-pop` : undefined}
        aria-labelledby={field && !props.id && !props["aria-label"] ? `${btnId}-label ${btnId}` : undefined}
        aria-label={props["aria-label"]}
        aria-describedby={field?.describedBy}
        aria-invalid={invalid || undefined}
        disabled={disabled}
        onClick={() => (open ? close() : openWith())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openWith();
          } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            openWith(e.key);
          }
        }}
        className={cn(
          "flex h-10 w-full cursor-pointer items-center gap-2 rounded-md border border-line-strong bg-card pl-3 pr-2.5 text-left text-sm font-normal text-ink outline-none transition-[border-color,box-shadow]",
          "hover:border-[color-mix(in_srgb,var(--line-strong)_70%,var(--ink))]",
          invalid && "border-danger hover:border-danger",
          "focus-visible:border-accent focus-visible:shadow-[0_0_0_3px_var(--accent-200)] aria-expanded:border-accent aria-expanded:shadow-[0_0_0_3px_var(--accent-200)]",
          "disabled:cursor-not-allowed disabled:border-line disabled:bg-soft disabled:text-muted",
        )}
      >
        {icon && <Icon name={icon} className="text-muted" />}
        {!multi && first?.avatar && <Avatar name={first.avatar.name} tone={first.avatar.tone} size="xs" />}
        <span className={cn("min-w-0 flex-1 truncate", !chosen.length && "text-faint")}>{text}</span>
        <Icon name="down" className={cn("text-muted transition-transform", open && "rotate-180")} />
      </button>

      {open &&
        host &&
        createPortal(
          <div
            ref={pop}
            id={`${btnId}-pop`}
            role="dialog"
            aria-label={props["aria-label"] ?? "Rechercher"}
            className={cn(popupClass, "flex w-max min-w-[260px] flex-col overflow-hidden", up ? "animate-pop-up" : "animate-pop-in")}
          >
            <div className="flex items-center gap-2 border-b border-line px-3 py-2.5 text-muted">
              <Icon name="search" size={15} />
              <input
                ref={input}
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setAct(0);
                  if (list.current) list.current.scrollTop = 0;
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    go(act + 1);
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    go(act - 1);
                  } else if (e.key === "Home" && !q) {
                    e.preventDefault();
                    go(0);
                  } else if (e.key === "End" && !q) {
                    e.preventDefault();
                    go(shown.length - 1);
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    commit(shown[act]);
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    e.stopPropagation();
                    close(true);
                  } else if (e.key === "Tab") close();
                }}
                role="combobox"
                aria-expanded="true"
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={shown[act] ? `${btnId}-o${act}` : undefined}
                aria-label={searchPlaceholder}
                placeholder={searchPlaceholder}
                autoComplete="off"
                className="min-w-0 flex-1 border-0 bg-transparent text-sm text-ink outline-none placeholder:text-faint"
              />
              {multi && selected.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (!controlled) setInner([]);
                    (props as ComboboxMultiProps).onChange?.([]);
                    input.current?.focus();
                  }}
                  className="flex-none cursor-pointer border-0 bg-transparent p-0 text-xs font-semibold text-accent-700"
                >
                  Tout retirer
                </button>
              )}
            </div>
            <ul
              ref={list}
              id={listId}
              role="listbox"
              aria-multiselectable={multi || undefined}
              onMouseDown={(e) => e.preventDefault()}
              className="m-0 max-h-[min(300px,45vh)] list-none overflow-y-auto overscroll-contain p-1"
            >
              {!shown.length && (
                <li role="presentation" className="px-2.5 py-6 text-center text-muted">
                  {emptyText}
                </li>
              )}
              {shown.map((o, i) => {
                const on = selected.includes(o.value);
                return (
                  <li
                    key={o.value}
                    id={`${btnId}-o${i}`}
                    role="option"
                    aria-selected={on}
                    aria-disabled={o.disabled || undefined}
                    onMouseMove={() => i !== act && setAct(i)}
                    onClick={() => {
                      setAct(i);
                      commit(o);
                      if (multi) input.current?.focus();
                    }}
                    className={cn(
                      "flex min-h-[38px] cursor-default select-none items-center gap-2.5 rounded-sm px-2.5 py-1.5",
                      i === act && !o.disabled && "bg-accent-100",
                      o.disabled && "cursor-not-allowed text-faint",
                    )}
                  >
                    {multi && (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "inline-flex size-4 flex-none items-center justify-center rounded border-[1.5px]",
                          on ? "border-accent bg-accent text-on-accent" : "border-line-strong bg-card text-transparent",
                        )}
                      >
                        <Icon name="check" size={11} strokeWidth={3} />
                      </span>
                    )}
                    {o.avatar && <Avatar name={o.avatar.name} tone={o.avatar.tone} size="xs" />}
                    <span className="min-w-0 flex-1">
                      <span className={cn("ui-trunc", !multi && on && "font-semibold text-accent-700")}>
                        <Highlight text={o.label} query={q} />
                      </span>
                      {o.sub && <small className="ui-trunc text-xs text-muted">{o.sub}</small>}
                    </span>
                    {!multi && <Icon name="check" size={15} strokeWidth={2.4} className={cn("text-accent", on ? "opacity-100" : "opacity-0")} />}
                  </li>
                );
              })}
            </ul>
            <div className="flex items-center justify-between gap-2 border-t border-line bg-head px-3 py-2 text-xs text-muted">
              <span aria-live="polite">
                {matches.length > limit ? `${limit} sur ${matches.length} — affinez la recherche` : `${matches.length} résultat${matches.length > 1 ? "s" : ""}`}
              </span>
              {multi && <span>{selected.length} choisi{selected.length > 1 ? "s" : ""}</span>}
            </div>
          </div>,
          host,
        )}
    </div>
  );
}
