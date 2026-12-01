"use client";

import { Icon, type IconName } from "./icon";
import { cn } from "./lib/utils";

export type Tone = "neutral" | "info" | "ok" | "warn" | "bad" | "violet";

export const toneClass: Record<Tone, string> = {
  neutral: "bg-soft text-ink-2",
  info: "bg-info-bg text-info",
  ok: "bg-ok-bg text-ok-ink",
  warn: "bg-warn-bg text-warn-ink",
  bad: "bg-bad-bg text-bad-ink",
  violet: "bg-vio-bg text-vio-ink",
};
const outlineText: Record<Tone, string> = {
  neutral: "text-ink-2",
  info: "text-info",
  ok: "text-ok-ink",
  warn: "text-warn-ink",
  bad: "text-bad-ink",
  violet: "text-vio-ink",
};

/** Pastille de statut : toujours un mot, la couleur n'est qu'un renfort. */
export function Badge({
  tone = "neutral",
  dot,
  outline,
  size = "md",
  className,
  children,
}: {
  tone?: Tone;
  dot?: boolean;
  outline?: boolean;
  size?: "sm" | "md";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 overflow-hidden whitespace-nowrap rounded-full font-medium",
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-[3px] text-[13px]",
        outline ? cn("border border-current bg-transparent px-2 py-px text-xs", outlineText[tone]) : toneClass[tone],
        className,
      )}
    >
      {dot && <i className="size-1.5 flex-none rounded-full bg-current" />}
      {children}
    </span>
  );
}

/** Compteur (16) — `hot` pour le rouge des alertes. */
export function Count({ children, hot, className }: { children: React.ReactNode; hot?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "inline-block min-w-5 rounded-full px-1.5 text-center text-xs font-semibold leading-5",
        hot ? "bg-bad text-white" : "bg-soft text-ink-2",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Tendance ↑ 5,4 % : `good` en vert même si le chiffre baisse (ex. retards). */
export function Trend({
  direction,
  good,
  children,
  className,
}: {
  direction: "up" | "down";
  good: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-[3px] whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold",
        good ? "bg-ok-bg text-ok-ink" : "bg-bad-bg text-bad-ink",
        className,
      )}
    >
      <Icon name={direction === "up" ? "arrow-up" : "arrow-down"} size={12} strokeWidth={2.4} />
      {children}
    </span>
  );
}

/** Pilule de filtre à bascule (Aujourd'hui, Mois…). */
export function FilterChip({
  pressed,
  onPressedChange,
  icon,
  children,
  className,
}: {
  pressed: boolean;
  onPressedChange: (v: boolean) => void;
  icon?: IconName;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={() => onPressedChange(!pressed)}
      className={cn(
        "inline-flex h-[30px] cursor-pointer items-center gap-1.5 rounded-full border-0 bg-soft px-3 text-[13px] font-medium text-ink-2",
        "aria-pressed:bg-accent-100 aria-pressed:text-accent-700",
        className,
      )}
    >
      {pressed ? <Icon name="check" size={14} /> : icon ? <Icon name={icon} size={14} /> : null}
      {children}
    </button>
  );
}

/** Bouton de filtre avec menu (Parent à contacter ▾). */
export function FilterButton({
  icon,
  children,
  className,
  ...rest
}: { icon?: IconName } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex h-[30px] cursor-pointer items-center gap-1.5 rounded-md border border-line bg-card px-2.5 text-[13px] font-medium text-ink-2 hover:bg-head",
        className,
      )}
      {...rest}
    >
      {icon && <Icon name={icon} size={14} />}
      {children}
      <Icon name="down" size={12} />
    </button>
  );
}

/** Étiquette retirable (filtre actif, remarque). */
export function Tag({ children, onRemove, removeLabel, className }: { children: React.ReactNode; onRemove?: () => void; removeLabel?: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-soft py-1 pl-2.5 pr-1.5 text-[13px] text-ink", !onRemove && "pr-2.5", className)}>
      {children}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={removeLabel ?? `Retirer ${typeof children === "string" ? children : ""}`.trim()}
          data-tip="Retirer"
          className="inline-flex cursor-pointer rounded-full border-0 bg-transparent p-px text-muted hover:text-ink"
        >
          <Icon name="x" size={12} />
        </button>
      )}
    </span>
  );
}

/** Lien discret « + Ajouter un filtre ». */
export function AddButton({ children, icon = "plus", className, ...rest }: { icon?: IconName } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn("inline-flex h-[30px] cursor-pointer items-center gap-1 border-0 bg-transparent px-2 text-[13px] font-medium text-muted hover:text-ink", className)}
      {...rest}
    >
      <Icon name={icon} size={14} />
      {children}
    </button>
  );
}
