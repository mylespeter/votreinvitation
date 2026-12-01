"use client";

import { useEffect, useRef, useState } from "react";
import { Avatar, type AvatarTone } from "./avatar";
import { Button, IconButton } from "./button";
import { Dialog, DialogBody, DialogFooter, DialogHeader } from "./dialog";
import { useTooltip } from "./tooltip";
import { cn } from "./lib/utils";

/*
  Photo de profil : choisir (ou glisser) une image, la recadrer en rond, valider.
  Recadrage : glisser pour déplacer, molette ou curseur pour zoomer, bouton pour tourner.
  onChange reçoit un Blob JPEG carré (à envoyer au serveur) et une URL d'aperçu.
*/

export interface AvatarUploadProps {
  name: string;
  tone?: AvatarTone;
  /** URL de la photo actuelle */
  src?: string | null;
  onChange?: (file: Blob | null, previewUrl: string | null) => void;
  /** Taille du rond affiché (px) */
  size?: number;
  /** Taille de l'image produite (px) */
  outputSize?: number;
  maxSizeMb?: number;
  className?: string;
}

const VIEW = 280;

export function AvatarUpload({ name, tone = "green", src = null, onChange, size = 88, outputSize = 400, maxSizeMb = 10, className }: AvatarUploadProps) {
  const [photo, setPhoto] = useState<string | null>(src);
  const [raw, setRaw] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => setPhoto(src), [src]);

  const pick = (f: File | undefined) => {
    setError("");
    if (!f) return;
    if (!f.type.startsWith("image/")) return setError("Choisissez une image (JPG, PNG ou WebP).");
    if (f.size > maxSizeMb * 1024 * 1024) return setError(`Image trop lourde : ${(f.size / 1048576).toFixed(1).replace(".", ",")} Mo (maximum ${maxSizeMb} Mo).`);
    setRaw(URL.createObjectURL(f));
  };

  return (
    <div className={cn("flex flex-wrap items-center gap-4", className)}>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          pick(e.dataTransfer.files[0]);
        }}
        className={cn("group relative flex-none rounded-full", over && "ring-[3px] ring-accent ring-offset-2 ring-offset-card")}
        style={{ width: size, height: size }}
      >
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt={`Photo de ${name}`} className="size-full rounded-full border border-line object-cover" />
        ) : (
          <Avatar name={name} tone={tone} tip={name} className="size-full text-[26px]" />
        )}
        <button
          type="button"
          onClick={() => input.current?.click()}
          aria-label={photo ? "Changer la photo" : "Ajouter une photo"}
          data-tip={photo ? "Changer la photo" : "Ajouter une photo"}
          className="absolute bottom-0 right-0 inline-flex size-8 cursor-pointer items-center justify-center rounded-full border-2 border-card bg-accent text-on-accent shadow-[0_1px_3px_rgb(0_0_0/.25)] hover:bg-accent-600"
        >
          <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
            <circle cx="12" cy="13" r="3.5" />
          </svg>
        </button>
      </div>
      <div className="flex min-w-0 flex-col gap-1.5">
        <b className="text-sm font-semibold">Photo de profil</b>
        <span className="text-[13px] text-muted">JPG, PNG ou WebP · {maxSizeMb} Mo maximum. Glissez une image sur le rond.</span>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => input.current?.click()}>
            {photo ? "Changer" : "Choisir une photo"}
          </Button>
          {photo && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setPhoto(null);
                onChange?.(null, null);
              }}
            >
              Retirer
            </Button>
          )}
        </div>
        {error && (
          <span role="alert" className="text-[13px] font-medium text-bad-ink">
            {error}
          </span>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <Cropper
        src={raw}
        outputSize={outputSize}
        onCancel={() => {
          if (raw) URL.revokeObjectURL(raw);
          setRaw(null);
        }}
        onDone={(blob) => {
          if (raw) URL.revokeObjectURL(raw);
          setRaw(null);
          const url = URL.createObjectURL(blob);
          setPhoto(url);
          onChange?.(blob, url);
        }}
      />
    </div>
  );
}

