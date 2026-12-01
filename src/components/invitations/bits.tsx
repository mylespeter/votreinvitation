// src/components/invitations/bits.tsx
"use client";

import { Badge, Icon } from "@/components/my-ui";
import { cn } from "@/components/my-ui/lib/utils";
import type { Invitation, ReceptionTable } from "@/lib/types";
import { fmtDateTime, timeAgo } from "@/lib/utils";

/**
 * Indicateur ultra-minimal d'ouverture du lien :
 *  ○ contour = pas encore envoyé · ● orange = envoyé, pas ouvert · ● vert = ouvert
 */
export function OpenDot({ inv, className }: { inv: Invitation; className?: string }) {
  const opened = inv.open_count > 0;
  const sent = !!inv.sent_at;
  const tip = opened
    ? `Ouvert ${inv.open_count}× · dernière fois ${fmtDateTime(inv.last_opened_at)}`
    : sent
      ? `Envoyé ${timeAgo(inv.sent_at)} · pas encore ouvert`
      : "Lien pas encore envoyé";
  return (
    <span
      data-tip={tip}
      aria-label={tip}
      role="img"
      className={cn(
        "inline-block size-2 flex-none rounded-full",
        opened ? "bg-ok shadow-[0_0_0_3px_var(--ok-bg)]" : sent ? "bg-warn" : "border border-line-strong",
        className,
      )}
    />
  );
}

export function KindIcon({ kind, size = 14, className }: { kind: Invitation["kind"]; size?: number; className?: string }) {
  return (
    <span
      data-tip={kind === "digital" ? "Lien numérique" : "Invitation papier"}
      className={cn("inline-flex flex-none", kind === "digital" ? "text-info" : "text-vio-ink", className)}
    >
      <Icon name={kind === "digital" ? "link" : "file"} size={size} label={kind === "digital" ? "Lien numérique" : "Invitation papier"} />
    </span>
  );
}

export function KindBadge({ kind }: { kind: Invitation["kind"] }) {
  return kind === "digital" ? (
    <Badge tone="info" size="sm">
      <Icon name="link" size={11} /> Numérique
    </Badge>
  ) : (
    <Badge tone="violet" size="sm">
      <Icon name="file" size={11} /> Papier
    </Badge>
  );
}

/** Indicateur de table (le même pour un lien numérique et une invitation papier). */
export function TableTag({ table, className }: { table?: ReceptionTable | null; className?: string }) {
  if (!table) return <span className={cn("text-xs text-faint", className)}>Sans table</span>;
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1 rounded-full border border-accent-200 bg-accent-50 px-2 py-0.5 text-xs font-medium text-accent-700",
        className,
      )}
    >
      <Icon name="table" size={11} />
      <span className="ui-trunc">{table.name}</span>
    </span>
  );
}

export const CATEGORY_LABEL: Record<Invitation["category"], string> = {
  solo: "Solo",
  couple: "Couple",
  famille: "Famille",
};

export function CodeChip({ code }: { code: string }) {
  return <span className="rounded-sm bg-soft px-1.5 py-0.5 font-mono text-xs tracking-[0.15em] text-ink-2 tabular-nums">{code}</span>;
}

export function tableLoad(tableId: string, invitations: Invitation[]) {
  return invitations.filter((i) => i.table_id === tableId).reduce((s, i) => s + i.places, 0);
}

/** Pictogramme WhatsApp (bulle + combiné), dessiné au trait comme les autres icônes. */
export function WhatsAppIcon({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path d="M12 3a9 9 0 00-7.7 13.6L3 21l4.5-1.2A9 9 0 1012 3z" />
      <path d="M9.2 8.2c.3-.3.8-.3 1 .1l.7 1.5c.1.3 0 .5-.2.7l-.5.6a5.6 5.6 0 002.6 2.6l.6-.5c.2-.2.5-.3.7-.2l1.5.7c.4.2.4.7.1 1-.9 1-2.2 1.2-3.7.5a8 8 0 01-4-4c-.7-1.5-.4-2.6.7-3.200z" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Bouton rond « Envoyer sur WhatsApp » */
export function WhatsAppButton({ onClick, label = "Envoyer sur WhatsApp", size = 34, className }: { onClick: () => void; label?: string; size?: number; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      data-tip={label}
      style={{ width: size, height: size }}
      className={cn("inline-flex flex-none cursor-pointer items-center justify-center rounded-full border border-ok/30 bg-ok-bg text-ok-ink hover:border-ok", className)}
    >
      <WhatsAppIcon size={Math.round(size * 0.55)} />
    </button>
  );
}
