"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Button } from "./button";
import { cn } from "./lib/utils";

/*
  Pad de signature (souris, doigt ou stylet).
  - Trait lissé, plus fin quand on va vite (comme un stylo).
  - S'adapte à la largeur et aux écrans haute densité.
  - L'encre suit le thème à l'écran, mais l'export est toujours en encre foncée
    sur fond transparent (ou blanc), prêt pour un PDF ou une impression.

  const ref = useRef<SignaturePadHandle>(null);
  <SignaturePad ref={ref} onChange={(empty) => …} />
  ref.current?.toDataURL()  // "data:image/png;base64,…"
  ref.current?.toBlob()     // Promise<Blob>
*/

type Pt = { x: number; y: number; w: number };
export interface SignaturePadHandle {
  clear: () => void;
  undo: () => void;
  isEmpty: () => boolean;
  /** PNG (fond transparent) ou JPEG (fond blanc) */
  toDataURL: (type?: "image/png" | "image/jpeg") => string;
  toBlob: (type?: "image/png" | "image/jpeg") => Promise<Blob | null>;
}

export interface SignaturePadProps {
  height?: number;
  /** Texte sous la ligne */
  hint?: string;
  onChange?: (isEmpty: boolean) => void;
  /** Boutons Effacer / Annuler intégrés */
  showControls?: boolean;
  disabled?: boolean;
  label?: string;
  className?: string;
}

function drawStrokes(ctx: CanvasRenderingContext2D, strokes: Pt[][], color: string) {
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const s of strokes) {
    if (s.length === 1) {
      ctx.beginPath();
      ctx.arc(s[0].x, s[0].y, s[0].w / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    for (let i = 1; i < s.length; i++) {
      const p0 = s[i - 2] ?? s[i - 1];
      const p1 = s[i - 1];
      const p2 = s[i];
      // courbe entre les milieux : trait lisse
      const m0 = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 };
      const m1 = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      ctx.beginPath();
      ctx.lineWidth = (p1.w + p2.w) / 2;
      ctx.moveTo(i === 1 ? p1.x : m0.x, i === 1 ? p1.y : m0.y);
      ctx.quadraticCurveTo(p1.x, p1.y, m1.x, m1.y);
      if (i === s.length - 1) ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }
  }
}

export const SignaturePad = forwardRef<SignaturePadHandle, SignaturePadProps>(function SignaturePad(
  { height = 180, hint = "Signez au-dessus de la ligne", onChange, showControls = true, disabled, label = "Zone de signature", className },
  ref,
) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const strokes = useRef<Pt[][]>([]);
  const current = useRef<Pt[] | null>(null);
  const last = useRef<{ x: number; y: number; t: number } | null>(null);
  const [empty, setEmpty] = useState(true);
  const [width, setWidth] = useState(0);

  const ink = () => getComputedStyle(document.documentElement).getPropertyValue("--ink").trim() || "#111827";

  const redraw = useCallback(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    drawStrokes(ctx, current.current ? [...strokes.current, current.current] : strokes.current, ink());
  }, []);

  // Taille du canvas = taille affichée × densité d'écran
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const c = canvas.current;
    if (!c || !width) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = width * dpr;
    c.height = height * dpr;
    redraw();
  }, [width, height, redraw]);

  // Le thème change → l'encre change de couleur
  useEffect(() => {
    const mo = new MutationObserver(redraw);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, [redraw]);

  const update = (isEmpty: boolean) => {
    setEmpty(isEmpty);
    onChange?.(isEmpty);
  };

  const pos = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const widthFor = (x: number, y: number, pressure: number, pointerType: string) => {
    const now = performance.now();
    const l = last.current;
    let w = 2.6;
    if (l) {
      const v = Math.hypot(x - l.x, y - l.y) / Math.max(1, now - l.t); // px/ms
      w = Math.max(1.1, Math.min(3.2, 3.2 - v * 1.1));
    }
    if (pointerType === "pen" && pressure > 0) w = 0.8 + pressure * 3;
    last.current = { x, y, t: now };
    return w;
  };

  const exportCanvas = (type: "image/png" | "image/jpeg") => {
    const dpr = 2;
    const c = document.createElement("canvas");
    c.width = Math.max(1, width) * dpr;
    c.height = height * dpr;
    const ctx = c.getContext("2d")!;
    if (type === "image/jpeg") {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, c.width, c.height);
    }
    ctx.scale(dpr, dpr);
    drawStrokes(ctx, strokes.current, "#111827");
    return c;
  };

  useImperativeHandle(ref, () => ({
    clear: () => {
      strokes.current = [];
      redraw();
      update(true);
    },
    undo: () => {
      strokes.current = strokes.current.slice(0, -1);
      redraw();
      update(strokes.current.length === 0);
    },
    isEmpty: () => strokes.current.length === 0,
    toDataURL: (type = "image/png") => exportCanvas(type).toDataURL(type, 0.92),
    toBlob: (type = "image/png") => new Promise((res) => exportCanvas(type).toBlob(res, type, 0.92)),
  }));

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div
        ref={box}
        className={cn(
          "relative overflow-hidden rounded-lg border border-dashed border-line-strong bg-card",
          disabled && "pointer-events-none opacity-60",
        )}
        style={{ height }}
      >
        <canvas
          ref={canvas}
          role="img"
          aria-label={empty ? `${label}, vide` : `${label}, signée`}
          className="absolute inset-0 size-full cursor-crosshair touch-none"
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            last.current = null;
            const p = pos(e);
            current.current = [{ ...p, w: widthFor(p.x, p.y, e.pressure, e.pointerType) }];
            redraw();
          }}
          onPointerMove={(e) => {
            if (!current.current) return;
            const events = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
            const r = canvas.current!.getBoundingClientRect();
            for (const ev of events) {
              const x = ev.clientX - r.left;
              const y = ev.clientY - r.top;
              const prev = current.current[current.current.length - 1];
              if (Math.hypot(x - prev.x, y - prev.y) < 1.5) continue;
              const w = widthFor(x, y, ev.pressure, ev.pointerType);
              current.current.push({ x, y, w: prev.w * 0.6 + w * 0.4 });
            }
            redraw();
          }}
          onPointerUp={() => {
            if (!current.current) return;
            strokes.current = [...strokes.current, current.current];
            current.current = null;
            redraw();
            update(false);
          }}
          onPointerCancel={() => {
            current.current = null;
            redraw();
          }}
        />
        {/* ligne de signature */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-6 bottom-9 border-t border-line-strong" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-6 text-xs text-muted">
          {hint}
        </span>
        <span aria-hidden="true" className="pointer-events-none absolute bottom-[42px] left-6 text-lg leading-none text-faint">
          ×
        </span>
      </div>
      {showControls && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted" aria-live="polite">
            {empty ? "Aucune signature" : "Signature prête"}
          </span>
          <div className="flex gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              disabled={empty}
              onClick={() => {
                strokes.current = strokes.current.slice(0, -1);
                redraw();
                update(strokes.current.length === 0);
              }}
            >
              Annuler le dernier trait
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={empty}
              onClick={() => {
                strokes.current = [];
                redraw();
                update(true);
              }}
            >
              Effacer
            </Button>
          </div>
        </div>
      )}
    </div>
  );
});
