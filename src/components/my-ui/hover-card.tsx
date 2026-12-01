"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Avatar, type AvatarTone } from "./avatar";
import { useTooltip } from "./tooltip";
import { popupClass, useAnchoredPopup } from "./lib/popup";
import { cn, safeId } from "./lib/utils";

/*
  Carte d'aperçu au survol d'un nom (ou au focus clavier).
  S'ouvre après 400 ms, reste ouverte quand la souris passe sur la carte.
  Sur téléphone (pas de survol), un appui ouvre la carte.
  <HoverCard content={<…/>}><a href="…">Amani Kabongo</a></HoverCard>
*/

export function HoverCard({
  content,
  children,
  openDelay = 400,
  closeDelay = 180,
  width = 300,
  className,
}: {
  content: React.ReactNode;
  children: React.ReactNode;
  openDelay?: number;
  closeDelay?: number;
  width?: number;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLSpanElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const t = useRef(0);
  const id = `hc${safeId(useId())}`;
  const tip = useTooltip();
  const close = useCallback(() => setOpen(false), []);
  const { host, up } = useAnchoredPopup({ open, anchorRef: anchor, popRef: pop, onClose: close, gap: 8, matchWidth: false });

  const show = (delay = openDelay) => {
    clearTimeout(t.current);
    t.current = window.setTimeout(() => {
      tip.hide();
      setOpen(true);
    }, delay);
  };
  const hide = () => {
    clearTimeout(t.current);
    t.current = window.setTimeout(close, closeDelay);
  };
  useEffect(() => () => clearTimeout(t.current), []);

  return (
    <>
      <span
        ref={anchor}
        aria-describedby={open ? id : undefined}
        onPointerEnter={(e) => e.pointerType === "mouse" && show()}
        onPointerLeave={(e) => e.pointerType === "mouse" && hide()}
        onFocus={() => show(150)}
        onBlur={hide}
        onClick={(e) => {
          // tactile : un appui ouvre au lieu de suivre le lien
          if (!open && window.matchMedia("(hover: none)").matches) {
            e.preventDefault();
            show(0);
          }
        }}
        onKeyDown={(e) => e.key === "Escape" && close()}
        className="inline"
      >
        {children}
      </span>
      {open &&
        host &&
        createPortal(
          <div
            ref={pop}
            id={id}
            role="tooltip"
            onPointerEnter={() => clearTimeout(t.current)}
            onPointerLeave={hide}
            style={{ width }}
            className={cn(popupClass, "p-4 text-sm", up ? "animate-pop-up" : "animate-pop-in", className)}
          >
            {content}
          </div>,
          host,
        )}
    </>
  );
}

/** Contenu prêt à l'emploi pour une personne (élève, parent, enseignant). */
export function PersonPreview({
  name,
  tone,
  subtitle,
  details,
  footer,
}: {
  name: string;
  tone?: AvatarTone;
  subtitle?: React.ReactNode;
  details?: Array<{ k: React.ReactNode; v: React.ReactNode }>;
  footer?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Avatar name={name} tone={tone} size="lg" />
        <div className="min-w-0">
          <b className="ui-trunc text-[15px] font-semibold">{name}</b>
          {subtitle && <small className="ui-trunc text-[13px] text-muted">{subtitle}</small>}
        </div>
      </div>
      {details && (
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px]">
          {details.map((d, i) => (
            <div key={i} className="contents">
              <dt className="text-muted">{d.k}</dt>
              <dd className="m-0 min-w-0 text-right font-medium">{d.v}</dd>
            </div>
          ))}
        </dl>
      )}
      {footer && <div className="flex gap-2 border-t border-line pt-3 [&>*]:flex-1">{footer}</div>}
    </div>
  );
}
