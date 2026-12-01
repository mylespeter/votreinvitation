"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Avatar, type AvatarTone } from "./avatar";
import { useField } from "./field";
import { Icon, type IconName } from "./icon";
import { useTooltip } from "./tooltip";
import { cn, norm, safeId } from "./lib/utils";

/*
  Liste déroulante qui se comporte comme un vrai <select> :
  clic, ↑ ↓ (même fermée), Home/End, PageUp/PageDown, Entrée, Espace, Échap, Tab,
  lettres pour sauter (« 8 » → 8e EB A), groupes, options désactivées, choix multiple.
  Le menu s'ouvre vers le haut quand il manque de place et reste dans la fenêtre
  <dialog> ouverte quand il y en a une.
*/

export interface SelectOption {
  value: string;
  label: string;
  /** Texte court affiché dans le bouton une fois choisi */
  short?: string;
  /** Détail à droite (effectif, catégorie…) */
  meta?: string;
  /** Pastille de couleur (CSS : "#e5484d", "var(--ok)") */
  dot?: string;
  /** Initiales d'avatar */
  avatar?: string;
  avatarTone?: AvatarTone;
  disabled?: boolean;
}
export interface SelectGroup {
  group: string;
  options: SelectOption[];
  disabled?: boolean;
}
export type SelectItems = Array<SelectOption | SelectGroup>;

interface BaseProps {
  options: SelectItems;
  placeholder?: string;
  /** Texte avant la valeur : « Statut : » */
  prefix?: string;
  /** Mot pour « 3 matières » en choix multiple */
  plural?: string;
  /** default : champ de formulaire · filter : pilule de filtre · sm : compact */
  variant?: "default" | "filter" | "sm";
  icon?: IconName;
  invalid?: boolean;
  disabled?: boolean;
  /** Nom pour l'envoi de formulaire (champ caché) */
  name?: string;
  required?: boolean;
  id?: string;
  className?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
}
export interface SingleSelectProps extends BaseProps {
  multiple?: false;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
}
export interface MultiSelectProps extends BaseProps {
  multiple: true;
  value?: string[];
  defaultValue?: string[];
  onChange?: (value: string[]) => void;
}
export type SelectProps = SingleSelectProps | MultiSelectProps;

interface Row {
  kind: "opt";
  opt: SelectOption;
  off: boolean;
  i: number;
}
interface GroupRow {
  kind: "group";
  label: string;
}

const toArr = (v: string | string[] | undefined): string[] | undefined => (v === undefined ? undefined : Array.isArray(v) ? v : [v]);

