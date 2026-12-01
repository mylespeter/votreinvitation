"use client";

import { useEffect, useRef, useState } from "react";
import { IconButton } from "./button";
import { bareInput, fieldWrap, useFieldProps } from "./field";
import { Icon, type IconName } from "./icon";
import { useTooltip } from "./tooltip";
import { useControllable } from "./lib/hooks";
import { cn, copyText } from "./lib/utils";

/* ------------------------------ Téléphone +243 ------------------------------ */

/** Préfixes mobiles RDC → réseau. À vérifier avant la mise en production. */
export const DRC_NETWORKS: Record<string, string> = {
  "81": "Vodacom", "82": "Vodacom", "83": "Vodacom",
  "84": "Orange", "85": "Orange", "89": "Orange",
  "90": "Africell",
  "97": "Airtel", "98": "Airtel", "99": "Airtel",
};

/** Garde 9 chiffres : retire un 0 ou un 243 collé au début. */
export function cleanDrcPhone(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.length > 9 && d.startsWith("243")) d = d.slice(3);
  return d.replace(/^0/, "").slice(0, 9);
}
export const formatDrcPhone = (d: string) => [d.slice(0, 2), d.slice(2, 5), d.slice(5, 9)].filter(Boolean).join(" ");

function DrcFlag() {
  return (
    <svg viewBox="0 0 20 14" width={20} height={14} aria-hidden="true" className="flex-none rounded-[2px]">
      <rect width="20" height="14" fill="#007fff" />
      <path d="M0 14V10.6L15.4 0H20v3.4L4.6 14z" fill="#f7d618" />
      <path d="M0 14v-2.2L17.2 0H20v2.2L2.8 14z" fill="#ce1021" />
      <path d="M4 1.3l.6 1.4 1.5.1-1.2 1 .4 1.5L4 4.5l-1.3.8.4-1.5-1.2-1 1.5-.1z" fill="#f7d618" />
    </svg>
  );
}

/**
 * Numéro RDC : mise en forme « 97 214 3380 », réseau détecté.
 * `value` / `onChange` donnent les 9 chiffres sans espaces.
 */
