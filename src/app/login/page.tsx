// src/app/login/page.tsx
"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Logo } from "@/components/Logo";
import { Alert, Button, Field, Input, PasswordInput } from "@/components/my-ui";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const next = params.get("next") || "/admin";

  // Déjà connecté : on va directement à l'application
  useEffect(() => {
    fetch("/api/session", { cache: "no-store" }).then((r) => {
      if (r.ok) router.replace(next);
    });
  }, [router, next]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Connexion impossible.");
        setBusy(false);
        return;
      }
      window.location.replace(next);
    } catch {
      setError("Serveur injoignable. Vérifiez votre réseau.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {error && <Alert tone="bad">{error}</Alert>}
      <Field label="E-mail">
        <Input type="email" autoComplete="username" autoFocus required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@exemple.com" />
      </Field>
      <Field label="Mot de passe">
        <PasswordInput autoComplete="current-password" value={password} onChange={setPassword} meter={false} />
      </Field>
      <Button type="submit" size="lg" loading={busy} className="mt-1 w-full">
        Se connecter
      </Button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden bg-page px-4 py-10">
      {/* Fond : trame de points + deux halos de couleur floutés */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-60"
        style={{
          backgroundImage: "radial-gradient(var(--line-strong) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
          maskImage: "radial-gradient(ellipse 70% 60% at 50% 45%, #000 30%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse 70% 60% at 50% 45%, #000 30%, transparent 75%)",
        }}
      />
      <div aria-hidden className="pointer-events-none absolute -left-32 -top-32 -z-10 size-[26rem] rounded-full opacity-35 blur-3xl" style={{ background: "var(--accent)" }} />
      <div aria-hidden className="pointer-events-none absolute -bottom-40 -right-24 -z-10 size-[24rem] rounded-full opacity-25 blur-3xl" style={{ background: "var(--info)" }} />

      <div className="flex w-full max-w-[26rem] animate-pop-in flex-col items-center gap-7">
        <Logo vertical className="h-28" />

        <div className="w-full rounded-3xl border border-line bg-card/80 p-6 shadow-pop backdrop-blur-xl sm:p-8">
          <div className="mb-6 flex flex-col gap-1">
            <h1 className="m-0 text-[22px] font-semibold tracking-tight">Bon retour 👋</h1>
            <p className="m-0 text-[13px] text-muted">Connectez-vous pour gérer vos invitations.</p>
          </div>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>

        <p className="m-0 flex items-center gap-1.5 text-xs text-faint">
          <span className="size-1.5 rounded-full bg-ok" /> Connexion sécurisée · accès sur invitation de l&apos;administrateur
        </p>
      </div>
    </main>
  );
}
