import type { Invitation, ReceptionTable, Settings } from "./types";

export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
export const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
export const pad = (n: number) => String(n).padStart(2, "0");

export function slugify(s: string) {
  return (
    s
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/&/g, " et ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "invite"
  );
}

/** Nom affiché : "Jean & Marie" pour un couple avec conjoint(e) renseigné(e). */
export function displayName(inv: Pick<Invitation, "name" | "partner_name">) {
  return inv.partner_name?.trim() ? `${inv.name.trim()} & ${inv.partner_name.trim()}` : inv.name.trim();
}

export function invitePath(inv: Pick<Invitation, "name" | "partner_name" | "code">) {
  return `/${slugify(displayName(inv))}-${inv.code}`;
}

export function siteUrl() {
  if (typeof window !== "undefined") return window.location.origin;
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function inviteUrl(inv: Pick<Invitation, "name" | "partner_name" | "code">) {
  return siteUrl() + invitePath(inv);
}

/** Extrait le code à 6 chiffres d'une URL "/nom-invite-123456". */
export function codeFromSlug(slug: string) {
  const m = decodeURIComponent(slug).match(/(?:^|-)(\d{6})$/);
  return m ? m[1] : null;
}

export function coupleName(s: Settings) {
  return `${s.mariee} & ${s.marie}`;
}

/** « Mercredi 23 décembre » à partir de AAAA-MM-JJ */
export function formatDay(iso: string) {
  const [Y, M, D] = iso.split("-").map(Number);
  if (!Y || !M || !D) return "";
  const d = new Date(Y, M - 1, D);
  const t = `${JOURS[d.getDay()]} ${D} ${MOIS[M - 1]}`;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function formatWeddingDate(s: Settings) {
  const [Y, M, D] = s.date.split("-").map(Number);
  if (!Y || !M || !D) return s.date;
  const dt = new Date(Y, M - 1, D);
  return `${JOURS[dt.getDay()]} ${D} ${MOIS[M - 1]} ${Y}`;
}

/** Remplace {nom}, {couple}, {date}, {heure}, {lien}, {code}, {table}, {places}, {lieu}. */
export function fillTemplate(
  tpl: string,
  s: Settings,
  inv?: Pick<Invitation, "name" | "partner_name" | "code" | "places"> | null,
  table?: Pick<ReceptionTable, "name"> | null
) {
  const vars: Record<string, string> = {
    couple: coupleName(s),
    date: formatWeddingDate(s),
    heure: s.heure.replace(":", "h"),
    lieu: s.salle.nom,
    nom: inv ? displayName(inv) : "Cher invité",
    code: inv?.code ?? "",
    places: inv ? String(inv.places) : "1",
    lien: inv ? inviteUrl(inv) : siteUrl(),
    table: table?.name ?? "—",
  };
  return tpl.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
}

export function normalizePhone(phone: string | null | undefined, cc: string) {
  if (!phone) return "";
  let p = phone.replace(/[^\d+]/g, "");
  if (p.startsWith("+")) return p.slice(1);
  if (p.startsWith("00")) return p.slice(2);
  if (p.startsWith("0")) return (cc || "") + p.slice(1);
  if (cc && p.length <= 9) return cc + p;
  return p;
}

export function whatsappUrl(
  inv: Invitation,
  s: Settings,
  table?: Pick<ReceptionTable, "name"> | null
) {
  const text = fillTemplate(s.whatsapp.message, s, inv, table);
  const phone = normalizePhone(inv.phone, s.whatsapp.indicatifPays);
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function fmtDateTime(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function timeAgo(iso: string | null | undefined) {
  if (!iso) return "";
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "à l'instant";
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  if (s < 86400 * 30) return `il y a ${Math.floor(s / 86400)} j`;
  return fmtDateTime(iso).slice(0, 10);
}

export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows
    .map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(";"))
    .join("\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}
