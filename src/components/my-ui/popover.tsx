"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon, type IconName } from "./icon";
import { useTooltip } from "./tooltip";
import { cn, safeId } from "./lib/utils";

/*
  <Popover
    trigger={(p) => <Button {...p}>Ouvrir</Button>}
    label="Notifications"
  >
    {(close) => <div>…</div>}
  </Popover>
  Se ferme au clic extérieur et avec Échap (le focus revient au bouton).
*/

export interface TriggerProps {
  ref: React.RefObject<HTMLButtonElement | null>;
  onClick: () => void;
  "aria-expanded": boolean;
  "aria-controls": string;
  "aria-haspopup": "dialog" | "menu";
}

export function Popover({
  trigger,
  children,
  label,
  role = "dialog",
  align = "start",
  className,
  open: openProp,
  onOpenChange,
}: {
  trigger: (p: TriggerProps) => React.ReactNode;
  children: React.ReactNode | ((close: (focus?: boolean) => void) => React.ReactNode);
  label?: string;
  role?: "dialog" | "menu";
  align?: "start" | "end";
  className?: string;
  open?: boolean;
  onOpenChange?: (v: boolean) => void;
}) {
  const [inner, setInner] = useState(false);
  const open = openProp ?? inner;
  const setOpen = useCallback(
    (v: boolean) => {
      if (openProp === undefined) setInner(v);
      onOpenChange?.(v);
    },
    [openProp, onOpenChange],
  );
  const id = `pop${safeId(useId())}`;
  const btn = useRef<HTMLButtonElement | null>(null);
  const pop = useRef<HTMLDivElement | null>(null);
  const tip = useTooltip();

  const close = useCallback(
    (focus?: boolean) => {
      setOpen(false);
      if (focus) btn.current?.focus();
    },
    [setOpen],
  );

  // Le panneau est affiché dans <body> en position fixe : il n'est jamais coupé par un tableau,
  // une carte ou un conteneur qui défile. Il s'ouvre vers le haut s'il manque de place en bas.
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  useLayoutEffect(() => {
    const p = pop.current;
    const b = btn.current;
    if (!open || !p || !b) {
      setPos(null);
      return;
    }
    const br = b.getBoundingClientRect();
    const pr = p.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    let left = align === "end" ? br.right - pr.width : br.left;
    left = Math.max(16, Math.min(left, vw - 16 - pr.width));
    let top = br.bottom + 8;
    if (top + pr.height > vh - 8 && br.top - 8 - pr.height > 8) top = br.top - 8 - pr.height;
    setPos({ top, left });
  }, [open, align]);

  // Position fixe : on ferme dès que la page défile ou change de taille
  useEffect(() => {
    if (!open) return;
    const t0 = Date.now();
    const onScroll = (e: Event) => {
      if (Date.now() - t0 < 300 || pop.current?.contains(e.target as Node)) return;
      close();
    };
    const onResize = () => close();
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open, close]);

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      if (btn.current?.contains(t) || pop.current?.contains(t)) return;
      close();
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [open, close]);

  return (
    <div className="relative inline-block">
      {trigger({
        ref: btn,
        onClick: () => {
          tip.hide();
          setOpen(!open);
        },
        "aria-expanded": open,
        "aria-controls": id,
        "aria-haspopup": role,
      })}
      {open &&
        createPortal(
        <div
          ref={pop}
          id={id}
          role={role === "dialog" ? "dialog" : undefined}
          aria-label={label}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              close(true);
            }
          }}
          className={cn(
            "fixed z-[60] w-[360px] max-w-[calc(100vw-32px)] overflow-hidden rounded-lg border border-line bg-card text-ink shadow-pop animate-pop-in",
            className,
          )}
          style={{ position: "fixed", top: pos?.top ?? -9999, left: pos?.left ?? -9999 }}
        >
          {typeof children === "function" ? children(close) : children}
        </div>,
        document.body,
      )}
    </div>
  );
}

/* --------------------------------- Menu --------------------------------- */

/** Liste d'actions. Flèches ↑ ↓ pour passer d'une action à l'autre. */
export function Menu({ label, className, children, autoFocus }: { label: string; className?: string; children: React.ReactNode; autoFocus?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (autoFocus) ref.current?.querySelector<HTMLElement>("[role=menuitem]:not(:disabled)")?.focus({ preventScroll: true });
  }, [autoFocus]);
  const onKey = (e: React.KeyboardEvent) => {
    const items = Array.from(ref.current?.querySelectorAll<HTMLElement>("[role=menuitem]:not(:disabled)") ?? []);
    const i = items.indexOf(document.activeElement as HTMLElement);
    let n = -1;
    if (e.key === "ArrowDown") n = (i + 1) % items.length;
    else if (e.key === "ArrowUp") n = (i - 1 + items.length) % items.length;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = items.length - 1;
    if (n < 0) return;
    e.preventDefault();
    items[n]?.focus({ preventScroll: true });
  };
  return (
    <div
      ref={ref}
      role="menu"
      aria-label={label}
      onKeyDown={onKey}
      className={cn("flex w-60 max-w-full flex-col rounded-[10px] border border-line bg-card p-1.5 shadow-pop", className)}
    >
      {children}
    </div>
  );
}

export function MenuItem({
  icon,
  shortcut,
  danger,
  onSelect,
  disabled,
  children,
}: {
  icon?: IconName;
  shortcut?: string;
  danger?: boolean;
  onSelect?: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        "flex cursor-pointer items-center gap-2.5 rounded-sm border-0 bg-transparent px-2.5 py-2 text-left text-[13px] font-medium text-ink outline-none",
        "hover:bg-accent-100 hover:text-accent-700 focus-visible:bg-accent-100 focus-visible:text-accent-700 focus-visible:outline-none",
        "disabled:cursor-not-allowed disabled:text-faint",
        danger && "text-bad-ink hover:bg-bad-bg hover:text-bad-ink focus-visible:bg-bad-bg focus-visible:text-bad-ink",
      )}
    >
      {icon && <Icon name={icon} />}
      <span className="flex-1">{children}</span>
      {shortcut && <kbd className="font-sans text-[11px] text-faint">{shortcut}</kbd>}
    </button>
  );
}

export function MenuSeparator() {
  return <hr role="separator" className="my-1 border-0 border-t border-line" />;
}

/** Bouton + menu d'actions. */
export function DropdownMenu({
  trigger,
  label,
  align = "end",
  children,
}: {
  trigger: (p: TriggerProps) => React.ReactNode;
  label: string;
  align?: "start" | "end";
  children: (close: () => void) => React.ReactNode;
}) {
  return (
    <Popover trigger={trigger} role="menu" align={align} className="w-auto overflow-visible border-0 bg-transparent shadow-none">
      {(close) => (
        <Menu label={label} autoFocus>
          {children(() => close(true))}
        </Menu>
      )}
    </Popover>
  );
}
