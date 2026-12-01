"use client";

import { useId } from "react";
import { Icon, type IconName } from "./icon";
import { useControllable } from "./lib/hooks";
import { cn, safeId } from "./lib/utils";

/*
  Cartes à choisir : forfait, mode de paiement, type d'inscription…
  Ce sont de vrais boutons radio (choix unique) ou cases à cocher (multiple),
  donc Tab et les flèches marchent comme d'habitude.
*/

export interface ChoiceCardItem {
  value: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: IconName;
  /** Visuel personnalisé à la place de l'icône (logo M-Pesa…) */
  media?: React.ReactNode;
  /** À droite du titre : prix, badge « Conseillé »… */
  aside?: React.ReactNode;
  disabled?: boolean;
}

interface Base {
  items: ChoiceCardItem[];
  label: string;
  /** Largeur minimum d'une carte en px (la grille s'adapte) */
  minWidth?: number;
  name?: string;
  className?: string;
}
export type ChoiceCardsProps =
  | (Base & { multiple?: false; value?: string; defaultValue?: string; onChange?: (v: string) => void })
  | (Base & { multiple: true; value?: string[]; defaultValue?: string[]; onChange?: (v: string[]) => void });

export function ChoiceCards(props: ChoiceCardsProps) {
  const { items, label, minWidth = 200, className } = props;
  const multi = props.multiple === true;
  const name = props.name ?? `cc${safeId(useId())}`;
  const [val, setVal] = useControllable<string | string[]>(
    props.value,
    props.defaultValue ?? (multi ? [] : ""),
    props.onChange as ((v: string | string[]) => void) | undefined,
  );
  const isOn = (v: string) => (multi ? (val as string[]).includes(v) : val === v);
  const toggle = (v: string) => {
    if (multi) {
      const a = val as string[];
      setVal(a.includes(v) ? a.filter((x) => x !== v) : [...a, v]);
    } else setVal(v);
  };

  return (
    <div
      role={multi ? "group" : "radiogroup"}
      aria-label={label}
      className={cn("grid gap-2.5", className)}
      style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${minWidth}px), 1fr))` }}
    >
      {items.map((it) => {
        const on = isOn(it.value);
        return (
          <label
            key={it.value}
            className={cn(
              "relative flex cursor-pointer gap-3 rounded-lg border bg-card p-3.5 transition-[border-color,background-color,box-shadow]",
              on ? "border-accent bg-accent-50 shadow-[0_0_0_1px_var(--accent)]" : "border-line-strong hover:border-[color-mix(in_srgb,var(--line-strong)_60%,var(--ink))]",
              "has-[:focus-visible]:shadow-[0_0_0_3px_var(--accent-200)]",
              it.disabled && "cursor-not-allowed opacity-55",
            )}
          >
            <input
              type={multi ? "checkbox" : "radio"}
              name={name}
              value={it.value}
              checked={on}
              disabled={it.disabled}
              onChange={() => toggle(it.value)}
              className="sr-only"
            />
            {(it.media || it.icon) && (
              <span
                className={cn(
                  "inline-flex size-9 flex-none items-center justify-center rounded-md",
                  on ? "bg-accent text-on-accent" : "bg-soft text-ink-2",
                )}
              >
                {it.media ?? <Icon name={it.icon!} size={17} />}
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="flex items-start justify-between gap-2">
                <b className="text-sm font-semibold">{it.title}</b>
                {it.aside && <span className="flex-none text-sm font-semibold tabular-nums">{it.aside}</span>}
              </span>
              {it.description && <span className="mt-0.5 block text-[13px] leading-[18px] text-muted">{it.description}</span>}
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "inline-flex size-[18px] flex-none items-center justify-center border-[1.5px]",
                multi ? "rounded" : "rounded-full",
                on ? "border-accent bg-accent text-on-accent" : "border-line-strong bg-card text-transparent",
              )}
            >
              {multi ? <Icon name="check" size={11} strokeWidth={3} /> : <i className="size-1.5 rounded-full bg-current" />}
            </span>
          </label>
        );
      })}
    </div>
  );
}
