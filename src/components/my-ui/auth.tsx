"use client";

import { useEffect, useId, useState } from "react";
import { Button } from "./button";
import { Checkbox } from "./choice";
import { Field, Input } from "./field";
import { Icon } from "./icon";
import { OtpInput, PasswordInput, PhoneInput } from "./inputs";
import { Alert } from "./feedback";
import { cn } from "./lib/utils";

/*
  Écrans de connexion : mise en page + 3 formulaires.
  Les formulaires n'appellent aucune API : ils vous passent les valeurs
  (onSubmit, onVerify…) et affichent l'erreur que vous renvoyez.
    const r = await signIn(values); return r.ok ? true : "Mot de passe incorrect.";
*/

/** Résultat d'une action : true = réussi, texte = message d'erreur à afficher. */
export type AuthResult = true | string | void;

/* ------------------------------- Mise en page ------------------------------- */

/** Page de connexion : formulaire à gauche, panneau de l'école à droite (masqué sur téléphone). */
export function AuthLayout({
  brand,
  aside,
  footer,
  fullScreen = true,
  className,
  children,
}: {
  /** Logo + nom de l'école, en haut du formulaire */
  brand?: React.ReactNode;
  /** Contenu du panneau de droite (message, chiffres, photo…) */
  aside?: React.ReactNode;
  /** Bas de page : aide, mentions */
  footer?: React.ReactNode;
  fullScreen?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("grid w-full bg-page lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]", fullScreen ? "min-h-dvh" : "min-h-[620px]", className)}>
      <div className="flex min-w-0 flex-col px-6 py-8 max-sm:px-4">
        {brand && <div className="flex items-center gap-2.5">{brand}</div>}
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[380px]">{children}</div>
        </div>
        {footer && <div className="text-center text-xs text-muted">{footer}</div>}
      </div>
      {aside && (
        <aside className="relative hidden overflow-hidden bg-accent text-on-accent lg:flex lg:flex-col lg:justify-end lg:p-10">
          <span aria-hidden="true" className="absolute -right-24 -top-24 size-[360px] rounded-full bg-white/10" />
          <span aria-hidden="true" className="absolute -bottom-32 right-24 size-[260px] rounded-full bg-white/[.07]" />
          <div className="relative">{aside}</div>
        </aside>
      )}
    </div>
  );
}

/** Titre + sous-titre d'un écran de connexion. */
export function AuthHeading({ title, description, icon }: { title: React.ReactNode; description?: React.ReactNode; icon?: "lock" | "mail" | "phone" | "key" }) {
  return (
    <div className="mb-6">
      {icon && (
        <span className="mb-4 inline-flex size-11 items-center justify-center rounded-xl bg-accent-100 text-accent-700">
          <Icon name={icon} size={22} />
        </span>
      )}
      <h1 className="text-2xl font-semibold leading-8 text-ink">{title}</h1>
      {description && <p className="mt-1.5 text-sm leading-[21px] text-muted">{description}</p>}
    </div>
  );
}

/* -------------------------------- Connexion -------------------------------- */

