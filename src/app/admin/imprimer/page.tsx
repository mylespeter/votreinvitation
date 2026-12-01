// src/app/admin/imprimer/page.tsx
"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, EmptyState, QRCode, Segmented } from "@/components/my-ui";
import { cn } from "@/components/my-ui/lib/utils";
import { Gate, Page, PageHeader } from "@/components/admin/Gate";
import { useStore } from "@/lib/store";
import { coupleName, displayName, formatWeddingDate } from "@/lib/utils";

export default function PrintRoute() {
  return (
    <Gate need="manage">
      <Suspense>
        <PrintCards />
      </Suspense>
    </Gate>
  );
}

/*
  Cartes à imprimer pour les invitations papier (et numériques si besoin) :
  nom, places, code à 6 chiffres, QR code et table.
  « Sombre & or » reprend volontairement les couleurs de l'invitation (document imprimé).
*/
function PrintCards() {
  const params = useSearchParams();
  const router = useRouter();
  const { invitations, tableById, settings } = useStore();
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const ids = useMemo(() => (params.get("ids") ?? "").split(",").filter(Boolean), [params]);
  const list = invitations.filter((i) => ids.includes(i.id));
  const dark = theme === "dark";

  return (
    <Page>
      <div className="ui-no-print flex flex-col gap-4">
        <PageHeader
          title="Imprimer les cartes"
          subtitle={`${list.length} carte${list.length > 1 ? "s" : ""} • 2 par ligne sur A4`}
          actions={
            <>
              <Button variant="ghost" size="md" icon="left" onClick={() => router.back()}>
                Retour
              </Button>
              <Segmented
                label="Style des cartes"
                value={theme}
                onChange={setTheme}
                items={[
                  { value: "light", label: "Clair (économique)", icon: "sun" },
                  { value: "dark", label: "Sombre & or", icon: "moon" },
                ]}
              />
              <Button size="md" icon="print" onClick={() => window.print()} disabled={!list.length}>
                Imprimer
              </Button>
            </>
          }
        />
      </div>

      {list.length === 0 ? (
        <EmptyState icon="print" title="Aucune invitation sélectionnée" className="py-12">
          Sélectionnez des invitations dans la liste, puis « Imprimer ».
        </EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 print:grid-cols-2 print:gap-3">
          {list.map((inv) => {
            const table = inv.table_id ? tableById.get(inv.table_id) : null;
            return (
              <div
                key={inv.id}
                className={cn("ui-doc ui-avoid-break relative overflow-hidden rounded-lg p-6 text-center", !dark && "border border-line")}
                style={
                  dark
                    ? { background: "radial-gradient(ellipse 80% 50% at 70% 0%, rgba(255,122,26,.35), transparent 70%), #140905", color: "#f5e8da" }
                    : undefined
                }
              >
                <div className={cn("pointer-events-none absolute inset-2 rounded-md border", dark ? "border-[#c98a35]/60" : "border-accent-300")} />
                <p className={cn("m-0 text-[10px] font-semibold uppercase tracking-[0.25em]", dark ? "text-[#e3a95f]" : "text-accent-700")}>{settings.textes.introLabel}</p>
                <p className={cn("m-0 mt-1 font-script text-4xl leading-tight", dark ? "text-[#f6cf8e]" : "text-accent-700")}>{displayName(inv)}</p>
                <p className="m-0 mt-1 text-[10px] uppercase tracking-[0.2em] opacity-70">
                  Valable pour {inv.places} personne{inv.places > 1 ? "s" : ""}
                </p>
                <p className="m-0 mt-3 font-display text-base font-semibold uppercase tracking-[0.15em]">{coupleName(settings)}</p>
                <p className="m-0 font-display text-sm capitalize opacity-80">{formatWeddingDate(settings)}</p>
                <div className="mt-4 flex items-center justify-center gap-5">
                  <QRCode value={inv.code} size={104} margin={2} label={`Code ${inv.code}`} />
                  <div className="text-left">
                    <p className={cn("m-0 text-[9px] font-semibold uppercase tracking-[0.2em]", dark ? "text-[#e3a95f]" : "text-accent-700")}>Code</p>
                    <p className="m-0 font-mono text-xl font-semibold tracking-[0.2em]">{inv.code}</p>
                    <p className={cn("m-0 mt-2 text-[9px] font-semibold uppercase tracking-[0.2em]", dark ? "text-[#e3a95f]" : "text-accent-700")}>{settings.textes.tableLabel}</p>
                    <p className="m-0 font-display text-lg font-semibold">{table?.name ?? "—"}</p>
                  </div>
                </div>
                <p className="m-0 mt-3 text-[9px] uppercase tracking-[0.2em] opacity-60">{settings.hashtag}</p>
              </div>
            );
          })}
        </div>
      )}
    </Page>
  );
}
