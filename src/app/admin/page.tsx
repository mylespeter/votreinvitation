// src/app/admin/page.tsx
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Badge,
  Button,
  EmptyState,
  Icon,
  Progress,
  Segmented,
  SkeletonPage,
  StatLine,
} from "@/components/my-ui";
import { Page, PageHeader } from "@/components/admin/Gate";
import { InvitationForm } from "@/components/invitations/InvitationForm";
import { OpenDot, TableTag } from "@/components/invitations/bits";
import { useStore } from "@/lib/store";
import { ROLE_DESCRIPTION, ROLE_LABEL, ROLE_TONE } from "@/lib/roles";
import { displayName, formatWeddingDate, timeAgo } from "@/lib/utils";

export default function Dashboard() {
  const { loading, canManage, me } = useStore();
  if (loading) return <SkeletonPage stats="tiles" filters={0} search={false} rows={5} />;
  if (!canManage)
    return (
      <Page>
        <PageHeader title={`Bonjour ${me?.full_name || ""}`.trim()} subtitle={me?.email} />
        <EmptyState icon={me?.active ? "wrench" : "lock"} title={me?.active ? "Espace en préparation" : "Compte désactivé"} className="py-16">
          {me?.active ? (
            <>
              Votre rôle <b>{me ? ROLE_LABEL[me.role] : ""}</b> n&apos;a pas encore de tâches. L&apos;administrateur vous donnera accès quand ce sera prêt.
            </>
          ) : (
            "Votre compte n'est pas activé. Contactez l'administrateur."
          )}
        </EmptyState>
        {me && (
          <div className="flex justify-center">
            <Badge tone={ROLE_TONE[me.role]}>{ROLE_LABEL[me.role]} — {ROLE_DESCRIPTION[me.role]}</Badge>
          </div>
        )}
      </Page>
    );
  return <ManagerDashboard />;
}

