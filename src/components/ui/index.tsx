"use client";

import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Loader2, X, AlertCircle, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/* ───────────────────────── Button ───────────────────────── */
type BtnVariant = "primary" | "secondary" | "ghost" | "danger" | "outline" | "whatsapp";
type BtnSize = "sm" | "md" | "lg" | "icon" | "icon-sm";

const btnVariants: Record<BtnVariant, string> = {
  primary: "bg-stone-900 text-white hover:bg-stone-800 shadow-sm",
  secondary: "bg-gold-100 text-gold-900 hover:bg-gold-200",
  outline: "border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 shadow-xs",
  ghost: "text-stone-600 hover:bg-stone-100 hover:text-stone-900",
  danger: "bg-red-600 text-white hover:bg-red-700 shadow-sm",
  whatsapp: "bg-[#25D366] text-white hover:bg-[#1fb957] shadow-sm",
};
const btnSizes: Record<BtnSize, string> = {
  sm: "h-8 px-3 text-xs gap-1.5 rounded-lg",
  md: "h-10 px-4 text-sm gap-2 rounded-xl",
  lg: "h-12 px-5 text-sm gap-2 rounded-xl",
  icon: "h-10 w-10 rounded-xl",
  "icon-sm": "h-8 w-8 rounded-lg",
};

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: BtnSize; loading?: boolean }
>(function Button({ className, variant = "primary", size = "md", loading, children, disabled, ...p }, ref) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        "inline-flex shrink-0 items-center justify-center font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400 disabled:pointer-events-none disabled:opacity-50 cursor-pointer [&_svg]:size-4",
        btnVariants[variant],
        btnSizes[size],
        className
      )}
      {...p}
    >
      {loading && <Loader2 className="animate-spin" />}
      {children}
    </button>
  );
});

/* ───────────────────────── Inputs ───────────────────────── */
const fieldBase =
  "w-full rounded-xl border border-stone-200 bg-white px-3.5 text-sm text-stone-900 placeholder:text-stone-400 shadow-xs transition focus:border-gold-400 focus:ring-4 focus:ring-gold-100 focus:outline-none disabled:bg-stone-50";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...p },
  ref
) {
  return <input ref={ref} className={cn(fieldBase, "h-10", className)} {...p} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...p }, ref) {
    return <textarea ref={ref} className={cn(fieldBase, "py-2.5 leading-relaxed min-h-24", className)} {...p} />;
  }
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className, children, ...p },
  ref
) {
  return (
    <span className={cn("relative block", className)}>
      <select ref={ref} className={cn(fieldBase, "h-10 cursor-pointer appearance-none pr-9")} {...p}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-stone-400" />
    </span>
  );
});

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="text-xs font-medium text-stone-600">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-stone-400">{hint}</span>}
    </label>
  );
}

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: ReactNode;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="group inline-flex items-center gap-3 text-left text-sm text-stone-700 cursor-pointer"
    >
      <span
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full transition-colors",
          checked ? "bg-gold-500" : "bg-stone-300"
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
            checked && "translate-x-5"
          )}
        />
      </span>
      {label}
    </button>
  );
}

export function Checkbox({
  checked,
  indeterminate,
  onChange,
  className,
  ...rest
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (v: boolean) => void;
  className?: string;
  "aria-label"?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = !!indeterminate;
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      onClick={(e) => e.stopPropagation()}
      className={cn("h-4 w-4 cursor-pointer rounded border-stone-300 accent-stone-900", className)}
      {...rest}
    />
  );
}

/* ───────────────────────── Segmented / Tabs ───────────────────────── */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  size = "md",
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode; count?: number }[];
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <div className={cn("inline-flex rounded-xl bg-stone-100 p-1", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            "inline-flex flex-1 items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap transition cursor-pointer [&_svg]:size-4",
            size === "sm" ? "h-7 px-2.5 text-xs" : "h-9 px-3.5 text-sm",
            value === o.value ? "bg-white text-stone-900 shadow-sm" : "text-stone-500 hover:text-stone-800"
          )}
        >
          {o.label}
          {o.count !== undefined && (
            <span
              className={cn(
                "rounded-md px-1.5 text-[11px] tabular-nums",
                value === o.value ? "bg-gold-100 text-gold-800" : "bg-stone-200/70 text-stone-500"
              )}
            >
              {o.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/* ───────────────────────── Badge / Card ───────────────────────── */
const badgeTones = {
  neutral: "bg-stone-100 text-stone-600",
  gold: "bg-gold-100 text-gold-800",
  green: "bg-emerald-50 text-emerald-700",
  blue: "bg-sky-50 text-sky-700",
  red: "bg-red-50 text-red-700",
  violet: "bg-violet-50 text-violet-700",
};
export function Badge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: keyof typeof badgeTones;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium whitespace-nowrap [&_svg]:size-3",
        badgeTones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-2xl border border-stone-200/80 bg-white shadow-xs", className)}>{children}</div>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-stone-200/70", className)} />;
}

