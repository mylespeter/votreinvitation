import { twMerge } from "tailwind-merge";

/**
 * Assemble des classes en ignorant les valeurs vides. En cas de conflit
 * (ex. "h-10" puis "h-8"), la dernière gagne : on peut donc surcharger
 * n'importe quel composant avec className.
 */
export function cn(...parts: Array<string | number | bigint | boolean | null | undefined>): string {
  return twMerge(parts.filter(Boolean).join(" "));
}

/** Minuscules sans accents, pour chercher « eleve » dans « Élève ». */
export function norm(s: unknown): string {
  return String(s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

/** 1234.5 → « 1 234,50 » */
export function money(v: number, digits = 2): string {
  return v.toLocaleString("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

/** « Amani Kabongo » → « AK » */
export function initials(name: string): string {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p[1]?.[0] ?? "")).toUpperCase();
}

/** plural(3, "élève") → « 3 élèves » */
export function plural(n: number, word: string, pluralWord?: string): string {
  return `${n} ${n > 1 ? pluralWord ?? word + "s" : word}`;
}

/** Identifiant utilisable dans url(#…) et les attributs id. */
export function safeId(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, "");
}

/** Copie dans le presse-papiers, avec repli pour les contextes non sécurisés. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* repli plus bas */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}