export function PhoneInput({
  value,
  defaultValue = "",
  onChange,
  showHint = true,
  id,
}: {
  value?: string;
  defaultValue?: string;
  onChange?: (digits: string) => void;
  showHint?: boolean;
  id?: string;
}) {
  const [digits, setDigits] = useControllable(value, cleanDrcPhone(defaultValue), onChange);
  const a = useFieldProps({ id });
  const hintId = `${a.id}-tel`;
  const net = DRC_NETWORKS[digits.slice(0, 2)];
  const left = 9 - digits.length;
  return (
    <>
      <span className="flex h-10 overflow-hidden rounded-md border border-line-strong bg-card font-normal transition-[border-color,box-shadow] focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--accent-200)]">
        <span className="inline-flex items-center gap-1.5 border-r border-line bg-head px-3 font-medium tabular-nums text-ink-2">
          <DrcFlag />
          +243
        </span>
        <input
          id={a.id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          aria-describedby={[a["aria-describedby"], showHint ? hintId : ""].filter(Boolean).join(" ") || undefined}
          value={formatDrcPhone(digits)}
          onChange={(e) => setDigits(cleanDrcPhone(e.target.value))}
          className={cn(bareInput, "px-3 tabular-nums")}
        />
      </span>
      {showHint && (
        <span id={hintId} className="font-normal text-muted">
          {left ? (
            `${left} chiffre${left > 1 ? "s" : ""} manquant${left > 1 ? "s" : ""}`
          ) : (
            <span className="font-medium text-ok-ink">Numéro complet</span>
          )}
          {net && ` · réseau ${net}`}
        </span>
      )}
    </>
  );
}

/* ------------------------------- Mot de passe ------------------------------- */

export function passwordScore(v: string): 0 | 1 | 2 | 3 | 4 {
  if (v.length < 8) return 0;
  let n = 1;
  if (/[a-z]/.test(v) && /[A-Z]/.test(v)) n++;
  if (/\d/.test(v)) n++;
  if (/[^A-Za-z0-9]/.test(v) || v.length >= 14) n++;
  return n as 1 | 2 | 3 | 4;
}
const LEVELS = [
  ["Trop court", ""],
  ["Faible", "var(--bad)"],
  ["Moyen", "var(--warn)"],
  ["Bon", "var(--ok)"],
  ["Solide", "var(--ok)"],
] as const;

/** Mot de passe avec bouton afficher / masquer et jauge de solidité. */
export function PasswordInput({
  value,
  defaultValue = "",
  onChange,
  meter = true,
  autoComplete = "new-password",
  id,
}: {
  value?: string;
  defaultValue?: string;
  onChange?: (v: string) => void;
  meter?: boolean;
  autoComplete?: string;
  id?: string;
}) {
  const [v, setV] = useControllable(value, defaultValue, onChange);
  const [show, setShow] = useState(false);
  const a = useFieldProps({ id });
  const tip = useTooltip();
  const eye = useRef<HTMLButtonElement>(null);
  const n = passwordScore(v);
  const hintId = `${a.id}-pw`;
  return (
    <>
      <span className={cn(fieldWrap, "pr-1.5")}>
        <input
          id={a.id}
          type={show ? "text" : "password"}
          value={v}
          autoComplete={autoComplete}
          aria-describedby={[a["aria-describedby"], meter ? hintId : ""].filter(Boolean).join(" ") || undefined}
          onChange={(e) => setV(e.target.value)}
          className={bareInput}
        />
        <IconButton
          ref={eye}
          icon={show ? "eye-off" : "eye"}
          label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          aria-pressed={show}
          onClick={() => {
            setShow(!show);
            if (eye.current) tip.show(eye.current, show ? "Afficher le mot de passe" : "Masquer le mot de passe", true);
          }}
        />
      </span>
      {meter && (
        <>
          <span aria-hidden="true" className="grid grid-cols-4 gap-1">
            {[0, 1, 2, 3].map((i) => (
              <i key={i} className="h-1 rounded-full bg-line transition-colors duration-200" style={i < n ? { background: LEVELS[n][1] } : undefined} />
            ))}
          </span>
          <span id={hintId} className="font-normal text-muted">
            {LEVELS[n][0]}
            {n < 3 && " · 8 caractères minimum, avec majuscules et chiffres"}
          </span>
        </>
      )}
    </>
  );
}

/* ------------------------------- Code SMS (OTP) ------------------------------ */

/** Cases de code : passage automatique, collage du code entier, Retour arrière. */
export function OtpInput({
  length = 6,
  onComplete,
  onChange,
  labelledBy,
  className,
  resetKey,
}: {
  length?: number;
  onComplete?: (code: string) => void;
  onChange?: (code: string) => void;
  labelledBy?: string;
  className?: string;
  /** Change cette valeur pour vider les cases */
  resetKey?: unknown;
}) {
  const [cells, setCells] = useState<string[]>(() => Array(length).fill(""));
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const done = cells.every(Boolean);

  useEffect(() => {
    setCells(Array(length).fill(""));
  }, [resetKey, length]);

  const update = (next: string[]) => {
    setCells(next);
    const code = next.join("");
    onChange?.(code);
    if (next.every(Boolean)) onComplete?.(code);
  };
  const spread = (v: string, from: number) => {
    const next = [...cells];
    for (let k = 0; k < v.length && from + k < length; k++) next[from + k] = v[k];
    update(next);
    refs.current[Math.min(length - 1, from + v.length)]?.focus();
  };

  return (
    <div role="group" aria-labelledby={labelledBy} className={cn("flex gap-2", className)}>
      {cells.map((c, i) => (
        <input
          key={i}
          ref={(n) => {
            refs.current[i] = n;
          }}
          value={c}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`Chiffre ${i + 1} sur ${length}`}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, "");
            if (v.length > 1) return spread(v, i);
            const next = [...cells];
            next[i] = v;
            update(next);
            if (v) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !c && i > 0) {
              e.preventDefault();
              const next = [...cells];
              next[i - 1] = "";
              update(next);
              refs.current[i - 1]?.focus();
            } else if (e.key === "ArrowLeft" && i > 0) {
              e.preventDefault();
              refs.current[i - 1]?.focus();
            } else if (e.key === "ArrowRight" && i < length - 1) {
              e.preventDefault();
              refs.current[i + 1]?.focus();
            }
          }}
          onPaste={(e) => {
            e.preventDefault();
            spread(e.clipboardData.getData("text").replace(/\D/g, ""), i);
          }}
          className={cn(
            "h-12 w-auto min-w-0 max-w-12 flex-1 rounded-md border border-line-strong bg-card p-0 text-center text-xl font-semibold text-ink outline-none",
            "focus:border-accent focus:shadow-[0_0_0_3px_var(--accent-200)]",
            done && "border-ok bg-ok-bg",
          )}
        />
      ))}
    </div>
  );
}

/* --------------------------------- Quantité --------------------------------- */

