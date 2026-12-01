import { cn } from "./lib/utils";

/** Carte de base : bordure fine, coins 12 px, fond de carte (clair ou sombre). */
export function Card({
  as: Tag = "div",
  className,
  padded = true,
  children,
  ...rest
}: { as?: "div" | "article" | "section" | "aside"; padded?: boolean } & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={cn("flex min-w-0 flex-col gap-3 rounded-lg border border-line bg-card", padded && "p-4", className)} {...rest}>
      {children}
    </Tag>
  );
}

export function CardHeader({
  title,
  subtitle,
  aside,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  aside?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-2.5", className)}>
      <div className="min-w-0">
        <span className="text-sm font-semibold">{title}</span>
        {subtitle && <small className="mt-0.5 block text-xs text-muted">{subtitle}</small>}
      </div>
      {aside}
    </div>
  );
}

export function CardFooter({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("flex flex-wrap justify-end gap-2 border-t border-line-soft pt-3", className)}>{children}</div>;
}

/** Liste clé / valeur (fiche élève, tiroir). */
export function KeyValue({ items, className }: { items: Array<{ k: React.ReactNode; v: React.ReactNode }>; className?: string }) {
  return (
    <dl className={cn("m-0 grid overflow-hidden rounded-[10px] border border-line", className)}>
      {items.map((it, i) => (
        <div key={i} className="flex min-w-0 items-center justify-between gap-3 border-t border-line-soft px-3 py-[9px] text-[13px] first:border-t-0">
          <dt className="flex-none text-muted">{it.k}</dt>
          <dd className="m-0 min-w-0 text-right font-medium">{it.v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Deux petits chiffres côte à côte. */
export function MiniStats({ items, className }: { items: Array<{ label: React.ReactNode; value: React.ReactNode }>; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-2.5", className)}>
      {items.map((it, i) => (
        <div key={i} className="rounded-[10px] border border-line bg-head p-3">
          <span className="block text-xs text-muted">{it.label}</span>
          <b className="text-[22px] font-semibold tabular-nums">{it.value}</b>
        </div>
      ))}
    </div>
  );
}
