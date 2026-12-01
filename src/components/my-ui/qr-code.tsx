"use client";

import { useMemo } from "react";
import { cn } from "./lib/utils";

/*
  Code QR sans bibliothèque externe (norme ISO 18004, mode octets, correction M ≈ 15 %).
  Jusqu'à ~210 caractères (version 10) : largement assez pour une URL de carte d'élève
  ou de paiement. Toujours noir sur blanc, même en mode sombre, pour que les
  téléphones le lisent bien.

  <QRCode value="https://lesetoiles.example.com/e/MAT-2026-0147" size={160} />
  downloadQRCode(value, "carte-amani.png")
*/

/* --------------------------- Corps de Galois GF(256) --------------------------- */
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
}
const mul = (a: number, b: number) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

function rsGenerator(degree: number): number[] {
  let g = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(g.length + 1).fill(0);
    for (let j = 0; j < g.length; j++) {
      next[j] ^= g[j];
      next[j + 1] ^= mul(g[j], EXP[i]);
    }
    g = next;
  }
  return g;
}
function rsRemainder(data: number[], degree: number): number[] {
  const gen = rsGenerator(degree);
  const msg = [...data, ...new Array(degree).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const c = msg[i];
    if (c) for (let j = 0; j < gen.length; j++) msg[i + j] ^= mul(gen[j], c);
  }
  return msg.slice(data.length);
}

/* ------------------- Tables, niveau de correction M, versions 1 à 10 ------------------- */
// [codes de correction par bloc, [[nombre de blocs, octets de données par bloc], …]]
const BLOCKS: Array<[number, Array<[number, number]>]> = [
  [10, [[1, 16]]],
  [16, [[1, 28]]],
  [26, [[1, 44]]],
  [18, [[2, 32]]],
  [24, [[2, 43]]],
  [16, [[4, 27]]],
  [18, [[4, 31]]],
  [22, [[2, 38], [2, 39]]],
  [22, [[3, 36], [2, 37]]],
  [26, [[4, 43], [1, 44]]],
];
const ALIGN: number[][] = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

const dataCapacity = (v: number) => BLOCKS[v - 1][1].reduce((s, [n, k]) => s + n * k, 0);

