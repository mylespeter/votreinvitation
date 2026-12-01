"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Avatar, type AvatarTone } from "./avatar";
import { Highlight } from "./command";
import { bareInput, fieldWrap, useFieldProps } from "./field";
import { Icon, type IconName } from "./icon";
import { cn, norm, safeId } from "./lib/utils";

export interface AutocompleteItem {
  id: string;
  label: string;
  sub?: string;
  keywords?: string;
  avatar?: { name: string; tone?: AvatarTone };
}

/** Champ de recherche avec suggestions : ↑ ↓ pour choisir, Entrée pour valider, Échap pour fermer. */
export function Autocomplete({
  items,
  onSelect,
  placeholder,
  icon = "search",
  max = 6,
  emptyText = "Aucun résultat.",
  id,
  className,
}: {
  items: AutocompleteItem[];
  onSelect?: (item: AutocompleteItem) => void;
  placeholder?: string;
  icon?: IconName;
  max?: number;
  emptyText?: string;
  id?: string;
  className?: string;
}) {
  const a = useFieldProps({ id });
  const uid = `ac${safeId(useId())}`;
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [act, setAct] = useState(0);
  const list = useRef<HTMLUListElement>(null);

  const res = useMemo(() => {
    const q = norm(value.trim());
    if (!q) return [];
    return items.filter((d) => norm(`${d.label} ${d.sub ?? ""} ${d.keywords ?? ""}`).includes(q)).slice(0, max);
  }, [value, items, max]);

  const pick = (i: number) => {
    const it = res[i];
    if (!it) return;
    setValue(it.label);
    setOpen(false);
    onSelect?.(it);
  };
  const go = (i: number) => {
    setAct(i);
    requestAnimationFrame(() => list.current?.querySelector(`#${uid}-o${i}`)?.scrollIntoView({ block: "nearest" }));
  };
  const shown = open && !!value.trim();

  return (
    <div className={cn("relative", className)}>
      <span className={fieldWrap}>
        <Icon name={icon} />
        <input
          id={a.id}
          aria-describedby={a["aria-describedby"]}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={shown}
          aria-controls={`${uid}-list`}
          aria-activedescendant={shown && res[act] ? `${uid}-o${act}` : undefined}
          autoComplete="off"
          placeholder={placeholder}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
            setAct(0);
          }}
          onBlur={() => setOpen(false)}
          onKeyDown={(e) => {
            if (!shown) {
              if (e.key === "ArrowDown" && value) {
                e.preventDefault();
                setOpen(true);
              }
              return;
            }
            if (e.key === "ArrowDown") {
              e.preventDefault();
              go(Math.min(res.length - 1, act + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              go(Math.max(0, act - 1));
            } else if (e.key === "Enter") {
              e.preventDefault();
              pick(act);
            } else if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              setOpen(false);
            }
          }}
          className={bareInput}
        />
      </span>
      {shown && (
        <ul
          ref={list}
          id={`${uid}-list`}
          role="listbox"
          aria-label="Suggestions"
          onMouseDown={(e) => e.preventDefault()}
          className="absolute inset-x-0 top-[calc(100%+4px)] z-30 m-0 max-h-[300px] list-none overflow-auto rounded-[10px] border border-line bg-card p-1 font-normal shadow-pop animate-pop-in"
        >
          {res.length ? (
            res.map((d, i) => (
              <li
                key={d.id}
                id={`${uid}-o${i}`}
                role="option"
                aria-selected={i === act}
                onMouseMove={() => i !== act && setAct(i)}
                onClick={() => pick(i)}
                className={cn("flex cursor-pointer items-center gap-2.5 rounded-sm px-2.5 py-[7px] text-[13px]", i === act && "bg-accent-100")}
              >
                {d.avatar && <Avatar name={d.avatar.name} tone={d.avatar.tone} size="xs" />}
                <span className="min-w-0 flex-1">
                  <b className="ui-trunc font-medium">
                    <Highlight text={d.label} query={value} />
                  </b>
                  {d.sub && <small className="ui-trunc text-xs text-muted">{d.sub}</small>}
                </span>
              </li>
            ))
          ) : (
            <li role="presentation" className="p-2.5 text-[13px] text-muted">
              {emptyText}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
