"use client";

import { forwardRef } from "react";
import { Icon, type IconName } from "./icon";
import { cn } from "./lib/utils";

export type ButtonVariant = "primary" | "secondary" | "tint" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "default" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap border border-transparent font-semibold no-underline transition-colors cursor-pointer select-none disabled:cursor-not-allowed";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-600",
  secondary: "bg-card border-line-strong text-ink hover:bg-head",
  tint: "bg-accent-100 text-accent-700 hover:bg-accent-200",
  ghost: "bg-transparent text-ink-2 hover:bg-soft",
  danger: "bg-danger text-white hover:brightness-95",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-[30px] px-2.5 text-xs rounded-sm",
  md: "h-9 px-3.5 text-[13px] rounded-md",
  default: "h-10 px-4 text-sm rounded-md",
  lg: "h-12 px-[22px] text-[15px] rounded-[10px]",
};
const iconOnly: Record<ButtonSize, string> = { sm: "w-[30px] px-0", md: "w-9 px-0", default: "w-10 px-0", lg: "w-12 px-0" };
const iconSize: Record<ButtonSize, number> = { sm: 14, md: 15, default: 16, lg: 18 };

export function buttonClass({
  variant = "primary",
  size = "default",
  icon = false,
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; icon?: boolean; className?: string } = {}) {
  return cn(base, variants[variant], sizes[size], icon && iconOnly[size], className);
}

type Common = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Icône avant le libellé */
  icon?: IconName;
  /** Icône après le libellé */
  iconRight?: IconName;
  /** Bouton carré sans libellé : donner aria-label (et data-tip) */
  iconOnly?: boolean;
  /** Affiche la roue et désactive le bouton */
  loading?: boolean;
};

export type ButtonProps = Common & React.ButtonHTMLAttributes<HTMLButtonElement>;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "default", icon, iconRight, iconOnly: only, loading, disabled, className, children, type = "button", ...rest },
  ref,
) {
  const off = disabled && !loading;
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        buttonClass({ variant, size, icon: only }),
        off && "!border-transparent !bg-line !text-muted hover:!bg-line",
        loading && "cursor-progress opacity-75",
        className,
      )}
      {...rest}
    >
      {loading ? <Spinner /> : icon ? <Icon name={icon} size={iconSize[size]} /> : null}
      {children}
      {iconRight ? <Icon name={iconRight} size={iconSize[size]} /> : null}
    </button>
  );
});

export type ButtonLinkProps = Common & React.AnchorHTMLAttributes<HTMLAnchorElement>;

/** Même style qu'un bouton, mais c'est un lien (navigation). */
export const ButtonLink = forwardRef<HTMLAnchorElement, ButtonLinkProps>(function ButtonLink(
  { variant = "primary", size = "default", icon, iconRight, iconOnly: only, className, children, loading: _l, ...rest },
  ref,
) {
  return (
    <a ref={ref} className={cn(buttonClass({ variant, size, icon: only }), className)} {...rest}>
      {icon ? <Icon name={icon} size={iconSize[size]} /> : null}
      {children}
      {iconRight ? <Icon name={iconRight} size={iconSize[size]} /> : null}
    </a>
  );
});

export function Spinner({ className, tone = "on-accent" }: { className?: string; tone?: "on-accent" | "accent" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block size-3.5 flex-none animate-spin rounded-full border-2",
        tone === "on-accent" ? "border-white/40 border-t-white" : "border-accent-200 border-t-accent",
        className,
      )}
    />
  );
}

/** Petit bouton d'icône discret (28 px) : copier, fermer, plus d'actions… */
export const IconButton = forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { icon: IconName; label: string; size?: number; iconSize?: number; tip?: boolean }
>(function IconButton({ icon, label, size = 28, iconSize: is = 16, tip = true, className, type = "button", style, ...rest }, ref) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      data-tip={tip ? label : undefined}
      style={{ width: size, height: size, ...style }}
      className={cn(
        "inline-flex flex-none cursor-pointer items-center justify-center rounded-sm border-0 bg-transparent text-muted transition-colors",
        "hover:bg-soft hover:text-ink disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...rest}
    >
      <Icon name={icon} size={is} />
    </button>
  );
});

/* -------------------------------------------------------------------------- */

export interface ChoiceItem<V extends string = string> {
  value: V;
  label: React.ReactNode;
  icon?: IconName;
}

/** Choix unique en pilule (Aperçu / Résultats / Paiements). */
export function Segmented<V extends string>({
  items,
  value,
  onChange,
  label,
  className,
}: {
  items: ChoiceItem<V>[];
  value: V;
  onChange: (v: V) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("inline-flex max-w-full gap-0.5 overflow-x-auto rounded-full border border-line bg-head p-1 [scrollbar-width:none]", className)}>
      {items.map((it) => (
        <button
          key={it.value}
          type="button"
          role="radio"
          aria-checked={value === it.value}
          onClick={() => onChange(it.value)}
          className="inline-flex h-[30px] flex-none cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-transparent bg-transparent px-3.5 text-[13px] font-medium text-ink-2 aria-checked:border-line aria-checked:bg-card aria-checked:text-ink"
        >
          {it.icon && <Icon name={it.icon} size={14} />}
          {it.label}
        </button>
      ))}
    </div>
  );
}

/** Boutons collés à choix unique (Jour / Semaine / Mois). */
export function ToggleGroup<V extends string>({
  items,
  value,
  onChange,
  label,
  className,
}: {
  items: ChoiceItem<V>[];
  value: V;
  onChange: (v: V) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("inline-flex overflow-hidden rounded-md border border-line-strong", className)}>
      {items.map((it) => (
        <button
          key={it.value}
          type="button"
          aria-pressed={value === it.value}
          onClick={() => onChange(it.value)}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 border-0 border-r border-line-strong bg-card px-3 text-[13px] font-medium text-ink-2 last:border-r-0 aria-pressed:bg-soft aria-pressed:font-semibold aria-pressed:text-ink"
        >
          {it.icon && <Icon name={it.icon} size={14} />}
          {it.label}
        </button>
      ))}
    </div>
  );
}

/** Bouton principal + flèche pour les autres options. */
export function SplitButton({
  children,
  onClick,
  onMenu,
  menuLabel = "Autres options",
  menuExpanded,
  className,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  onMenu?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  menuLabel?: string;
  menuExpanded?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex overflow-hidden rounded-md", className)}>
      <Button size="md" className="rounded-none" onClick={onClick}>
        {children}
      </Button>
      <Button
        size="md"
        className="w-[34px] rounded-none border-l border-l-white/35 px-0"
        aria-label={menuLabel}
        aria-haspopup="menu"
        aria-expanded={menuExpanded}
        data-tip={menuLabel}
        onClick={onMenu}
      >
        <Icon name="down" />
      </Button>
    </div>
  );
}