export function Select(props: SelectProps) {
  const {
    options,
    placeholder,
    prefix,
    plural,
    variant = "default",
    icon,
    disabled,
    name,
    required,
    className,
  } = props;
  const multi = props.multiple === true;
  const field = useField();
  const tip = useTooltip();
  const uid = safeId(useId());
  const btnId = props.id ?? field?.id ?? `cs${uid}`;
  const listId = `${btnId}-list`;
  const labelId = field && !props.id && !props["aria-label"] ? `${btnId}-label` : undefined;
  const invalid = props.invalid ?? field?.invalid;

  // Valeur contrôlée ou interne
  const controlled = props.value !== undefined;
  const [inner, setInner] = useState<string[]>(() => toArr(props.defaultValue) ?? []);
  const selected = controlled ? toArr(props.value)! : inner;

  const { rows, flat } = useMemo(() => {
    const rows: Array<Row | GroupRow> = [];
    const flat: Row[] = [];
    const push = (opt: SelectOption, groupOff: boolean) => {
      const r: Row = { kind: "opt", opt, off: !!opt.disabled || groupOff, i: flat.length };
      rows.push(r);
      flat.push(r);
    };
    for (const it of options) {
      if ("group" in it) {
        rows.push({ kind: "group", label: it.group });
        it.options.forEach((o) => push(o, !!it.disabled));
      } else push(it, false);
    }
    return { rows, flat };
  }, [options]);

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [up, setUp] = useState(false);
  const [host, setHost] = useState<Element | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const buf = useRef("");
  const bufT = useRef(0);

  const isSel = useCallback((v: string) => selected.includes(v), [selected]);
  const enabled = useMemo(() => flat.filter((r) => !r.off), [flat]);
  const firstChosen = flat.find((r) => isSel(r.opt.value));

  /* ---------- Texte du bouton ---------- */
  const chosenOpts = flat.filter((r) => isSel(r.opt.value)).map((r) => r.opt);
  let text: string;
  let isPh = false;
  if (!chosenOpts.length) {
    text = placeholder ?? "Choisir…";
    isPh = true;
  } else if (!multi || chosenOpts.length === 1) text = chosenOpts[0].short ?? chosenOpts[0].label;
  else text = `${chosenOpts.length} ${plural ?? "choisis"}`;
  const hasValue = chosenOpts.some((o) => o.value !== "");

  /* ---------- Changement de valeur ---------- */
  const commit = useCallback(
    (r: Row | undefined) => {
      if (!r || r.off) return;
      let next: string[];
      if (multi) next = isSel(r.opt.value) ? selected.filter((v) => v !== r.opt.value) : [...selected, r.opt.value];
      else {
        if (isSel(r.opt.value)) return;
        next = [r.opt.value];
      }
      if (!controlled) setInner(next);
      if (multi) (props as MultiSelectProps).onChange?.(next);
      else (props as SingleSelectProps).onChange?.(next[0]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [multi, selected, controlled, isSel, props.onChange],
  );

  /* ---------- Navigation ---------- */
  const move = (d: number | "first" | "last"): Row | undefined => {
    if (!enabled.length) return undefined;
    const ref = open ? flat[active] : firstChosen;
    let i = ref ? enabled.indexOf(ref) : -1;
    if (d === "first") i = 0;
    else if (d === "last") i = enabled.length - 1;
    else i = i < 0 ? (d > 0 ? 0 : enabled.length - 1) : Math.max(0, Math.min(enabled.length - 1, i + d));
    return enabled[i];
  };
  const typeahead = (ch: string): Row | undefined => {
    buf.current += norm(ch);
    clearTimeout(bufT.current);
    bufT.current = window.setTimeout(() => (buf.current = ""), 700);
    const b = buf.current;
    const ref = open ? flat[active] : firstChosen;
    const i = ref ? enabled.indexOf(ref) : -1;
    const same = b.split("").every((c) => c === b[0]);
    const q = same ? b[0] : b;
    const start = same ? i + 1 : Math.max(i, 0);
    for (let k = 0; k < enabled.length; k++) {
      const r = enabled[(((start + k) % enabled.length) + enabled.length) % enabled.length];
      if (norm(r.opt.label).startsWith(q)) return r;
    }
    return undefined;
  };

  /* ---------- Ouverture / fermeture ---------- */
  const doOpen = () => {
    if (open || disabled) return;
    tip.hide();
    setHost(btnRef.current?.closest("dialog[open]") ?? document.body);
    const cur = firstChosen && !firstChosen.off ? firstChosen : enabled[0];
    setActive(cur ? cur.i : -1);
    setOpen(true);
  };
  const close = useCallback((focus?: boolean) => {
    setOpen(false);
    setActive(-1);
    if (focus) btnRef.current?.focus();
  }, []);

  /* ---------- Placement (position: fixed, retourné vers le haut si besoin) ---------- */
  const place = useCallback(() => {
    const btn = btnRef.current;
    const pop = popRef.current;
    const list = listRef.current;
    if (!btn || !pop || !list) return;
    const r = btn.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const m = 8;
    if (r.bottom < 0 || r.top > vh) return close();
    pop.style.minWidth = `${r.width}px`;
    pop.style.maxWidth = `${vw - 2 * m}px`;
    pop.style.left = "0px";
    pop.style.top = "0px";
    list.style.maxHeight = "";
    const below = vh - r.bottom - m - 4;
    const above = r.top - m - 4;
    const natural = pop.offsetHeight;
    const goUp = natural > below && above > below;
    const room = goUp ? above : below;
    if (natural > room) list.style.maxHeight = `${Math.max(120, room - (natural - list.offsetHeight))}px`;
    const h = pop.offsetHeight;
    const w = pop.offsetWidth;
    pop.style.top = `${goUp ? r.top - 4 - h : r.bottom + 4}px`;
    pop.style.left = `${Math.max(m, Math.min(r.left, vw - w - m))}px`;
    setUp(goUp);
  }, [close]);

  useLayoutEffect(() => {
    if (!open) return;
    place();
    // centre l'option choisie
    const list = listRef.current;
    const li = active >= 0 ? (document.getElementById(`${btnId}-o${active}`) as HTMLElement | null) : null;
    if (list) list.scrollTop = li ? li.offsetTop - list.clientHeight / 2 + li.offsetHeight / 2 : 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, host]);

  useEffect(() => {
    if (!open) return;
    const onScroll = (e: Event) => {
      if (popRef.current?.contains(e.target as Node)) return;
      place();
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (btnRef.current?.contains(t) || popRef.current?.contains(t)) return;
      close();
    };
    const onFocus = (e: FocusEvent) => {
      const t = e.target as Node;
      if (btnRef.current?.contains(t) || popRef.current?.contains(t)) return;
      close();
    };
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", place);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("focusin", onFocus);
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", place);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("focusin", onFocus);
    };
  }, [open, place, close]);

  const scrollIntoList = (i: number) => {
    const list = listRef.current;
    const li = document.getElementById(`${btnId}-o${i}`);
    if (!list || !li) return;
    const top = li.offsetTop;
    const h = li.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (top + h > list.scrollTop + list.clientHeight) list.scrollTop = top + h - list.clientHeight;
  };
  const focusRow = (r: Row | undefined) => {
    if (!r) return;
    setActive(r.i);
    requestAnimationFrame(() => scrollIntoList(r.i));
  };

  /* ---------- Clavier ---------- */
  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const k = e.key;
    const plain = !e.ctrlKey && !e.metaKey && !e.altKey;
    let r: Row | undefined;
    if (!open) {
      if (k === " " || k === "Enter" || k === "F4" || (e.altKey && (k === "ArrowDown" || k === "ArrowUp")) || (multi && (k === "ArrowDown" || k === "ArrowUp"))) {
        e.preventDefault();
        doOpen();
        return;
      }
      if (k === "ArrowDown") r = move(1);
      else if (k === "ArrowUp") r = move(-1);
      else if (k === "Home") r = move("first");
      else if (k === "End") r = move("last");
      else if (k === "PageDown") r = move(8);
      else if (k === "PageUp") r = move(-8);
      else if (k.length === 1 && plain) r = typeahead(k);
      else return;
      e.preventDefault();
      if (r && !multi) commit(r);
      return;
    }
    if (k === "Escape") {
      e.preventDefault();
      e.stopPropagation(); // ne ferme pas la fenêtre <dialog> autour
      close();
      return;
    }
    if (k === "Tab") {
      if (!multi && active >= 0) commit(flat[active]);
      close();
      return;
    }
    if (k === "Enter" || (k === " " && !buf.current) || (e.altKey && (k === "ArrowDown" || k === "ArrowUp"))) {
      e.preventDefault();
      if (multi && k === " ") return commit(flat[active]);
      if (!multi && active >= 0) commit(flat[active]);
      close();
      return;
    }
    if (k === "ArrowDown") r = move(1);
    else if (k === "ArrowUp") r = move(-1);
    else if (k === "Home") r = move("first");
    else if (k === "End") r = move("last");
    else if (k === "PageDown") r = move(8);
    else if (k === "PageUp") r = move(-8);
    else if (k.length === 1 && plain) r = typeahead(k);
    else return;
    e.preventDefault();
    focusRow(r);
  };

  const isFilter = variant === "filter";
  const compact = variant === "filter" || variant === "sm";

  return (
    <div className={cn("relative min-w-0 max-w-full align-middle", compact ? "inline-block" : "block", className)}>
      {name &&
        (selected.length ? selected : [""]).map((v, i) => <input key={i} type="hidden" name={name} value={v} required={required} />)}
      <button
        ref={btnRef}
        id={btnId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-labelledby={labelId}
        aria-label={props["aria-label"]}
        aria-describedby={props["aria-describedby"] ?? field?.describedBy}
        aria-invalid={invalid || undefined}
        aria-activedescendant={open && active >= 0 ? `${btnId}-o${active}` : undefined}
        disabled={disabled}
        onClick={() => (open ? close() : doOpen())}
        onKeyDown={onKeyDown}
        className={cn(
          "flex w-full cursor-pointer items-center rounded-md border text-left outline-none transition-[border-color,box-shadow]",
          compact
            ? "w-auto max-w-[260px] gap-1.5 pl-2.5 pr-2 text-[13px] font-medium"
            : "h-10 gap-2 border-line-strong bg-card pl-3 pr-2.5 text-sm font-normal text-ink hover:border-[color-mix(in_srgb,var(--line-strong)_70%,var(--ink))]",
          variant === "sm" && "h-8 border-line bg-card text-ink",
          isFilter && "h-[30px]",
          isFilter && (hasValue ? "border-transparent bg-accent-100 text-accent-700" : "border-line bg-card text-ink-2"),
          invalid && "border-danger hover:border-danger focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--danger)_25%,transparent)]",
          "focus-visible:border-accent focus-visible:shadow-[0_0_0_3px_var(--accent-200)] aria-expanded:border-accent aria-expanded:shadow-[0_0_0_3px_var(--accent-200)]",
          "disabled:cursor-not-allowed disabled:border-line disabled:bg-soft disabled:text-muted",
        )}
      >
        {icon && <Icon name={icon} size={compact ? 14 : 16} className="text-muted" />}
        {prefix && <span className={cn("flex-none font-normal", isFilter && hasValue ? "text-accent-700" : "text-muted")}>{prefix}</span>}
        <span
          className={cn(
            "min-w-0 flex-1 truncate",
            isPh && "text-faint",
            isFilter && !hasValue && "font-normal text-muted",
          )}
        >
          {text}
        </span>
        <Icon
          name="down"
          size={compact ? 14 : 16}
          className={cn("transition-transform", open && "rotate-180", isFilter && hasValue ? "text-accent-700" : "text-muted")}
        />
      </button>

      {open &&
        host &&
        createPortal(
          <div
            ref={popRef}
            onMouseDown={(e) => e.preventDefault()}
            className={cn(
              "fixed left-0 top-0 z-[60] w-max rounded-[10px] border border-line bg-card p-1 text-[13px] font-normal text-ink shadow-menu",
              up ? "animate-pop-up" : "animate-pop-in",
            )}
          >
            <ul
              ref={listRef}
              id={listId}
              role="listbox"
              aria-multiselectable={multi || undefined}
              aria-labelledby={labelId}
              aria-label={labelId ? undefined : props["aria-label"]}
              className="relative m-0 max-h-[300px] list-none overflow-y-auto overscroll-contain p-0"
            >
              {rows.map((row, k) =>
                row.kind === "group" ? (
                  <li key={`g${k}`} role="presentation" className="px-2.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[.04em] text-muted">
                    {row.label}
                  </li>
                ) : (
                  <li
                    key={row.opt.value + k}
                    id={`${btnId}-o${row.i}`}
                    role="option"
                    aria-selected={isSel(row.opt.value)}
                    aria-disabled={row.off || undefined}
                    onMouseMove={() => !row.off && active !== row.i && setActive(row.i)}
                    onClick={() => {
                      if (row.off) return;
                      commit(row);
                      setActive(row.i);
                      if (multi) btnRef.current?.focus({ preventScroll: true });
                      else close(true);
                    }}
                    className={cn(
                      "flex min-h-[34px] cursor-default select-none items-center gap-2.5 whitespace-nowrap rounded-sm px-2.5 py-1.5 pointer-coarse:min-h-[42px] pointer-coarse:text-sm",
                      active === row.i && !row.off && "bg-accent-100",
                      !multi && isSel(row.opt.value) && "font-semibold text-accent-700",
                      multi && isSel(row.opt.value) && "font-medium",
                      row.off && "cursor-not-allowed text-faint",
                    )}
                  >
                    {multi && (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "inline-flex size-4 flex-none items-center justify-center rounded border-[1.5px]",
                          isSel(row.opt.value) ? "border-accent bg-accent text-on-accent" : "border-line-strong bg-card text-transparent",
                        )}
                      >
                        <Icon name="check" size={11} strokeWidth={3} />
                      </span>
                    )}
                    {row.opt.dot && <i className="size-2 flex-none rounded-full" style={{ background: row.opt.dot }} />}
                    {row.opt.avatar && <Avatar initials={row.opt.avatar} tone={row.opt.avatarTone} size="xs" />}
                    <span className="ui-trunc flex-[0_1_auto]">{row.opt.label}</span>
                    {row.opt.meta && <span className="ml-auto pl-3 text-xs font-normal text-muted">{row.opt.meta}</span>}
                    {!multi && (
                      <Icon
                        name="check"
                        size={15}
                        strokeWidth={2.4}
                        className={cn("text-accent", !row.opt.meta && "ml-auto", isSel(row.opt.value) ? "opacity-100" : "opacity-0")}
                      />
                    )}
                  </li>
                ),
              )}
            </ul>
          </div>,
          host,
        )}
    </div>
  );
}
