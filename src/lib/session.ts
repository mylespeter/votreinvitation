// Session maison : cookie signé (HMAC-SHA256, Web Crypto → fonctionne aussi dans le middleware).
// Aucune dépendance à l'authentification Supabase.

export const COOKIE = "inv_session";
export const MAX_AGE = 60 * 60 * 24 * 30; // 30 jours (glissants : renouvelés à chaque ouverture de l'app)

export type SessionPayload = { uid: string; exp: number; v: number };

const enc = new TextEncoder();

function secret() {
  // AUTH_SECRET si défini, sinon dérivé de la clé service (déjà secrète, jamais exposée)
  return process.env.AUTH_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
}

function b64url(bytes: Uint8Array) {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64url(str: string) {
  const s = atob(str.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

async function sign(data: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data))));
}

export async function signSession(uid: string, v: number): Promise<string> {
  if (!secret()) throw new Error("AUTH_SECRET ou SUPABASE_SERVICE_ROLE_KEY manquant");
  const body = b64url(enc.encode(JSON.stringify({ uid, v, exp: Math.floor(Date.now() / 1000) + MAX_AGE } satisfies SessionPayload)));
  return `${body}.${await sign(body)}`;
}

export async function readSession(token?: string | null): Promise<SessionPayload | null> {
  if (!token || !secret()) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = await sign(body);
  if (expected.length !== sig.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  if (diff !== 0) return null;
  try {
    const p = JSON.parse(new TextDecoder().decode(fromB64url(body))) as SessionPayload;
    if (!p.uid || typeof p.exp !== "number" || p.exp < Date.now() / 1000) return null;
    return p;
  } catch {
    return null;
  }
}

export function cookieOptions() {
  return { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE };
}