/** Fenêtre de recadrage en rond. */
export function Cropper({ src, outputSize = 400, onCancel, onDone }: { src: string | null; outputSize?: number; onCancel: () => void; onDone: (b: Blob) => void }) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rot, setRot] = useState(0);
  const [off, setOff] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const tip = useTooltip();

  useEffect(() => {
    if (!src) return setImg(null);
    const i = new Image();
    i.onload = () => {
      setImg(i);
      setZoom(1);
      setRot(0);
      setOff({ x: 0, y: 0 });
    };
    i.src = src;
  }, [src]);

  const turned = rot % 180 !== 0;
  const w = img ? (turned ? img.naturalHeight : img.naturalWidth) : 1;
  const h = img ? (turned ? img.naturalWidth : img.naturalHeight) : 1;
  const base = Math.max(VIEW / w, VIEW / h);
  const scale = base * zoom;
  const clamp = (o: { x: number; y: number }, s = scale) => {
    const mx = Math.max(0, (w * s - VIEW) / 2);
    const my = Math.max(0, (h * s - VIEW) / 2);
    return { x: Math.max(-mx, Math.min(mx, o.x)), y: Math.max(-my, Math.min(my, o.y)) };
  };
  const setZ = (z: number) => {
    const nz = Math.max(1, Math.min(4, z));
    setZoom(nz);
    setOff((o) => clamp(o, base * nz));
  };

  const save = () => {
    if (!img) return;
    const c = document.createElement("canvas");
    c.width = c.height = outputSize;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, outputSize, outputSize);
    ctx.translate(outputSize / 2, outputSize / 2);
    ctx.scale(outputSize / VIEW, outputSize / VIEW);
    ctx.translate(off.x, off.y);
    ctx.rotate((rot * Math.PI) / 180);
    ctx.scale(scale, scale);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    c.toBlob((b) => b && onDone(b), "image/jpeg", 0.9);
  };

  return (
    <Dialog open={!!src} onClose={onCancel} size="sm" labelledBy="crop-t">
      <DialogHeader titleId="crop-t" title="Recadrer la photo" description="Glissez pour placer le visage dans le rond." onClose={onCancel} />
      <DialogBody className="items-center">
        <div
          role="img"
          aria-label="Aperçu du recadrage"
          tabIndex={0}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            tip.hide();
            drag.current = { x: e.clientX, y: e.clientY, ox: off.x, oy: off.y };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (d) setOff(clamp({ x: d.ox + e.clientX - d.x, y: d.oy + e.clientY - d.y }));
          }}
          onPointerUp={() => (drag.current = null)}
          onWheel={(e) => setZ(zoom - e.deltaY * 0.0015)}
          onKeyDown={(e) => {
            const s = 10;
            const m: Record<string, [number, number]> = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] };
            if (m[e.key]) {
              e.preventDefault();
              setOff((o) => clamp({ x: o.x + m[e.key][0], y: o.y + m[e.key][1] }));
            } else if (e.key === "+" || e.key === "=") setZ(zoom + 0.1);
            else if (e.key === "-") setZ(zoom - 0.1);
          }}
          className="relative cursor-grab touch-none select-none overflow-hidden rounded-lg bg-[#0b0f17] outline-none focus-visible:shadow-[0_0_0_3px_var(--accent-200)] active:cursor-grabbing"
          style={{ width: VIEW, height: VIEW }}
        >
          {img && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={img.src}
              alt=""
              draggable={false}
              className="pointer-events-none absolute left-1/2 top-1/2 max-w-none"
              style={{
                width: img.naturalWidth,
                height: img.naturalHeight,
                transform: `translate(-50%, -50%) translate(${off.x}px, ${off.y}px) rotate(${rot}deg) scale(${scale})`,
              }}
            />
          )}
          {/* masque rond */}
          <span className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_999px_rgb(0_0_0/.55)]" />
          <span className="pointer-events-none absolute inset-0 rounded-full border-2 border-white/80" />
        </div>
        <div className="flex w-full max-w-[300px] items-center gap-2">
          <IconButton icon="minus" label="Dézoomer" onClick={() => setZ(zoom - 0.2)} />
          <input
            type="range"
            min={1}
            max={4}
            step={0.01}
            value={zoom}
            aria-label="Zoom"
            onChange={(e) => setZ(Number(e.target.value))}
            className="ui-range flex-1"
            style={{ ["--p" as string]: `${((zoom - 1) / 3) * 100}%` }}
          />
          <IconButton icon="plus" label="Zoomer" onClick={() => setZ(zoom + 0.2)} />
          <button
            type="button"
            aria-label="Tourner d'un quart de tour"
            data-tip="Tourner"
            onClick={() => {
              setRot((r) => (r + 90) % 360);
              setOff({ x: 0, y: 0 });
            }}
            className="inline-flex size-7 cursor-pointer items-center justify-center rounded-sm border-0 bg-transparent text-muted hover:bg-soft hover:text-ink"
          >
            <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7" />
            </svg>
          </button>
        </div>
      </DialogBody>
      <DialogFooter>
        <Button variant="secondary" size="md" onClick={onCancel}>
          Annuler
        </Button>
        <Button size="md" onClick={save} disabled={!img}>
          Valider la photo
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
