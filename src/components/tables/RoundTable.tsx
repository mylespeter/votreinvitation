// src/components/tables/RoundTable.tsx
"use client";

import type { Invitation, ReceptionTable } from "@/lib/types";
import { displayName } from "@/lib/utils";

/** Une chaise = une place. Les invités occupent les chaises dans l'ordre alphabétique. */
export function RoundTable({ table, guests, size = 200 }: { table: ReceptionTable; guests: Invitation[]; size?: number }) {
  const sorted = [...guests].sort((a, b) => displayName(a).localeCompare(displayName(b), "fr"));
  const seats: Array<{ label: string; name: string } | null> = [];
  sorted.forEach((g) => {
    const n = displayName(g);
    for (let k = 0; k < g.places; k++) seats.push({ label: (n.trim()[0] ?? "?").toUpperCase(), name: g.places > 1 ? `${n} (${k + 1}/${g.places})` : n });
  });
  const total = Math.max(table.capacity, seats.length, 1);
  const R = 74; // distance du centre aux chaises
  const chair = Math.max(6, Math.min(13, ((2 * Math.PI * R) / total) * 0.4));
  const over = seats.length > table.capacity;
  const full = seats.length === table.capacity && table.capacity > 0;

  return (
    <svg viewBox="0 0 200 200" width={size} height={size} role="img" aria-label={`${table.name} : ${seats.length} places occupées sur ${table.capacity}`} className="block max-w-full">
      {Array.from({ length: total }).map((_, i) => {
        const a = (-90 + (i * 360) / total) * (Math.PI / 180);
        const cx = 100 + R * Math.cos(a);
        const cy = 100 + R * Math.sin(a);
        const seat = seats[i];
        const extra = i >= table.capacity;
        return (
          <g key={i}>
            <title>{seat ? seat.name : "Place libre"}</title>
            <circle
              cx={cx}
              cy={cy}
              r={chair}
              style={{
                fill: extra ? "var(--bad)" : seat ? "var(--accent)" : "var(--card)",
                stroke: extra ? "var(--bad)" : seat ? "var(--accent)" : "var(--line-strong)",
              }}
              strokeWidth={1.5}
            />
            {seat && chair >= 8 && (
              <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central" fontSize={chair * 1.05} fontWeight={600} fill="white">
                {seat.label}
              </text>
            )}
          </g>
        );
      })}
      <circle cx={100} cy={100} r={50} style={{ fill: "var(--head)", stroke: over ? "var(--bad)" : full ? "var(--warn)" : "var(--line-strong)" }} strokeWidth={2} />
      <text x={100} y={94} textAnchor="middle" fontSize={15} fontWeight={600} style={{ fill: "var(--ink)" }}>
        {table.name.length > 11 ? table.name.slice(0, 10) + "…" : table.name}
      </text>
      <text x={100} y={114} textAnchor="middle" fontSize={13} style={{ fill: over ? "var(--bad-ink)" : "var(--muted)" }}>
        {seats.length} / {table.capacity}
      </text>
    </svg>
  );
}
