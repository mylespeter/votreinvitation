"use client";

import { Icon, type IconName } from "./icon";
import { IconButton } from "./button";
import { cn } from "./lib/utils";

const alertTone = {
  info: { cls: "bg-info-bg text-info", icon: "info" as IconName },
  ok: { cls: "bg-ok-bg text-ok-ink", icon: "check" as IconName },
  warn: { cls: "bg-warn-bg text-warn-ink", icon: "alert" as IconName },
  bad: { cls: "bg-bad-bg text-bad-ink", icon: "alert" as IconName },
};

/** Message dans la page. `bad` est annoncé immédiatement (role="alert"). */
export function Alert({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: keyof typeof alertTone;
  title?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  const t = alertTone[tone];
  return (
    <div role={tone === "bad" ? "alert" : "status"} className={cn("flex gap-2.5 rounded-[10px] px-3.5 py-3 text-[13px] leading-[19px]", t.cls, className)}>
      <Icon name={t.icon} size={18} strokeWidth={2} className="mt-px" />
      <div className="min-w-0">
        {title && <b className="block font-semibold">{title}</b>}
        {children}
      </div>
    </div>
  );
}

/** Annonce en haut de page, que l'on peut fermer. */
export function Banner({
  icon = "bell",
  children,
  onClose,
  className,
}: {
  icon?: IconName;
  children: React.ReactNode;
  onClose?: () => void;
  className?: string;
}) {
  return (
    <div role="status" className={cn("flex items-center gap-3 rounded-lg border border-accent-200 bg-accent-50 py-2.5 pl-3 pr-2.5 text-sm", className)}>
      <span className="inline-flex size-[30px] flex-none items-center justify-center rounded-md bg-accent text-on-accent">
        <Icon name={icon} />
      </span>
      <p className="m-0 min-w-0 flex-1 [&_a]:whitespace-nowrap [&_a]:font-semibold [&_a]:text-accent-700">{children}</p>
      {onClose && <IconButton icon="x" label="Fermer l'annonce" onClick={onClose} />}
    </div>
  );
}

/** État vide : une icône, une phrase, une action. */
export function EmptyState({
  icon = "search",
  title,
  children,
  action,
  className,
}: {
  icon?: IconName;
  title: React.ReactNode;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-2 rounded-lg border border-dashed border-line-strong px-4 py-6 text-center", className)}>
      <span className="inline-flex size-11 items-center justify-center rounded-full bg-accent-100 text-accent-700">
        <Icon name={icon} size={22} />
      </span>
      <b className="text-[15px] font-semibold">{title}</b>
      {children && <span className="max-w-[300px] text-[13px] text-muted">{children}</span>}
      {action}
    </div>
  );
}

/** Bloc gris animé pendant le chargement. */
export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <i aria-hidden="true" className={cn("ui-skel block h-2.5 rounded-full", className)} style={style} />;
}

/** Ligne de liste en chargement : avatar + deux barres. */
export function SkeletonRow({ width = 60 }: { width?: number }) {
  return (
    <div className="flex items-center gap-2.5" aria-hidden="true">
      <Skeleton className="size-[30px] flex-none" />
      <Skeleton className="flex-1" />
      <Skeleton style={{ width }} />
    </div>
  );
}
