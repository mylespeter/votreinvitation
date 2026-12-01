import { qrMatrix } from "@/lib/qr";

export function QrSvg({
  value,
  className,
  color = "#140905",
  quiet = 0,
}: {
  value: string;
  className?: string;
  color?: string;
  quiet?: number;
}) {
  const { n, d } = qrMatrix(value);
  return (
    <svg
      viewBox={`${-quiet} ${-quiet} ${n + quiet * 2} ${n + quiet * 2}`}
      shapeRendering="crispEdges"
      className={className}
      role="img"
      aria-label={`QR ${value}`}
    >
      <path d={d} fill={color} />
    </svg>
  );
}