export interface LoginValues {
  method: "phone" | "email";
  /** 9 chiffres (téléphone) ou adresse e-mail */
  identifier: string;
  password: string;
  remember: boolean;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginForm({
  onSubmit,
  onForgot,
  methods = ["phone", "email"],
  title = "Connexion",
  description = "Entrez vos identifiants pour accéder à l'espace de l'école.",
  footer,
}: {
  onSubmit: (v: LoginValues) => Promise<AuthResult> | AuthResult;
  onForgot?: () => void;
  /** Moyens d'identification proposés, dans l'ordre */
  methods?: Array<"phone" | "email">;
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Sous le bouton : « Pas encore de compte ? » … */
  footer?: React.ReactNode;
}) {
  const [method, setMethod] = useState(methods[0]);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<{ id?: string; pw?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (method === "phone" && phone.length !== 9) next.id = "Entrez les 9 chiffres du numéro.";
    if (method === "email" && !EMAIL.test(email.trim())) next.id = "Entrez une adresse e-mail valide.";
    if (!password) next.pw = "Entrez votre mot de passe.";
    setErrors(next);
    if (next.id || next.pw) return;
    setBusy(true);
    try {
      const r = await onSubmit({ method, identifier: method === "phone" ? phone : email.trim(), password, remember });
      if (typeof r === "string") setErrors({ form: r });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <AuthHeading title={title} description={description} />
      {methods.length > 1 && (
        <div role="tablist" aria-label="Se connecter avec" className="grid grid-cols-2 gap-1 rounded-lg bg-soft p-1">
          {methods.map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={method === m}
              onClick={() => {
                setMethod(m);
                setErrors({});
              }}
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-md border-0 bg-transparent text-[13px] font-medium text-ink-2 aria-selected:bg-card aria-selected:text-ink aria-selected:shadow-[0_1px_2px_rgb(0_0_0/.08)]"
            >
              <Icon name={m === "phone" ? "phone" : "mail"} size={15} />
              {m === "phone" ? "Téléphone" : "E-mail"}
            </button>
          ))}
        </div>
      )}
      {errors.form && <Alert tone="bad">{errors.form}</Alert>}
      {method === "phone" ? (
        <Field label="Numéro de téléphone" error={errors.id}>
          <PhoneInput value={phone} onChange={setPhone} showHint={false} />
        </Field>
      ) : (
        <Field label="Adresse e-mail" error={errors.id}>
          <Input type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nom@ecole.cd" />
        </Field>
      )}
      <Field
        label="Mot de passe"
        error={errors.pw}
        labelAside={
          onForgot && (
            <button type="button" onClick={onForgot} className="cursor-pointer border-0 bg-transparent p-0 text-[13px] font-semibold text-accent-700 hover:underline">
              Mot de passe oublié ?
            </button>
          )
        }
      >
        <PasswordInput value={password} onChange={setPassword} meter={false} autoComplete="current-password" />
      </Field>
      <Checkbox label="Rester connecté sur cet appareil" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
      <Button type="submit" size="lg" loading={busy} className="mt-1 w-full">
        Se connecter
      </Button>
      {footer && <div className="text-center text-[13px] text-muted">{footer}</div>}
    </form>
  );
}

/* --------------------------- Mot de passe oublié --------------------------- */

export function ForgotPasswordForm({
  onSubmit,
  onBack,
  method: initial = "phone",
}: {
  /** Envoie le code (SMS) ou le lien (e-mail). */
  onSubmit: (v: { method: "phone" | "email"; identifier: string }) => Promise<AuthResult> | AuthResult;
  onBack?: () => void;
  method?: "phone" | "email";
}) {
  const [method, setMethod] = useState(initial);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (method === "phone" && phone.length !== 9) return setError("Entrez les 9 chiffres du numéro.");
    if (method === "email" && !EMAIL.test(email.trim())) return setError("Entrez une adresse e-mail valide.");
    setError("");
    setBusy(true);
    try {
      const r = await onSubmit({ method, identifier: method === "phone" ? phone : email.trim() });
      if (typeof r === "string") setError(r);
      else if (method === "email") setSent(true);
    } finally {
      setBusy(false);
    }
  };

  if (sent)
    return (
      <div className="flex flex-col gap-4">
        <AuthHeading icon="mail" title="Vérifiez vos e-mails" description={<>Si un compte existe pour <b className="text-ink">{email}</b>, un lien pour choisir un nouveau mot de passe vient d'être envoyé. Il reste valable 30 minutes.</>} />
        <Button variant="secondary" onClick={() => setSent(false)}>
          Utiliser une autre adresse
        </Button>
        {onBack && <BackLink onClick={onBack} />}
      </div>
    );

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <AuthHeading
        icon="key"
        title="Mot de passe oublié"
        description={method === "phone" ? "Nous vous envoyons un code par SMS pour choisir un nouveau mot de passe." : "Nous vous envoyons un lien par e-mail pour choisir un nouveau mot de passe."}
      />
      {method === "phone" ? (
        <Field label="Numéro de téléphone du compte" error={error}>
          <PhoneInput value={phone} onChange={setPhone} />
        </Field>
      ) : (
        <Field label="Adresse e-mail du compte" error={error}>
          <Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nom@ecole.cd" />
        </Field>
      )}
      <Button type="submit" size="lg" loading={busy} className="w-full">
        {method === "phone" ? "Recevoir le code par SMS" : "Recevoir le lien"}
      </Button>
      <button
        type="button"
        onClick={() => {
          setMethod(method === "phone" ? "email" : "phone");
          setError("");
        }}
        className="cursor-pointer border-0 bg-transparent p-0 text-[13px] font-semibold text-accent-700 hover:underline"
      >
        {method === "phone" ? "Utiliser mon adresse e-mail" : "Utiliser mon numéro de téléphone"}
      </button>
      {onBack && <BackLink onClick={onBack} />}
    </form>
  );
}

