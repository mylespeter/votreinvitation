// src/components/settings/MediaUpload.tsx
"use client";

import { authFetch } from "@/lib/api";
import { useRef, useState } from "react";
import { Button, Icon, Spinner, useNotify } from "@/components/my-ui";
import { cn } from "@/components/my-ui/lib/utils";

/** Redimensionne une image dans le navigateur (aperçu WhatsApp : idéalement < 300 Ko). */
async function resizeImage(file: File, maxW: number, quality = 0.85): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxW / bmp.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality));
  if (!blob) return file;
  return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
}

export function MediaUpload({
  value,
  defaultValue,
  onChange,
  folder,
  kind = "image",
  maxWidth = 1600,
  aspect = "aspect-video",
  dark = true,
}: {
  value: string;
  defaultValue: string;
  onChange: (url: string) => void;
  folder: string;
  kind?: "image" | "audio";
  maxWidth?: number;
  aspect?: string;
  /** Fond sombre derrière l'image (lettrage clair) */
  dark?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const toast = useNotify();
  const src = value || defaultValue;

  async function upload(file: File) {
    setBusy(true);
    try {
      const f = kind === "image" ? await resizeImage(file, maxWidth) : file;
      const body = new FormData();
      body.append("file", f);
      body.append("folder", folder);
      const res = await authFetch("/api/upload", { method: "POST", body });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Échec de l'envoi");
      onChange(json.url);
      toast.success("Fichier envoyé", { description: "Pensez à enregistrer." });
    } catch (e) {
      toast.error("Envoi impossible", { description: (e as Error).message });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {kind === "image" ? (
        <button
          type="button"
          onClick={() => input.current?.click()}
          aria-label="Changer l'image"
          className={cn(
            "group relative block w-full cursor-pointer overflow-hidden rounded-lg border border-line p-0",
            dark ? "bg-inverse" : "bg-head",
            aspect,
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {src && <img src={src} alt="" className="h-full w-full object-contain" />}
          <span className="absolute inset-0 flex items-center justify-center gap-2 bg-inverse/0 text-sm font-semibold text-on-inverse opacity-0 transition group-hover:bg-inverse/50 group-hover:opacity-100">
            {busy ? <Spinner /> : <Icon name="upload" />} Changer l&apos;image
          </span>
        </button>
      ) : (
        <div className="flex items-center gap-3 rounded-md border border-line bg-head p-2.5">
          <span className="inline-flex size-8 flex-none items-center justify-center rounded-md bg-accent-100 text-accent-700">
            <Icon name="bell" />
          </span>
          <audio src={src} controls className="h-9 min-w-0 flex-1" />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant="secondary" icon="upload" loading={busy} onClick={() => input.current?.click()}>
          {kind === "image" ? "Téléverser une image" : "Téléverser un audio"}
        </Button>
        {value && (
          <Button type="button" size="sm" variant="ghost" icon="refresh" onClick={() => onChange("")}>
            Par défaut
          </Button>
        )}
      </div>
      <input ref={input} type="file" hidden accept={kind === "image" ? "image/*" : "audio/*"} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
    </div>
  );
}