/** Matrice du code QR : true = module noir. */
export function encodeQR(text: string): boolean[][] {
  const bytes = Array.from(new TextEncoder().encode(text));

  // 1. Version la plus petite qui contient le texte
  let version = 0;
  for (let v = 1; v <= 10; v++) {
    const ccBits = v <= 9 ? 8 : 16;
    if (4 + ccBits + bytes.length * 8 <= dataCapacity(v) * 8) {
      version = v;
      break;
    }
  }
  if (!version) throw new Error("Texte trop long pour le code QR (210 caractères environ au maximum).");

  // 2. Flux de bits : mode octets, longueur, données, fin, remplissage
  const bits: number[] = [];
  const push = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  push(0b0100, 4);
  push(bytes.length, version <= 9 ? 8 : 16);
  bytes.forEach((b) => push(b, 8));
  const capBits = dataCapacity(version) * 8;
  push(0, Math.min(4, capBits - bits.length));
  while (bits.length % 8) bits.push(0);
  for (let pad = 0xec; bits.length < capBits; pad ^= 0xec ^ 0x11) push(pad, 8);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));

  // 3. Blocs, correction d'erreurs, entrelacement
  const [ecLen, groups] = BLOCKS[version - 1];
  const blocks: number[][] = [];
  let k = 0;
  for (const [n, len] of groups)
    for (let i = 0; i < n; i++) {
      blocks.push(data.slice(k, k + len));
      k += len;
    }
  const ecBlocks = blocks.map((b) => rsRemainder(b, ecLen));
  const final: number[] = [];
  const maxLen = Math.max(...blocks.map((b) => b.length));
  for (let i = 0; i < maxLen; i++) blocks.forEach((b) => i < b.length && final.push(b[i]));
  for (let i = 0; i < ecLen; i++) ecBlocks.forEach((b) => final.push(b[i]));

  // 4. Matrice et motifs fixes
  const size = version * 4 + 17;
  const m: boolean[][] = Array.from({ length: size }, () => new Array(size).fill(false));
  const fn: boolean[][] = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (x: number, y: number, dark: boolean) => {
    m[y][x] = dark;
    fn[y][x] = true;
  };
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  const finder = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || y < 0 || x >= size || y >= size) continue;
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        set(x, y, d !== 2 && d !== 4);
      }
  };
  finder(3, 3);
  finder(size - 4, 3);
  finder(3, size - 4);
  const al = ALIGN[version - 1];
  for (let i = 0; i < al.length; i++)
    for (let j = 0; j < al.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(al[i] + dx, al[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }

  const drawFormat = (mask: number) => {
    const d = (0 << 3) | mask; // niveau M = 00
    let rem = d;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const f = ((d << 10) | rem) ^ 0x5412;
    const bit = (i: number) => ((f >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  drawFormat(0);
  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const v = (version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const b = ((v >>> i) & 1) === 1;
      const a = size - 11 + (i % 3);
      const c = Math.floor(i / 3);
      set(a, c, b);
      set(c, a, b);
    }
  }

  // 5. Placement des données en zigzag
  let bi = 0;
  const total = final.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++)
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (fn[y][x]) continue;
        if (bi < total) m[y][x] = ((final[bi >>> 3] >>> (7 - (bi & 7))) & 1) === 1;
        bi++;
      }
  }

  // 6. Masque : on essaie les 8, on garde le plus lisible
  const maskFn = (k: number, x: number, y: number) =>
    [
      (x + y) % 2 === 0,
      y % 2 === 0,
      x % 3 === 0,
      (x + y) % 3 === 0,
      (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
      ((x * y) % 2) + ((x * y) % 3) === 0,
      (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
      (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
    ][k];
  const applyMask = (k: number) => {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && maskFn(k, x, y)) m[y][x] = !m[y][x];
  };
  const penalty = () => {
    let p = 0;
    for (let y = 0; y < size; y++)
      for (const horiz of [true, false]) {
        let run = 1;
        for (let i = 1; i < size; i++) {
          const a = horiz ? m[y][i] : m[i][y];
          const b = horiz ? m[y][i - 1] : m[i - 1][y];
          if (a === b) run++;
          else {
            if (run >= 5) p += run - 2;
            run = 1;
          }
        }
        if (run >= 5) p += run - 2;
      }
    for (let y = 0; y < size - 1; y++)
      for (let x = 0; x < size - 1; x++) {
        const c = m[y][x];
        if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) p += 3;
      }
    const pat = [true, false, true, true, true, false, true];
    for (let y = 0; y < size; y++)
      for (let x = 0; x + 7 <= size; x++) {
        let h = true;
        let v = true;
        for (let i = 0; i < 7; i++) {
          if (m[y][x + i] !== pat[i]) h = false;
          if (m[x + i][y] !== pat[i]) v = false;
        }
        if (h) p += 40;
        if (v) p += 40;
      }
    let dark = 0;
    m.forEach((r) => r.forEach((c) => c && dark++));
    p += Math.floor(Math.abs((dark * 20) / (size * size) - 10)) * 10;
    return p;
  };
  let best = 0;
  let bestP = Infinity;
  for (let k = 0; k < 8; k++) {
    applyMask(k);
    drawFormat(k);
    const p = penalty();
    if (p < bestP) {
      bestP = p;
      best = k;
    }
    applyMask(k); // annule (le XOR est réversible)
  }
  applyMask(best);
  drawFormat(best);
  return m;
}

function toPath(m: boolean[][], margin: number) {
  let d = "";
  m.forEach((row, y) =>
    row.forEach((on, x) => {
      if (on) d += `M${x + margin} ${y + margin}h1v1h-1z`;
    }),
  );
  return d;
}

export function QRCode({
  value,
  size = 160,
  margin = 4,
  label,
  className,
}: {
  value: string;
  /** Taille en px */
  size?: number;
  /** Marge blanche en modules (4 = norme) */
  margin?: number;
  /** Texte lu par les lecteurs d'écran */
  label?: string;
  className?: string;
}) {
  const { path, n, error } = useMemo(() => {
    try {
      const m = encodeQR(value);
      return { path: toPath(m, margin), n: m.length + margin * 2, error: "" };
    } catch (e) {
      return { path: "", n: 21, error: (e as Error).message };
    }
  }, [value, margin]);
  if (error)
    return (
      <span role="alert" className="text-[13px] text-bad-ink">
        {error}
      </span>
    );
  return (
    <svg
      viewBox={`0 0 ${n} ${n}`}
      width={size}
      height={size}
      role="img"
      aria-label={label ?? `Code QR : ${value}`}
      shapeRendering="crispEdges"
      className={cn("flex-none rounded-md", className)}
    >
      <rect width={n} height={n} fill="#ffffff" />
      <path d={path} fill="#111827" />
    </svg>
  );
}

/** Télécharge le code QR en PNG (pour l'imprimer ou l'envoyer). */
export function downloadQRCode(value: string, filename = "code-qr.png", px = 600) {
  const m = encodeQR(value);
  const margin = 4;
  const n = m.length + margin * 2;
  const c = document.createElement("canvas");
  c.width = c.height = px;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, px, px);
  ctx.fillStyle = "#111827";
  const s = px / n;
  m.forEach((row, y) => row.forEach((on, x) => on && ctx.fillRect(Math.floor((x + margin) * s), Math.floor((y + margin) * s), Math.ceil(s), Math.ceil(s))));
  const a = document.createElement("a");
  a.href = c.toDataURL("image/png");
  a.download = filename;
  a.click();
}
