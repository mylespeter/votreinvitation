"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./icon";
import { cn } from "./lib/utils";

/*
  Pages d'état : 404, erreur serveur (500), hors ligne, maintenance.
  + useOnline() et OfflineBanner pour prévenir quand la connexion tombe.

  Avec Next.js :
    app/not-found.tsx → <StatusPage kind="404" actions={<ButtonLink href="/">…</ButtonLink>} />
    app/error.tsx     → <StatusPage kind="500" code={error.digest} actions={<Button onClick={reset}>…</Button>} />
*/

export type StatusKind = "404" | "500" | "offline" | "maintenance" | "forbidden";

const DEFAULTS: Record<StatusKind, { eyebrow: string; title: string; description: string }> = {
  "404": {
    eyebrow: "Erreur 404",
    title: "Cette page n'existe pas",
    description: "Le lien est peut-être ancien, ou la page a été déplacée. Vérifiez l'adresse ou revenez à l'accueil.",
  },
  "500": {
    eyebrow: "Erreur 500",
    title: "Un problème est survenu de notre côté",
    description: "Vos données ne sont pas perdues. Réessayez dans un instant ; si cela continue, contactez l'assistance avec le code ci-dessous.",
  },
  offline: {
    eyebrow: "Hors ligne",
    title: "Pas de connexion internet",
    description: "Vérifiez vos données mobiles ou le Wi-Fi. La page se rechargera dès que la connexion revient.",
  },
  maintenance: {
    eyebrow: "Maintenance",
    title: "Nous améliorons la plateforme",
    description: "L'application est momentanément indisponible. Aucune donnée n'est perdue pendant l'opération.",
  },
  forbidden: {
    eyebrow: "Accès refusé",
    title: "Vous n'avez pas accès à cette page",
    description: "Votre rôle ne permet pas d'ouvrir cette page. Demandez l'accès à l'administrateur de l'école.",
  },
};

export function StatusPage({
  kind,
  title,
  description,
  eyebrow,
  actions,
  code,
  until,
  fullScreen = true,
  className,
  children,
}: {
  kind: StatusKind;
  title?: React.ReactNode;
  description?: React.ReactNode;
  eyebrow?: React.ReactNode;
  /** Boutons (Accueil, Réessayer…) */
  actions?: React.ReactNode;
  /** Code d'erreur à communiquer à l'assistance (error.digest) */
  code?: string;
  /** Maintenance : heure de retour prévue */
  until?: Date;
  /** Occupe toute la hauteur de l'écran (false pour l'afficher dans un cadre) */
  fullScreen?: boolean;
  className?: string;
  /** Contenu en plus sous les boutons (liens utiles…) */
  children?: React.ReactNode;
}) {
  const d = DEFAULTS[kind];
  const back = until?.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  return (
    <main
      className={cn(
        "flex w-full flex-col items-center justify-center bg-page px-5 py-12 text-center",
        fullScreen ? "min-h-dvh" : "min-h-[440px]",
        className,
      )}
    >
      <div className="flex max-w-[460px] flex-col items-center">
        <StatusArt kind={kind} />
        <span className="mt-6 text-[13px] font-semibold text-accent-700">{eyebrow ?? d.eyebrow}</span>
        <h1 className="mt-1.5 text-2xl font-semibold leading-8 text-ink max-sm:text-xl">{title ?? d.title}</h1>
        <p className="mt-2 text-[15px] leading-6 text-muted">{description ?? d.description}</p>
        {back && (
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-accent-100 px-3.5 py-1.5 text-[13px] font-semibold text-accent-700">
            <Icon name="clock" size={15} /> Retour prévu vers {back}
          </p>
        )}
        {kind === "offline" && <OnlineWatcher />}
        {actions && <div className="mt-6 flex flex-wrap justify-center gap-2.5">{actions}</div>}
        {code && (
          <p className="mt-5 text-xs text-muted">
            Code de l'erreur : <code className="rounded bg-soft px-1.5 py-0.5 font-mono text-ink-2">{code}</code>
          </p>
        )}
        {children && <div className="mt-6 w-full">{children}</div>}
      </div>
    </main>
  );
}

