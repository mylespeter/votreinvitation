"use client";

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Button, IconButton } from "./button";
import type { IconName } from "./icon";
import { Tabs } from "./nav";
import { useTooltip } from "./tooltip";
import { cn, safeId } from "./lib/utils";

/*
  Panneau latéral à onglets, ouvrable et fermable.

  variant="docked"  : collé à la page (menu de l'application). Il pousse le contenu
                      et se replie à 0 px. Sous 1024 px de large, il devient
                      automatiquement un panneau flottant.
  variant="overlay" : flotte par-dessus la page avec un fond sombre (aperçu, détails).
                      Échap, le clic à côté ou la croix le ferment.

  const panel = useDisclosure();
  <SidePanelToggle open={panel.open} onClick={panel.toggle} controls="mon-panneau" />
  <SidePanel id="mon-panneau" open={panel.open} onClose={panel.onClose} title="…" tabs={[…]} />
*/

/** État ouvert / fermé prêt à l'emploi. */
export function useDisclosure(initial = false) {
  const [open, setOpen] = useState(initial);
  const onOpen = useCallback(() => setOpen(true), []);
  const onClose = useCallback(() => setOpen(false), []);
  const toggle = useCallback(() => setOpen((o) => !o), []);
  return { open, setOpen, onOpen, onClose, toggle };
}

/** true quand la media query correspond (ex. "(min-width: 1024px)"). */
export function useMediaQuery(query: string, serverValue = true) {
  const subscribe = useCallback(
    (cb: () => void) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}

export interface SidePanelTab {
  value: string;
  label: React.ReactNode;
  icon?: IconName;
  count?: React.ReactNode;
  content: React.ReactNode;
}

export interface SidePanelProps {
  open: boolean;
  onClose: () => void;
  variant?: "docked" | "overlay";
  side?: "left" | "right";
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Logo, avatar… à gauche du titre */
  icon?: React.ReactNode;
  tabs: SidePanelTab[];
  /** Onglet actif (contrôlé) */
  tab?: string;
  defaultTab?: string;
  onTabChange?: (value: string) => void;
  /** Boutons en bas du panneau */
  footer?: React.ReactNode;
  /** Largeur en px (plein écran sur téléphone en mode flottant) */
  width?: number;
  /** À partir de quelle largeur d'écran le mode "docked" reste collé */
  dockedFrom?: string;
  id?: string;
  className?: string;
}

export function SidePanel({
  open,
  onClose,
  variant = "overlay",
  side = "right",
  title,
  subtitle,
  icon,
  tabs,
  tab,
  defaultTab,
  onTabChange,
  footer,
  width = 400,
  dockedFrom = "(min-width: 1024px)",
  id,
  className,
}: SidePanelProps) {
  const uid = id ?? `sp${safeId(useId())}`;
  const [inner, setInner] = useState(defaultTab ?? tabs[0]?.value ?? "");
  const active = tab ?? inner;
  const setTab = (v: string) => {
    if (tab === undefined) setInner(v);
    onTabChange?.(v);
  };
  const current = tabs.find((t) => t.value === active) ?? tabs[0];

  const wide = useMediaQuery(dockedFrom);
  const docked = variant === "docked" && wide;

  // Passage d'un écran large à un petit : on referme pour ne pas ouvrir un panneau flottant tout seul
  const wasDocked = useRef(docked);
  useEffect(() => {
    if (variant === "docked" && wasDocked.current && !docked && open) onClose();
    wasDocked.current = docked;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docked]);

  const label = typeof title === "string" ? title : "Panneau latéral";

  const body = (
    <>
      <div className="flex items-center gap-3 px-5 pb-3 pt-4">
        {icon}
        <div className="min-w-0 flex-1">
          <b id={`${uid}-t`} className="ui-trunc text-[15px] font-semibold">
            {title}
          </b>
          {subtitle && <small className="ui-trunc text-[13px] text-muted">{subtitle}</small>}
        </div>
        <IconButton icon={docked ? (side === "left" ? "left" : "right") : "x"} label={docked ? "Masquer le panneau" : "Fermer"} onClick={onClose} />
      </div>
      {tabs.length > 1 && (
        <Tabs
          label={`Onglets : ${label}`}
          value={active}
          onChange={setTab}
          className="flex-none gap-[18px] px-5"
          items={tabs.map(({ value, label: l, icon: ic, count }) => ({ value, label: l, icon: ic, count }))}
        />
      )}
      <div
        role={tabs.length > 1 ? "tabpanel" : undefined}
        aria-label={typeof current?.label === "string" ? current.label : undefined}
        className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto px-5 py-4"
      >
        {current?.content}
      </div>
      {footer && <div className="flex flex-none gap-2 border-t border-line bg-head px-5 py-3 [&>*]:flex-1">{footer}</div>}
    </>
  );

  if (docked) {
    return (
      <aside
        id={uid}
        aria-labelledby={`${uid}-t`}
        inert={!open}
        style={{ width: open ? width : 0 }}
        className={cn(
          "flex-none self-stretch overflow-hidden bg-card transition-[width] duration-200 ease-out motion-reduce:transition-none",
          open && (side === "left" ? "border-r border-line" : "border-l border-line"),
          className,
        )}
      >
        <div className="flex h-full flex-col" style={{ width }}>
          {body}
        </div>
      </aside>
    );
  }

  return (
    <OverlayPanel id={uid} open={open} onClose={onClose} side={side} width={width} className={className}>
      {body}
    </OverlayPanel>
  );
}

/** Panneau flottant sur <dialog> natif : Échap, focus gardé dedans, retour du focus au bouton. */
function OverlayPanel({
  id,
  open,
  onClose,
  side,
  width,
  className,
  children,
}: {
  id: string;
  open: boolean;
  onClose: () => void;
  side: "left" | "right";
  width: number;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const tip = useTooltip();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      tip.hide();
      d.showModal();
      d.querySelector<HTMLElement>("[data-autofocus]")?.focus();
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        d.animate(
          [
            { opacity: 0, transform: `translateX(${side === "left" ? -32 : 32}px)` },
            { opacity: 1, transform: "none" },
          ],
          { duration: 200, easing: "ease-out" },
        );
      }
    } else if (!open && d.open) d.close();
  }, [open, side, tip]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const onNative = () => {
      tip.hide();
      closeRef.current();
    };
    d.addEventListener("close", onNative);
    return () => d.removeEventListener("close", onNative);
  }, [tip]);

  return (
    <dialog
      ref={ref}
      id={id}
      aria-labelledby={`${id}-t`}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      style={{ width }}
      className={cn(
        "ui-dialog fixed inset-y-0 m-0 h-dvh backdrop:backdrop-blur-[3px] max-h-dvh max-w-[100vw] shadow-modal open:flex open:flex-col rounded-none max-sm:!w-screen",
        side === "left" ? "left-0 right-auto" : "left-auto right-0",
        className,
      )}
    >
      {children}
    </dialog>
  );
}

