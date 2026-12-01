"use client";

/** fetch vers l'API de l'application. Session expirée (401) → retour à la page de connexion. */
export async function authFetch(input: string, init?: RequestInit) {
  const res = await fetch(input, { credentials: "same-origin", ...init });
  if (res.status === 401 && typeof window !== "undefined" && !input.startsWith("/api/auth/")) {
    window.location.replace(`/login?next=${encodeURIComponent(window.location.pathname)}`);
  }
  return res;
}

/** Écritures de données (admin / client) */
export async function dbOp<T = unknown>(body: Record<string, unknown>): Promise<T> {
  const res = await authFetch("/api/db", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = (await res.json().catch(() => ({}))) as { data?: T; error?: string };
  if (!res.ok) throw new Error(json.error || "Erreur serveur");
  return json.data as T;
}
