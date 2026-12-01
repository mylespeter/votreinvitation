"use client";

import { createContext, forwardRef, useContext, useId, useState } from "react";
import { Icon, type IconName } from "./icon";
import { cn } from "./lib/utils";

/*
  <Field label="Téléphone" hint="…" error="…">  <Input />  </Field>
  Le champ à l'intérieur reçoit automatiquement son id, aria-describedby et aria-invalid.
*/

interface FieldCtx {
  id: string;
  describedBy?: string;
  invalid?: boolean;
}
const Ctx = createContext<FieldCtx | null>(null);
export const useField = () => useContext(Ctx);

/** Props ARIA à poser sur le contrôle d'un Field. */
export function useFieldProps(p: { id?: string; "aria-describedby"?: string; "aria-invalid"?: React.AriaAttributes["aria-invalid"]; invalid?: boolean }) {
  const f = useField();
  const invalid = !!p.invalid || p["aria-invalid"] === true || p["aria-invalid"] === "true" || !!f?.invalid;
  return {
    id: p.id ?? f?.id,
    "aria-describedby": p["aria-describedby"] ?? f?.describedBy,
    "aria-invalid": invalid ? (true as const) : undefined,
    invalid,
  };
}

export const fieldBox =
  "h-10 w-full rounded-md border border-line-strong bg-card px-3 text-sm font-normal text-ink outline-none transition-[border-color,box-shadow] placeholder:text-faint " +
  "hover:border-[color-mix(in_srgb,var(--line-strong)_70%,var(--ink))] focus:border-accent focus:shadow-[0_0_0_3px_var(--accent-200)] " +
  "disabled:cursor-not-allowed disabled:border-line disabled:bg-soft disabled:text-muted";
export const fieldInvalid = "border-danger hover:border-danger focus:border-danger focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--danger)_25%,transparent)]";
/** Boîte qui contient un champ sans bordure (icône, bouton…). */
export const fieldWrap =
  "flex h-10 w-full items-center gap-2 rounded-md border border-line-strong bg-card px-3 font-normal text-muted transition-[border-color,box-shadow] " +
  "focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--accent-200)]";
export const bareInput = "min-w-0 flex-1 border-0 bg-transparent text-sm text-ink outline-none placeholder:text-faint";

export function Field({
  label,
  hint,
  error,
  id: idProp,
  className,
  labelAside,
  children,
  as = "div",
}: {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  id?: string;
  className?: string;
  /** Élément aligné à droite du libellé (compteur, valeur du curseur…) */
  labelAside?: React.ReactNode;
  children: React.ReactNode;
  as?: "div" | "fieldset";
}) {
  const auto = useId();
  const id = idProp ?? `f${auto.replace(/[^a-zA-Z0-9]/g, "")}`;
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-err` : undefined;
  const describedBy = [errId, hintId].filter(Boolean).join(" ") || undefined;
  const Tag = as;
  return (
    <Ctx.Provider value={{ id, describedBy, invalid: !!error }}>
      <Tag className={cn("m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0 text-[13px] font-semibold", className)}>
        {label != null &&
          (labelAside ? (
            <div className="flex items-baseline justify-between gap-2">
              <FieldLabel htmlFor={id} as={as === "fieldset" ? "legend" : "label"}>{label}</FieldLabel>
              {labelAside}
            </div>
          ) : (
            <FieldLabel htmlFor={id} as={as === "fieldset" ? "legend" : "label"}>{label}</FieldLabel>
          ))}
        {children}
        {error && (
          <span id={errId} className="font-medium text-bad-ink">
            {error}
          </span>
        )}
        {hint && (
          <span id={hintId} className="font-normal text-muted">
            {hint}
          </span>
        )}
      </Tag>
    </Ctx.Provider>
  );
}

function FieldLabel({ htmlFor, as, children }: { htmlFor: string; as: "label" | "legend"; children: React.ReactNode }) {
  if (as === "legend") return <legend className="mb-1.5 p-0">{children}</legend>;
  return (
    <label htmlFor={htmlFor} id={`${htmlFor}-label`}>
      {children}
    </label>
  );
}

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(function Input(
  { className, invalid, ...rest },
  ref,
) {
  const a = useFieldProps({ ...rest, invalid });
  return (
    <input
      ref={ref}
      {...rest}
      id={a.id}
      aria-describedby={a["aria-describedby"]}
      aria-invalid={a["aria-invalid"]}
      className={cn(fieldBox, a.invalid && fieldInvalid, className)}
    />
  );
});

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean; showCount?: boolean }
>(function Textarea({ className, invalid, showCount, maxLength, value, defaultValue, onChange, ...rest }, ref) {
  const a = useFieldProps({ ...rest, invalid });
  const [count, setCount] = useState(String(value ?? defaultValue ?? "").length);
  return (
    <>
      <textarea
        ref={ref}
        {...rest}
        value={value}
        defaultValue={defaultValue}
        maxLength={maxLength}
        onChange={(e) => {
          setCount(e.target.value.length);
          onChange?.(e);
        }}
        id={a.id}
        aria-describedby={a["aria-describedby"]}
        aria-invalid={a["aria-invalid"]}
        className={cn(fieldBox, "h-auto resize-y py-2.5", a.invalid && fieldInvalid, className)}
      />
      {showCount && (
        <span className="text-right font-normal text-muted" aria-live="polite">
          {count}
          {maxLength ? ` / ${maxLength}` : ""}
        </span>
      )}
    </>
  );
});

/** Champ avec icône à gauche et éléments à droite (raccourci, bouton). */
export const InputGroup = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & {
    icon?: IconName;
    end?: React.ReactNode;
    invalid?: boolean;
    wrapClassName?: string;
  }
>(function InputGroup({ icon, end, invalid, className, wrapClassName, ...rest }, ref) {
  const a = useFieldProps({ ...rest, invalid });
  return (
    <span className={cn(fieldWrap, end && "pr-1.5", a.invalid && "border-danger", wrapClassName)}>
      {icon && <Icon name={icon} />}
      <input
        ref={ref}
        {...rest}
        id={a.id}
        aria-describedby={a["aria-describedby"]}
        aria-invalid={a["aria-invalid"]}
        className={cn(bareInput, "read-only:text-ink-2", className)}
      />
      {end}
    </span>
  );
});

/** Champ avec préfixe collé (USD, +243…). */
export const PrefixInput = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { prefix: React.ReactNode; align?: "left" | "right"; invalid?: boolean }
>(function PrefixInput({ prefix, align = "right", invalid, className, ...rest }, ref) {
  const a = useFieldProps({ ...rest, invalid });
  return (
    <span
      className={cn(
        "flex h-10 overflow-hidden rounded-md border border-line-strong bg-card font-normal transition-[border-color,box-shadow]",
        "focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--accent-200)]",
        a.invalid && "border-danger",
      )}
    >
      <span className="inline-flex items-center gap-1.5 border-r border-line bg-head px-3 font-medium tabular-nums text-ink-2">{prefix}</span>
      <input
        ref={ref}
        {...rest}
        id={a.id}
        aria-describedby={a["aria-describedby"]}
        aria-invalid={a["aria-invalid"]}
        className={cn(bareInput, "px-3 tabular-nums", align === "right" ? "text-right" : "text-left", className)}
      />
    </span>
  );
});

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd className={cn("rounded border border-line bg-card px-1.5 py-px font-sans text-[11px] font-medium text-ink-2", className)}>
      {children}
    </kbd>
  );
}
