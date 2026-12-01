import { Icon } from "./icon";
import { cn } from "./lib/utils";

/** Accordéon sur <details> natif : clavier et lecteurs d'écran gérés par le navigateur. */
export function Accordion({
  items,
  defaultOpen = 0,
  className,
}: {
  items: Array<{ title: React.ReactNode; content: React.ReactNode }>;
  /** Index ouvert au départ (-1 : aucun) */
  defaultOpen?: number;
  className?: string;
}) {
  return (
    <div className={cn("overflow-hidden rounded-lg border border-line bg-card", className)}>
      {items.map((it, i) => (
        <details key={i} open={i === defaultOpen || undefined} className="group border-t border-line first:border-t-0">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-sm font-semibold hover:bg-head [&::-webkit-details-marker]:hidden">
            {it.title}
            <Icon name="down" className="text-muted transition-transform group-open:rotate-180" />
          </summary>
          <div className="m-0 px-4 pb-3.5 text-sm leading-[21px] text-ink-2">{it.content}</div>
        </details>
      ))}
    </div>
  );
}
