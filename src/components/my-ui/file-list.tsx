"use client";

import { Button, IconButton } from "./button";
import { cn } from "./lib/utils";

export interface FileItem {
  id: string;
  name: string;
  /** Type affiché dans le carré : XLS, PDF, JPG… */
  kind: "xls" | "pdf" | "img" | "doc";
  status: "uploading" | "done" | "error";
  /** 0 à 100 pendant l'envoi */
  progress?: number;
  /** « 1,9 Mo » */
  size?: string;
  error?: string;
}

const KIND = {
  xls: { label: "XLS", cls: "bg-ok-bg text-ok-ink" },
  pdf: { label: "PDF", cls: "bg-bad-bg text-bad-ink" },
  img: { label: "JPG", cls: "bg-vio-bg text-vio-ink" },
  doc: { label: "DOC", cls: "bg-info-bg text-info" },
};

/** Fichiers joints : envoi en cours, envoyé, erreur. */
export function FileList({
  files,
  onCancel,
  onDelete,
  onRetry,
  className,
}: {
  files: FileItem[];
  onCancel?: (f: FileItem) => void;
  onDelete?: (f: FileItem) => void;
  onRetry?: (f: FileItem) => void;
  className?: string;
}) {
  return (
    <ul className={cn("m-0 flex list-none flex-col gap-2 p-0 font-normal", className)}>
      {files.map((f) => {
        const k = KIND[f.kind];
        return (
          <li
            key={f.id}
            className={cn(
              "flex min-w-0 items-center gap-2.5 rounded-[10px] border border-line p-2.5",
              f.status === "error" && "border-[color-mix(in_srgb,var(--bad)_35%,var(--line))] bg-[color-mix(in_srgb,var(--bad-bg)_45%,var(--card))]",
            )}
          >
            <span className={cn("inline-flex size-9 flex-none items-center justify-center rounded-md text-[10px] font-bold", k.cls)}>{k.label}</span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <b className="ui-trunc text-[13px] font-medium">{f.name}</b>
              {f.status === "uploading" && (
                <span className="block h-1.5 overflow-hidden rounded-full bg-line-soft" role="progressbar" aria-valuenow={f.progress ?? 0} aria-valuemin={0} aria-valuemax={100} aria-label={`Envoi de ${f.name}`}>
                  <i className="block h-full rounded-full bg-accent transition-[width]" style={{ width: `${f.progress ?? 0}%` }} />
                </span>
              )}
              <small className={cn("text-xs", f.status === "done" ? "text-ok-ink" : f.status === "error" ? "text-bad-ink" : "text-muted")}>
                {f.status === "uploading" && `${f.progress ?? 0} %${f.size ? ` · ${f.size}` : ""}`}
                {f.status === "done" && `Envoyé${f.size ? ` · ${f.size}` : ""}`}
                {f.status === "error" && (f.error ?? "Échec de l'envoi")}
              </small>
            </div>
            {f.status === "uploading" && onCancel && <IconButton icon="x" label="Annuler l'envoi" onClick={() => onCancel(f)} />}
            {f.status === "done" && onDelete && <IconButton icon="trash" label="Supprimer le fichier" onClick={() => onDelete(f)} />}
            {f.status === "error" && onRetry && (
              <Button variant="secondary" size="sm" onClick={() => onRetry(f)}>
                Réessayer
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
