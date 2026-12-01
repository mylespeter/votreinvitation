"use client";

import { useEffect, useId, useRef } from "react";
import { Button, IconButton } from "./button";
import { Icon } from "./icon";
import { useTooltip } from "./tooltip";
import { cn } from "./lib/utils";

/*
  Fenêtres construites sur l'élément natif <dialog> : le navigateur gère
  Échap, le focus gardé à l'intérieur et le retour du focus à la fermeture.
  Un clic sur le fond ferme aussi.
  Ajoutez data-autofocus sur le champ qui doit recevoir le curseur à l'ouverture.

  <Dialog open={open} onClose={() => setOpen(false)} labelledBy="pay-t"> … </Dialog>
*/

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  variant?: "modal" | "drawer" | "palette";
  size?: "sm" | "md" | "lg";
  labelledBy?: string;
  describedBy?: string;
  "aria-label"?: string;
  /** "alertdialog" pour une confirmation destructrice */
  role?: "dialog" | "alertdialog";
  className?: string;
  children: React.ReactNode;
}

const widths = { sm: "w-[420px]", md: "w-[480px]", lg: "w-[640px]" };

export function Dialog({ open, onClose, variant = "modal", size = "md", labelledBy, describedBy, role, className, children, ...rest }: DialogProps) {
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
      // Met le curseur sur l'élément marqué data-autofocus (autoFocus de React ne marche pas dans <dialog>)
      d.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    } else if (!open && d.open) d.close();
  }, [open, tip]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const onNativeClose = () => {
      tip.hide();
      closeRef.current();
    };
    d.addEventListener("close", onNativeClose);
    return () => d.removeEventListener("close", onNativeClose);
  }, [tip]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-label={rest["aria-label"]}
      role={role}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      className={cn(
        "ui-dialog",
        variant === "modal" && cn("m-auto max-h-[calc(100dvh-32px)] overflow-auto rounded-xl shadow-modal open:animate-modal-in", widths[size]),
        variant === "drawer" &&
          "fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-dvh w-[420px] max-w-[100vw] rounded-none shadow-[-12px_0_40px_rgb(0_0_0/.18)] open:flex open:flex-col open:animate-drawer-in max-sm:w-screen",
        variant === "palette" && "mx-auto mb-auto mt-[10vh] w-[600px] overflow-hidden rounded-[14px] shadow-modal open:animate-modal-in max-sm:mt-3",
        className,
      )}
    >
      {open || variant !== "palette" ? children : null}
    </dialog>
  );
}

export function DialogHeader({ title, description, titleId, onClose }: { title: React.ReactNode; description?: React.ReactNode; titleId?: string; onClose?: () => void }) {
  return (
    <div className="flex items-start justify-between gap-3 px-5 pt-[18px]">
      <div>
        <h3 id={titleId} className="m-0 text-[17px] font-semibold leading-6">
          {title}
        </h3>
        {description && <p className="mt-0.5 mb-0 text-[13px] leading-[19px] text-muted">{description}</p>}
      </div>
      {onClose && <IconButton icon="x" label="Fermer" onClick={onClose} />}
    </div>
  );
}

export function DialogBody({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("flex flex-col gap-3.5 px-5 pb-[18px] pt-4", className)}>{children}</div>;
}

export function DialogFooter({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("flex flex-wrap justify-end gap-2 border-t border-line bg-head px-5 py-3", className)}>{children}</div>;
}

/** Tiroir latéral (aperçu d'un élève). Plein écran sur téléphone. */
export function Drawer(props: Omit<DialogProps, "variant" | "size">) {
  return <Dialog {...props} variant="drawer" />;
}

/** Confirmation avant une action irréversible. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirmer",
  cancelLabel = "Annuler",
  tone = "danger",
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
}) {
  const id = `cf${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <Dialog open={open} onClose={onClose} size="sm" role="alertdialog" labelledBy={`${id}-t`} describedBy={description ? `${id}-d` : undefined}>
      <div className="flex gap-3.5 p-5">
        <span
          className={cn(
            "inline-flex size-10 flex-none items-center justify-center rounded-full",
            tone === "danger" ? "bg-bad-bg text-bad-ink" : "bg-accent-100 text-accent-700",
          )}
        >
          <Icon name={tone === "danger" ? "alert" : "info"} />
        </span>
        <div>
          <h3 id={`${id}-t`} className="m-0 text-[17px] font-semibold leading-6">
            {title}
          </h3>
          {description && (
            <p id={`${id}-d`} className="mt-0.5 mb-0 text-[13px] leading-[19px] text-muted">
              {description}
            </p>
          )}
        </div>
      </div>
      <DialogFooter>
        <Button variant="secondary" size="md" onClick={onClose} data-autofocus>
          {cancelLabel}
        </Button>
        <Button
          variant={tone}
          size="md"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
