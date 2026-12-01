import { cn, initials as toInitials } from "./lib/utils";

export type AvatarTone = "blue" | "green" | "amber" | "violet" | "gray" | "accent" | "outline";
export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

const tones: Record<AvatarTone, string> = {
  blue: "bg-info-bg text-info",
  green: "bg-ok-bg text-ok-ink",
  amber: "bg-warn-bg text-warn-ink",
  violet: "bg-vio-bg text-vio-ink",
  gray: "bg-soft text-ink-2",
  accent: "bg-accent-100 text-accent-700",
  outline: "bg-card border border-line-strong text-ink-2 font-semibold",
};
const sizes: Record<AvatarSize, string> = {
  xs: "size-6 text-[10px]",
  sm: "size-[30px] text-[11px]",
  md: "size-8 text-xs",
  lg: "size-10 text-sm",
  xl: "size-14 text-lg",
};

/** Couleur stable à partir d'un nombre (id d'élève…). */
export function toneFor(n: number): AvatarTone {
  return (["blue", "green", "amber", "violet"] as const)[Math.abs(n) % 4];
}

export function Avatar({
  name,
  initials,
  tone = "gray",
  size = "md",
  online,
  className,
  tip,
}: {
  name?: string;
  initials?: string;
  tone?: AvatarTone;
  size?: AvatarSize;
  /** Point vert « en ligne » */
  online?: boolean;
  className?: string;
  /** Affiche le nom en info-bulle */
  tip?: string;
}) {
  const text = initials ?? (name ? toInitials(name) : "");
  return (
    <span
      aria-hidden={tip ? undefined : true}
      aria-label={tip}
      role={tip ? "img" : undefined}
      data-tip={tip}
      className={cn(
        "relative inline-flex flex-none items-center justify-center rounded-full font-bold",
        tones[tone],
        sizes[size],
        className,
      )}
    >
      {text}
      {online && <span className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-card bg-ok" />}
    </span>
  );
}

/** Avatars qui se chevauchent, avec « +12 » à la fin. */
export function AvatarStack({
  people,
  max = 3,
  extra,
  className,
}: {
  people: Array<{ name: string; tone?: AvatarTone }>;
  max?: number;
  /** Nombre total si plus grand que la liste */
  extra?: number;
  className?: string;
}) {
  const shown = people.slice(0, max);
  const rest = (extra ?? people.length) - shown.length;
  return (
    <span className={cn("flex", className)}>
      {shown.map((p, i) => (
        <Avatar key={i} name={p.name} tone={p.tone} size="sm" tip={p.name} className={cn("border-2 border-card", i > 0 && "-ml-2")} />
      ))}
      {rest > 0 && (
        <Avatar initials={`+${rest}`} tone="gray" size="sm" tip={`Et ${rest} autres`} className="-ml-2 border-2 border-card" />
      )}
    </span>
  );
}

/** Carré à la couleur de l'école (logo, initiale). */
export function Logo({ children = "É", size = 32, className }: { children?: React.ReactNode; size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}
      className={cn("inline-flex flex-none items-center justify-center rounded-md bg-accent font-bold text-on-accent", size >= 40 && "rounded-[10px]", className)}
    >
      {children}
    </span>
  );
}