function ManagerDashboard() {
  const { invitations, tables, tableById, settings, me } = useStore();
  const [formOpen, setFormOpen] = useState(false);
  const [scope, setScope] = useState<"all" | "mine">("all");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  const list = useMemo(() => (scope === "mine" ? invitations.filter((i) => i.created_by === me?.id) : invitations), [invitations, scope, me]);

  const s = useMemo(() => {
    const dig = list.filter((i) => i.kind === "digital");
    const pap = list.filter((i) => i.kind === "paper");
    return {
      total: list.length,
      places: list.reduce((a, i) => a + i.places, 0),
      dig: dig.length,
      sent: dig.filter((i) => i.sent_at || i.open_count > 0).length,
      opened: dig.filter((i) => i.open_count > 0).length,
      pap: pap.length,
      delivered: pap.filter((i) => i.delivered_at).length,
      seated: list.filter((i) => i.table_id).length,
      recent: [...dig]
        .filter((i) => i.last_opened_at)
        .sort((a, b) => (b.last_opened_at! > a.last_opened_at! ? 1 : -1))
        .slice(0, 6),
    };
  }, [list]);

  const [Y, M, D] = settings.date.split("-").map(Number);
  const [hh, mm] = settings.heure.split(":").map(Number);
  const diff = new Date(Y, M - 1, D, hh || 0, mm || 0).getTime() - now;
  const days = Math.max(0, Math.ceil(diff / 86400000));
  const scopeQ = scope === "mine" ? "&scope=mine" : "";

  // Étapes à suivre : une ligne par chose à faire
  const steps = [
    { label: "Envoyer les liens", done: s.sent, of: s.dig, href: `/admin/invitations?kind=digital${scopeQ}`, hint: s.dig - s.sent ? `${s.dig - s.sent} à envoyer` : "Tout est envoyé" },
    { label: "Liens ouverts", done: s.opened, of: s.sent, href: `/admin/invitations?kind=digital${scopeQ}`, hint: s.sent - s.opened ? `${s.sent - s.opened} pas encore ouvert${s.sent - s.opened > 1 ? "s" : ""}` : "Tous ouverts" },
    { label: "Remettre les cartes papier", done: s.delivered, of: s.pap, href: `/admin/invitations?kind=paper${scopeQ}`, hint: s.pap - s.delivered ? `${s.pap - s.delivered} à remettre` : "Tout est remis" },
    { label: "Placer les invités", done: s.seated, of: s.total, href: `/admin/invitations?kind=tables${scopeQ}`, hint: s.total - s.seated ? `${s.total - s.seated} sans table` : "Tout le monde est placé" },
  ];

  return (
    <Page>
      <PageHeader
        title={`Bonjour${me?.full_name ? ` ${me.full_name.split(" ")[0]}` : ""}`}
        subtitle={`${s.total} invitation${s.total > 1 ? "s" : ""} · ${s.places} place${s.places > 1 ? "s" : ""} · ${tables.length} table${tables.length > 1 ? "s" : ""}`}
        actions={
          <>
            <Segmented
              label="Périmètre"
              value={scope}
              onChange={setScope}
              items={[
                { value: "all", label: "Toutes", icon: "users" },
                { value: "mine", label: "Mes invitations", icon: "user" },
              ]}
            />
            <Button size="md" icon="plus" onClick={() => setFormOpen(true)}>
              Nouvelle invitation
            </Button>
          </>
        }
      />

      {/* Le grand jour : une seule ligne, sobre */}
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-line pb-4">
        <span className="font-script text-4xl leading-none text-accent-700">
          {settings.mariee} &amp; {settings.marie}
        </span>
        <span className="text-sm capitalize text-ink-2">
          {formatWeddingDate(settings)} · {settings.heure.replace(":", "h")}
        </span>
        <span className="ml-auto text-sm font-semibold text-accent-700">{diff > 0 ? (days <= 1 ? "Demain ou presque" : `J-${days}`) : "C'est le jour J"}</span>
      </div>

      <StatLine
        items={[
          { value: s.total, label: "Invitations" },
          { value: s.places, label: "Places" },
          { value: s.dig ? `${Math.round((s.opened / s.dig) * 100)} %` : "—", label: "Liens ouverts", tone: "ok" },
          { value: s.total - s.seated, label: "Sans table", tone: s.total - s.seated ? "warn" : "ok" },
        ]}
      />

      <div className="grid gap-8 lg:grid-cols-5">
        {/* À faire */}
        <section className="lg:col-span-3">
          <h2 className="m-0 mb-1 text-xs font-semibold uppercase tracking-wider text-muted">À faire</h2>
          <ul className="m-0 flex list-none flex-col p-0">
            {steps.map((st) => {
              const complete = st.of > 0 && st.done >= st.of;
              const empty = st.of === 0;
              return (
                <li key={st.label} className="border-b border-line-soft last:border-b-0">
                  <Link href={st.href} className="group flex items-center gap-3 py-3.5 text-inherit no-underline">
                    <span
                      className={
                        "inline-flex size-6 flex-none items-center justify-center rounded-full border " +
                        (complete ? "border-ok bg-ok text-white" : "border-line-strong text-transparent")
                      }
                    >
                      <Icon name="check" size={13} />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <span className="flex items-baseline gap-2">
                        <span className={"text-sm font-medium " + (complete ? "text-muted" : "text-ink")}>{st.label}</span>
                        <span className="ml-auto whitespace-nowrap text-xs text-muted">{empty ? "—" : st.hint}</span>
                      </span>
                      {!empty && <Progress value={(st.done / st.of) * 100} showValue={false} size="sm" color={complete ? "var(--ok)" : "var(--accent)"} />}
                    </span>
                    <span className="w-9 flex-none text-right text-xs tabular-nums text-muted">{empty ? "" : `${st.done}/${st.of}`}</span>
                    <Icon name="right" size={14} className="flex-none text-faint group-hover:text-accent-700" />
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link href="/apercu" target="_blank" className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent-700 no-underline hover:underline">
            <Icon name="eye" size={14} /> Aperçu de l&apos;invitation
          </Link>
        </section>

        {/* Activité */}
        <section className="lg:col-span-2">
          <h2 className="m-0 mb-1 text-xs font-semibold uppercase tracking-wider text-muted">Dernières ouvertures</h2>
          {s.recent.length === 0 ? (
            <p className="m-0 py-6 text-[13px] text-muted">Aucun lien ouvert pour l&apos;instant.</p>
          ) : (
            <ul className="m-0 flex list-none flex-col p-0">
              {s.recent.map((i) => (
                <li key={i.id} className="flex items-center gap-3 border-b border-line-soft py-2.5 last:border-b-0">
                  <OpenDot inv={i} />
                  <span className="ui-trunc flex-1 text-sm">{displayName(i)}</span>
                  <TableTag table={i.table_id ? tableById.get(i.table_id) : null} className="max-sm:hidden" />
                  <span className="whitespace-nowrap text-xs text-muted">{timeAgo(i.last_opened_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <InvitationForm open={formOpen} onClose={() => setFormOpen(false)} />
    </Page>
  );
}
