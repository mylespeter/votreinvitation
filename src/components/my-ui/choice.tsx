"use client";

import { forwardRef, useEffect, useRef } from "react";
import { Icon } from "./icon";
import { cn } from "./lib/utils";

type InputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">;

/** Case à cocher avec libellé. `indeterminate` pour « une partie cochée ». */
export const Checkbox = forwardRef<HTMLInputElement, InputProps & { label?: React.ReactNode; indeterminate?: boolean }>(
  function Checkbox({ label, indeterminate, className, disabled, ...rest }, ref) {
    const inner = useRef<HTMLInputElement | null>(null);
    useEffect(() => {
      if (inner.current) inner.current.indeterminate = !!indeterminate;
    }, [indeterminate]);
    const input = (
      <input
        ref={(n) => {
          inner.current = n;
          if (typeof ref === "function") ref(n);
          else if (ref) ref.current = n;
        }}
        type="checkbox"
        disabled={disabled}
        className={cn("m-0 size-4 flex-none cursor-pointer disabled:cursor-not-allowed", !label && className)}
        {...rest}
      />
    );
    if (!label) return input;
    return (
      <label className={cn("flex cursor-pointer items-center gap-2.5 text-sm font-normal", disabled && "cursor-not-allowed text-faint", className)}>
        {input}
        {label}
      </label>
    );
  },
);

export const Radio = forwardRef<HTMLInputElement, InputProps & { label: React.ReactNode }>(function Radio(
  { label, className, disabled, ...rest },
  ref,
) {
  return (
    <label className={cn("flex cursor-pointer items-center gap-2.5 text-sm font-normal", disabled && "cursor-not-allowed text-faint", className)}>
      <input ref={ref} type="radio" disabled={disabled} className="m-0 size-4 flex-none cursor-pointer" {...rest} />
      {label}
    </label>
  );
});

/** Interrupteur seul. Pour un libellé à gauche, utiliser <SwitchRow>. */
export const Switch = forwardRef<HTMLInputElement, InputProps>(function Switch({ className, ...rest }, ref) {
  return (
    <span className={cn("ui-switch", className)}>
      <input ref={ref} type="checkbox" role="switch" {...rest} />
      <i aria-hidden="true" />
    </span>
  );
});

export const SwitchRow = forwardRef<HTMLInputElement, InputProps & { label: React.ReactNode; description?: React.ReactNode }>(
  function SwitchRow({ label, description, className, ...rest }, ref) {
    return (
      <label className={cn("flex cursor-pointer items-center justify-between gap-3 text-sm font-normal", className)}>
        <span className="min-w-0">
          {label}
          {description && <small className="block text-xs text-muted">{description}</small>}
        </span>
        <Switch ref={ref} {...rest} />
      </label>
    );
  },
);

/** Zone de dépôt de fichier. */
export function Dropzone({
  title = "Déposer un fichier",
  hint = "Excel, PDF ou photo · 10 Mo",
  accept,
  multiple,
  onFiles,
  className,
}: {
  title?: React.ReactNode;
  hint?: React.ReactNode;
  accept?: string;
  multiple?: boolean;
  onFiles?: (files: File[]) => void;
  className?: string;
}) {
  return (
    <label
      className={cn(
        "relative flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border-[1.5px] border-dashed border-line-strong p-[18px] text-center text-[13px] text-muted transition-colors",
        "hover:border-accent hover:bg-accent-50 focus-within:border-accent",
        className,
      )}
    >
      <Icon name="upload" size={22} className="text-accent" />
      <b className="font-semibold text-ink">{title}</b>
      {hint}
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        aria-label={typeof title === "string" ? title : "Déposer un fichier"}
        className="absolute inset-0 cursor-pointer opacity-0"
        onChange={(e) => onFiles?.(Array.from(e.target.files ?? []))}
      />
    </label>
  );
}
