import { encodeQR } from "@/components/my-ui/qr-code";

/** Matrice QR d'un texte (ici : le code à 6 chiffres), via l'encodeur du kit my-ui. */
export function qrMatrix(text: string) {
  const m = encodeQR(text);
  const n = m.length;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c]) d += `M${c},${r}h1v1h-1z`;
  return { n, d, dark: (r: number, c: number) => m[r][c] };
}
