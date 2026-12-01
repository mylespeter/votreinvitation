// src/app/admin/accueil/page.tsx
"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  Icon,
  InputGroup,
  KeyValue,
  Progress,
  norm,
  useNotify,
} from "@/components/my-ui";
import { cn } from "@/components/my-ui/lib/utils";
import { Gate, Page, PageHeader } from "@/components/admin/Gate";
import { CATEGORY_LABEL, CodeChip, KindBadge } from "@/components/invitations/bits";
import { useStore } from "@/lib/store";
import type { Invitation } from "@/lib/types";
import { displayName, fmtDateTime, timeAgo } from "@/lib/utils";

type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };
type DetectorCtor = new (opts: { formats: string[] }) => Detector;

export default function CheckInRoute() {
  return (
    <Gate need="manage">
      <Suspense>
        <CheckIn />
      </Suspense>
    </Gate>
  );
}

function CheckIn() {
  const params = useSearchParams();
  const { invitations, tableById, profileById, updateInvitation } = useStore();
  const toast = useNotify();
  const [code, setCode] = useState(params.get("code") ?? "");
  const [foundId, setFoundId] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const totals = useMemo(() => {
    const present = invitations.filter((i) => i.checked_in_at);
    return {
      present: present.length,
      presentPlaces: present.reduce((s, i) => s + i.places, 0),
      places: invitations.reduce((s, i) => s + i.places, 0),
      recent: [...present].sort((a, b) => (b.checked_in_at! > a.checked_in_at! ? 1 : -1)).slice(0, 10),
    };
  }, [invitations]);

  /** Recherche par code à 6 chiffres (ou par nom) */
  function lookup(raw: string) {
    const v = raw.trim();
    const digits = v.match(/(\d{6})(?!.*\d)/)?.[1];
    const inv: Invitation | undefined = digits
      ? invitations.find((i) => i.code === digits)
      : v.length >= 2
        ? invitations.find((i) => norm(displayName(i)).includes(norm(v)))
        : undefined;
    setFoundId(inv?.id ?? null);
    setNotFound(!inv);
    if (digits) setCode(digits);
  }

  useEffect(() => {
    const c = params.get("code");
    if (c && invitations.length) lookup(c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invitations.length]);

  const current = foundId ? invitations.find((i) => i.id === foundId) ?? null : null;
  const table = current?.table_id ? tableById.get(current.table_id) : null;

  async function toggle(inv: Invitation) {
    setBusy(true);
    try {
      await updateInvitation(inv.id, { checked_in_at: inv.checked_in_at ? null : new Date().toISOString() });
      if (inv.checked_in_at) toast.info("Présence annulée", { description: displayName(inv) });
      else {
        toast.success(`Bienvenue ${displayName(inv)} !`, { description: table ? `Table : ${table.name}` : "Aucune table attribuée" });
        setTimeout(() => {
          setCode("");
          inputRef.current?.focus();
        }, 400);
      }
    } catch (e) {
      toast.error("Enregistrement impossible", { description: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  // ─── Scanner (caméra) ───
  async function startScan() {
    const BD = (window as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector;
    if (!BD) {
      toast.warning("Scanner non disponible", { description: "Ce navigateur ne lit pas les QR : saisissez le code à 6 chiffres." });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      setScanning(true);
      requestAnimationFrame(async () => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        const detector = new BD({ formats: ["qr_code"] });
        const tick = async () => {
          if (!streamRef.current) return;
          try {
            const res = await detector.detect(video);
            if (res[0]?.rawValue) {
              lookup(res[0].rawValue);
              navigator.vibrate?.(80);
              stopScan();
              return;
            }
          } catch {}
          setTimeout(tick, 250);
        };
        tick();
      });
    } catch {
      toast.error("Caméra inaccessible", { description: "Autorisez la caméra dans le navigateur." });
    }
  }
  function stopScan() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  }
  useEffect(() => stopScan, []);

  const creator = current?.created_by ? profileById.get(current.created_by) : null;

  return (
    <Page>
      <PageHeader title="Accueil jour J" subtitle="Scannez le QR code du pass ou saisissez le code à 6 chiffres." />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                lookup(code);
              }}
              className="flex gap-2"
            >
              <InputGroup
                ref={inputRef}
                icon="search"
                autoFocus
                inputMode="numeric"
                placeholder="Code (6 chiffres) ou nom"
                aria-label="Code ou nom"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  if (/^\d{6}$/.test(e.target.value.trim())) lookup(e.target.value);
                }}
                wrapClassName="h-12 flex-1"
                className="font-mono text-lg tracking-[0.25em] placeholder:font-sans placeholder:text-sm placeholder:tracking-normal"
              />
              <Button type="submit" size="lg" icon="search" iconOnly aria-label="Rechercher" variant="secondary" />
              <Button type="button" size="lg" icon={scanning ? "x" : "grid"} onClick={scanning ? stopScan : startScan} variant={scanning ? "danger" : "primary"}>
                <span className="max-sm:hidden">{scanning ? "Arrêter" : "Scanner"}</span>
              </Button>
            </form>
            {scanning && (
              <div className="relative overflow-hidden rounded-lg bg-inverse">
                <video ref={videoRef} playsInline muted className="aspect-square w-full object-cover sm:aspect-video" />
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="size-52 rounded-2xl border-2 border-accent-300 shadow-[0_0_0_9999px_rgb(0_0_0/.45)]" />
                </div>
              </div>
            )}
          </Card>

          {notFound && (
            <Alert tone="bad" title="Invitation introuvable">
              Vérifiez le code saisi.
            </Alert>
          )}

          {current && (
            <Card className={cn("gap-4", current.checked_in_at ? "border-ok" : "border-accent-300")}>
              <div className="flex flex-wrap items-center gap-2">
                <KindBadge kind={current.kind} />
                <Badge size="sm">{CATEGORY_LABEL[current.category]}</Badge>
                <CodeChip code={current.code} />
                {current.checked_in_at && (
                  <Badge tone="ok" size="sm" dot>
                    Arrivé(e) à {fmtDateTime(current.checked_in_at).slice(11)}
                  </Badge>
                )}
              </div>
              <div>
                <p className="m-0 font-script text-5xl leading-tight text-accent-700">{displayName(current)}</p>
                <p className="m-0 mt-1 text-sm text-ink-2">
                  {current.places} personne{current.places > 1 ? "s" : ""}
                  {current.notes && <span className="text-muted"> · {current.notes}</span>}
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-3 rounded-lg bg-inverse p-4 text-on-inverse">
                  <Icon name="table" size={28} />
                  <div className="min-w-0">
                    <span className="text-xs uppercase tracking-wider opacity-70">Table</span>
                    <p className="m-0 ui-trunc text-2xl font-semibold">{table?.name ?? "Non attribuée"}</p>
                  </div>
                </div>
                <div className="flex flex-col justify-center gap-2">
                  {current.checked_in_at ? (
                    <Button variant="secondary" size="lg" icon="refresh" loading={busy} onClick={() => toggle(current)}>
                      Annuler la présence
                    </Button>
                  ) : (
                    <Button size="lg" icon="check" loading={busy} onClick={() => toggle(current)} className="h-14 text-base">
                      Confirmer l&apos;arrivée
                    </Button>
                  )}
                </div>
              </div>
              {creator && <span className="text-xs text-muted">Invitation créée par {creator.full_name || creator.email}</span>}
            </Card>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader title="Présents" subtitle={`${totals.present} invitation(s) enregistrée(s)`} />
            <span className="text-2xl font-semibold tabular-nums">
              {totals.presentPlaces}
              <span className="text-base font-normal text-muted"> / {totals.places} personnes</span>
            </span>
            <Progress value={totals.places ? (totals.presentPlaces / totals.places) * 100 : 0} color="var(--ok)" />
          </Card>
          <Card>
            <CardHeader title="Dernières arrivées" />
            {totals.recent.length === 0 ? (
              <p className="m-0 py-4 text-center text-[13px] text-muted">Personne pour l&apos;instant</p>
            ) : (
              <KeyValue
                items={totals.recent.map((i) => ({
                  k: (
                    <button type="button" onClick={() => { setFoundId(i.id); setNotFound(false); }} className="cursor-pointer border-0 bg-transparent p-0 text-left text-[13px] text-ink hover:text-accent-700">
                      {displayName(i)}
                    </button>
                  ),
                  v: (
                    <span className="text-xs text-muted">
                      {i.table_id ? tableById.get(i.table_id)?.name : "—"} · {timeAgo(i.checked_in_at)}
                    </span>
                  ),
                }))}
              />
            )}
          </Card>
        </div>
      </div>
    </Page>
  );
}