/** Recharge la page quand la connexion revient. */
function OnlineWatcher() {
  const online = useOnline();
  const was = useRef(online);
  useEffect(() => {
    if (online && !was.current) window.location.reload();
    was.current = online;
  }, [online]);
  return (
    <p role="status" className="mt-4 inline-flex items-center gap-2 text-[13px] text-muted">
      <i className={cn("size-2 rounded-full", online ? "bg-ok" : "bg-warn animate-pulse")} />
      {online ? "Connexion rétablie" : "En attente de connexion…"}
    </p>
  );
}

/* Illustrations simples (traits du kit), lisibles en clair et en sombre */
function StatusArt({ kind }: { kind: StatusKind }) {
  const box = "relative flex size-[120px] items-center justify-center";
  if (kind === "404")
    return (
      <div className="flex h-[120px] items-center justify-center" aria-hidden="true">
        <span className="text-[64px] font-bold leading-none tracking-tight text-line-strong">4</span>
        <span className="mx-1.5 flex size-14 flex-none items-center justify-center rounded-full bg-accent-100 text-accent-700">
          <Icon name="search" size={28} />
        </span>
        <span className="text-[64px] font-bold leading-none tracking-tight text-line-strong">4</span>
      </div>
    );
  const icon = { "500": "alert", offline: "wifi-off", maintenance: "wrench", forbidden: "lock" }[kind] as "alert";
  const tone = {
    "500": "bg-bad-bg text-bad-ink",
    offline: "bg-warn-bg text-warn-ink",
    maintenance: "bg-accent-100 text-accent-700",
    forbidden: "bg-soft text-ink-2",
  }[kind];
  return (
    <div className={box} aria-hidden="true">
      <span className="absolute inset-0 rounded-full border border-dashed border-line-strong" />
      <span className="absolute inset-[14px] rounded-full bg-head" />
      <span className={cn("relative flex size-16 items-center justify-center rounded-2xl", tone)}>
        <Icon name={icon} size={30} />
      </span>
    </div>
  );
}

/* ------------------------------- Connexion ------------------------------- */

/** true quand le navigateur a une connexion. */
export function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const up = () => setOnline(navigator.onLine);
    up();
    window.addEventListener("online", up);
    window.addEventListener("offline", up);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", up);
    };
  }, []);
  return online;
}

/**
 * Bandeau en bas de l'écran quand la connexion tombe, puis « De retour en ligne »
 * pendant 3 s. À poser une fois dans app/layout.tsx.
 * `online` permet de le piloter soi-même (tests, démo).
 */
export function OfflineBanner({
  online: forced,
  message = "Vous êtes hors ligne. Vos saisies sont gardées et partiront au retour de la connexion.",
  className,
}: {
  online?: boolean;
  message?: React.ReactNode;
  className?: string;
}) {
  const auto = useOnline();
  const online = forced ?? auto;
  const [back, setBack] = useState(false);
  const prev = useRef(online);
  useEffect(() => {
    if (online && !prev.current) {
      setBack(true);
      const t = window.setTimeout(() => setBack(false), 3000);
      prev.current = online;
      return () => window.clearTimeout(t);
    }
    prev.current = online;
    if (!online) setBack(false);
  }, [online]);

  const show = !online || back;
  return (
    <div role="status" aria-live="polite" className={cn("pointer-events-none fixed inset-x-0 bottom-4 z-[90] flex justify-center px-4", className)}>
      {show && (
        <div
          className={cn(
            "pointer-events-auto flex max-w-[560px] items-center gap-3 rounded-xl px-4 py-3 text-sm shadow-menu animate-toast-in",
            online ? "bg-ok-bg text-ok-ink" : "bg-inverse text-on-inverse",
          )}
        >
          <Icon name={online ? "check" : "wifi-off"} size={18} className="flex-none" />
          <span>{online ? "De retour en ligne." : message}</span>
        </div>
      )}
    </div>
  );
}