/* ───────────────────────── Dialog & Sheet ───────────────────────── */
function useLockScroll(open: boolean) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);
}
function useEsc(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  useLockScroll(open);
  useEsc(open, onClose);
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 animate-in bg-stone-950/40 backdrop-blur-[2px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "relative flex max-h-[92dvh] w-full animate-pop flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl",
          size === "sm" ? "sm:max-w-md" : size === "lg" ? "sm:max-w-3xl" : "sm:max-w-xl"
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-stone-100 px-5 pt-5 pb-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-stone-900">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-stone-500">{description}</p>}
          </div>
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Fermer">
            <X />
          </Button>
        </div>
        <div className="scroll-thin flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && (
          <div className="flex flex-col-reverse gap-2 border-t border-stone-100 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useLockScroll(open);
  useEsc(open, onClose);
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 animate-in bg-stone-950/40 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="absolute top-0 right-0 flex h-full w-full max-w-md animate-slide flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-stone-100 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-stone-500">{description}</p>}
          </div>
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Fermer">
            <X />
          </Button>
        </div>
        <div className="scroll-thin flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <div className="flex gap-2 border-t border-stone-100 p-4">{footer}</div>}
      </aside>
    </div>,
    document.body
  );
}

/* ───────────────────────── Menu (actions) ───────────────────────── */
export function Menu({
  trigger,
  children,
  align = "end",
}: {
  trigger: (props: { onClick: (e: ReactMouseEvent) => void; "aria-expanded": boolean }) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: "start" | "end";
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left?: number; right?: number; up?: boolean }>({ top: 0 });
  const anchor = useRef<HTMLSpanElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useEsc(open, close);
  useEffect(() => {
    if (!open) return;
    const h = () => setOpen(false);
    window.addEventListener("scroll", h, true);
    window.addEventListener("resize", h);
    return () => {
      window.removeEventListener("scroll", h, true);
      window.removeEventListener("resize", h);
    };
  }, [open]);
  const toggle = (e: ReactMouseEvent) => {
    e.stopPropagation();
    const r = anchor.current?.getBoundingClientRect();
    if (r) {
      const below = window.innerHeight - r.bottom > 280;
      setPos(
        align === "end"
          ? { top: below ? r.bottom + 6 : r.top - 6, right: window.innerWidth - r.right, up: !below }
          : { top: below ? r.bottom + 6 : r.top - 6, left: r.left, up: !below }
      );
    }
    setOpen((o) => !o);
  };
  const up = !!pos.up;
  return (
    <span ref={anchor} className="inline-flex">
      {trigger({ onClick: toggle, "aria-expanded": open })}
      {open &&
        createPortal(
          <div className="fixed inset-0 z-[60]" onClick={close}>
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ top: pos.top, left: pos.left, right: pos.right, transform: up ? "translateY(-100%)" : undefined }}
              className="fixed min-w-52 animate-pop rounded-xl border border-stone-200 bg-white p-1 shadow-xl"
            >
              {children(close)}
            </div>
          </div>,
          document.body
        )}
    </span>
  );
}

export function MenuItem({
  icon,
  children,
  onClick,
  danger,
  href,
}: {
  icon?: ReactNode;
  children: ReactNode;
  onClick?: () => void;
  danger?: boolean;
  href?: string;
}) {
  const cls = cn(
    "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm cursor-pointer [&_svg]:size-4 [&_svg]:shrink-0",
    danger ? "text-red-600 hover:bg-red-50" : "text-stone-700 hover:bg-stone-100"
  );
  if (href)
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls} onClick={onClick}>
        {icon}
        {children}
      </a>
    );
  return (
    <button type="button" className={cls} onClick={onClick}>
      {icon}
      {children}
    </button>
  );
}
export const MenuSep = () => <div className="my-1 h-px bg-stone-100" />;

/* ───────────────────────── Toasts ───────────────────────── */
type Toast = { id: number; msg: string; tone: "success" | "error" };
const ToastCtx = createContext<(msg: string, tone?: Toast["tone"]) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((msg: string, tone: Toast["tone"] = "success") => {
    const id = Date.now() + Math.random();
    setItems((p) => [...p, { id, msg, tone }]);
    setTimeout(() => setItems((p) => p.filter((t) => t.id !== id)), 3200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[70] flex flex-col items-center gap-2 px-4 md:bottom-6">
        {items.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex animate-pop items-center gap-2.5 rounded-xl bg-stone-900 px-4 py-3 text-sm text-white shadow-xl"
          >
            {t.tone === "success" ? (
              <CheckCircle2 className="size-4 text-emerald-400" />
            ) : (
              <AlertCircle className="size-4 text-red-400" />
            )}
            {t.msg}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ───────────────────────── Confirm ───────────────────────── */
export function useConfirm() {
  const [state, setState] = useState<{
    title: string;
    message: ReactNode;
    confirm: string;
    resolve: (v: boolean) => void;
  } | null>(null);
  const ask = useCallback(
    (title: string, message: ReactNode, confirm = "Supprimer") =>
      new Promise<boolean>((resolve) => setState({ title, message, confirm, resolve })),
    []
  );
  const done = (v: boolean) => {
    state?.resolve(v);
    setState(null);
  };
  const node = (
    <Dialog
      open={!!state}
      onClose={() => done(false)}
      title={state?.title}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={() => done(false)}>
            Annuler
          </Button>
          <Button variant="danger" onClick={() => done(true)}>
            {state?.confirm}
          </Button>
        </>
      }
    >
      <div className="text-sm text-stone-600">{state?.message}</div>
    </Dialog>
  );
  return [ask, node] as const;
}

/* ───────────────────────── Divers ───────────────────────── */
export function EmptyState({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      {icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-50 text-gold-600 [&_svg]:size-6">
          {icon}
        </div>
      )}
      <p className="font-medium text-stone-800">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-stone-500">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-stone-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