function BackLink({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex cursor-pointer items-center justify-center gap-1.5 border-0 bg-transparent p-0 text-[13px] font-medium text-muted hover:text-ink">
      <Icon name="left" size={15} /> Retour à la connexion
    </button>
  );
}

/* --------------------------------- Code SMS --------------------------------- */

/** Masque le numéro : 97 ••• 3380 */
export function maskPhone(digits: string) {
  return digits.length === 9 ? `+243 ${digits.slice(0, 2)} ••• ${digits.slice(5)}` : digits;
}

export function SmsCodeForm({
  phone,
  length = 6,
  onVerify,
  onResend,
  onBack,
  resendAfter = 45,
  title = "Entrez le code reçu par SMS",
}: {
  /** 9 chiffres : affiché masqué */
  phone: string;
  length?: number;
  /** true si le code est bon, sinon un message d'erreur */
  onVerify: (code: string) => Promise<AuthResult> | AuthResult;
  onResend?: () => Promise<unknown> | unknown;
  onBack?: () => void;
  /** Secondes avant de pouvoir renvoyer un code */
  resendAfter?: number;
  title?: React.ReactNode;
}) {
  const labelId = useId();
  const [left, setLeft] = useState(resendAfter);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reset, setReset] = useState(0);
  const [ok, setOk] = useState(false);

  useEffect(() => {
    if (left <= 0) return;
    const t = window.setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [left]);

  const verify = async (c: string) => {
    if (c.length !== length || busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await onVerify(c);
      if (typeof r === "string") {
        setError(r);
        setReset((n) => n + 1);
        setCode("");
      } else setOk(true);
    } finally {
      setBusy(false);
    }
  };

  const mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        verify(code);
      }}
      className="flex flex-col gap-4"
    >
      <AuthHeading icon="phone" title={title} description={<>Un code à {length} chiffres a été envoyé au <b className="whitespace-nowrap text-ink">{maskPhone(phone)}</b>.</>} />
      <span id={labelId} className="text-[13px] font-semibold">
        Code de vérification
      </span>
      <OtpInput length={length} labelledBy={labelId} resetKey={reset} onChange={setCode} onComplete={verify} className={cn(error && "[&_input]:border-danger")} />
      <div aria-live="polite" className="min-h-5 text-[13px]">
        {error ? <span className="font-medium text-bad-ink">{error}</span> : ok ? <span className="font-medium text-ok-ink">Code vérifié.</span> : null}
      </div>
      <Button type="submit" size="lg" loading={busy} disabled={code.length !== length} className="w-full">
        Vérifier
      </Button>
      <p className="m-0 text-center text-[13px] text-muted">
        Pas reçu ?{" "}
        {left > 0 ? (
          <span className="tabular-nums">Nouveau code possible dans {mm}</span>
        ) : (
          <button
            type="button"
            onClick={async () => {
              await onResend?.();
              setLeft(resendAfter);
              setError("");
              setReset((n) => n + 1);
            }}
            className="cursor-pointer border-0 bg-transparent p-0 font-semibold text-accent-700 hover:underline"
          >
            Renvoyer le code
          </button>
        )}
      </p>
      {onBack && <BackLink onClick={onBack} />}
    </form>
  );
}