/** Bouton qui ouvre / ferme un panneau. Sans enfants : bouton d'icône carré. */
// export function SidePanelToggle({
//   open,
//   onClick,
//   controls,
//   openLabel = "Afficher le panneau",
//   closeLabel = "Masquer le panneau",
//   icon = "panel",
//   children,
//   className,
// }: {
//   open: boolean;
//   onClick: () => void;
//   /** id du SidePanel */
//   controls?: string;
//   openLabel?: string;
//   closeLabel?: string;
//   icon?: IconName;
//   children?: React.ReactNode;
//   className?: string;
// }) {
//   const label = open ? closeLabel : openLabel;
//   return (
//     <Button
//       variant="secondary"
//       size="md"
//       icon={icon}
//       iconOnly={!children}
//       onClick={onClick}
//       aria-expanded={open}
//       aria-controls={controls}
//       aria-label={children ? undefined : label}
//       data-tip={children ? undefined : label}
//       className={className}
//     >
//       {children}
//     </Button>
//   );
// }



export function SidePanelToggle({
  open,
  onClick,
  controls,
  openLabel = "Afficher le panneau",
  closeLabel = "Masquer le panneau",
  icon = "panel",
  mobileIcon = "menu", // icône affichée sous 1024 px
  children,
  className,
}: {
  open: boolean;
  onClick: () => void;
  controls?: string;
  openLabel?: string;
  closeLabel?: string;
  icon?: IconName;
  mobileIcon?: IconName;
  children?: React.ReactNode;
  className?: string;
}) {
  const label = open ? closeLabel : openLabel;
  const wide = useMediaQuery("(min-width: 1024px)");
  return (
    <Button
      variant="secondary"
      size="md"
      icon={wide ? icon : mobileIcon}
      iconOnly={!children}
      onClick={onClick}
      aria-expanded={open}
      aria-controls={controls}
      aria-label={children ? undefined : label}
      data-tip={children ? undefined : label}
      className={className}
    >
      {children}
    </Button>
  );
}