export function NumberStepper({
  value,
  defaultValue = 1,
  onChange,
  min = 0,
  max = 99,
  step = 1,
  labelledBy,
  decLabel = "Un de moins",
  incLabel = "Un de plus",
  describedBy,
}: {
  value?: number;
  defaultValue?: number;
  onChange?: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  labelledBy?: string;
  decLabel?: string;
  incLabel?: string;
  describedBy?: string;
}) {
  const [v, setV] = useControllable(value, defaultValue, onChange);
  const [text, setText] = useState(String(v));
  useEffect(() => setText(String(v)), [v]);
  const set = (n: number) => setV(Math.max(min, Math.min(max, Number.isFinite(n) ? n : min)));
  const btn =
    "inline-flex h-full w-10 cursor-pointer items-center justify-center border-0 bg-head text-ink hover:bg-soft disabled:cursor-not-allowed disabled:text-faint disabled:hover:bg-head";
  return (
    <div role="group" aria-labelledby={labelledBy} className="inline-flex h-10 items-center self-start overflow-hidden rounded-md border border-line-strong font-normal">
      <button type="button" className={btn} disabled={v <= min} onClick={() => set(v - step)} aria-label={decLabel} data-tip={decLabel}>
        <Icon name="minus" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        value={text}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        onChange={(e) => setText(e.target.value.replace(/[^\d-]/g, ""))}
        onBlur={() => set(parseInt(text, 10))}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp") {
            e.preventDefault();
            set(v + step);
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            set(v - step);
          } else if (e.key === "Enter") set(parseInt(text, 10));
        }}
        className="h-full w-[52px] border-x border-y-0 border-line bg-card text-center text-[15px] font-semibold text-ink outline-none"
      />
      <button type="button" className={btn} disabled={v >= max} onClick={() => set(v + step)} aria-label={incLabel} data-tip={incLabel}>
        <Icon name="plus" />
      </button>
    </div>
  );
}

/* --------------------------------- Curseur --------------------------------- */

export function RangeSlider({
  value,
  defaultValue = 0,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  format = (v: number) => String(v),
  id,
  describedBy,
}: {
  value?: number;
  defaultValue?: number;
  onChange?: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  format?: (v: number) => string;
  id?: string;
  describedBy?: string;
}) {
  const [v, setV] = useControllable(value, defaultValue, onChange);
  const a = useFieldProps({ id });
  return (
    <input
      id={a.id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={v}
      aria-valuetext={format(v)}
      aria-describedby={describedBy ?? a["aria-describedby"]}
      onChange={(e) => setV(Number(e.target.value))}
      style={{ ["--p" as string]: `${((v - min) / (max - min || 1)) * 100}%` }}
      className="ui-range"
    />
  );
}

/* ------------------------------- Jours à cocher ------------------------------ */

export function DayChips<V extends string>({
  options,
  value,
  onChange,
  labelledBy,
  className,
}: {
  options: Array<{ value: V; label: string }>;
  value: V[];
  onChange: (v: V[]) => void;
  labelledBy?: string;
  className?: string;
}) {
  return (
    <div role="group" aria-labelledby={labelledBy} className={cn("flex flex-wrap gap-1.5", className)}>
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((x) => x !== o.value) : [...value, o.value])}
            className="h-9 min-w-12 cursor-pointer rounded-md border border-line-strong bg-card px-2.5 text-[13px] font-medium text-ink-2 aria-pressed:border-accent aria-pressed:bg-accent-100 aria-pressed:font-semibold aria-pressed:text-accent-700"
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* --------------------------------- Copier --------------------------------- */

/** Bouton copier : passe en vert et affiche « Copié ! ». */
export function CopyButton({ text, label = "Copier", icon = "copy" as IconName, className }: { text: string; label?: string; icon?: IconName; className?: string }) {
  const tip = useTooltip();
  const [ok, setOk] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <IconButton
      ref={ref}
      icon={icon}
      label={label}
      className={cn(ok && "text-ok hover:text-ok", className)}
      onClick={async () => {
        const done = await copyText(text);
        setOk(done);
        if (ref.current) tip.show(ref.current, done ? "Copié !" : "Copie impossible", true);
        window.setTimeout(() => {
          setOk(false);
          tip.hide();
        }, 1400);
      }}
    />
  );
}

/** Champ en lecture seule avec bouton copier (lien d'inscription…). */
export function CopyField({ value, icon = "link", copyLabel = "Copier le lien", id }: { value: string; icon?: IconName; copyLabel?: string; id?: string }) {
  const a = useFieldProps({ id });
  return (
    <span className={cn(fieldWrap, "pr-1.5")}>
      <Icon name={icon} />
      <input
        id={a.id}
        aria-describedby={a["aria-describedby"]}
        readOnly
        value={value}
        onFocus={(e) => e.currentTarget.select()}
        className={cn(bareInput, "text-ink-2")}
      />
      <CopyButton text={value} label={copyLabel} />
    </span>
  );
}
