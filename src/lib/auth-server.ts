import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { supabaseAdmin } from "./supabase/admin";
import { COOKIE, readSession } from "./session";
import type { Profile, Role } from "./types";

/** Colonnes publiques d'un profil (jamais le hash du mot de passe). */
export const PROFILE_COLS = "id,email,full_name,phone,role,active,created_at,updated_at";

type Row = Profile & { token_version: number };
// Cache de 30 s : évite une requête base à chaque appel (et rend l'app tolérante aux ralentissements)
const cache = new Map<string, { at: number; row: Row }>();
const TTL = 30_000;

/** À appeler après avoir modifié un compte (rôle, activation, mot de passe) pour effet immédiat. */
export function invalidateCaller(id?: string) {
  if (id) cache.delete(id);
  else cache.clear();
}

/**
 * Profil de l'utilisateur connecté.
 * null = pas de session valide (cookie absent/invalide/expiré, session révoquée, compte inactif ou supprimé).
 * Une erreur de base de données LÈVE une exception (réponse 5xx) : elle ne doit jamais déconnecter l'utilisateur.
 */
export async function getCaller(): Promise<Profile | null> {
  const store = await cookies();
  const session = await readSession(store.get(COOKIE)?.value);
  if (!session) return null;

  let row = cache.get(session.uid);
  if (!row || Date.now() - row.at > TTL) {
    const { data, error } = await supabaseAdmin()
      .from("profiles")
      .select(`${PROFILE_COLS},token_version`)
      .eq("id", session.uid)
      .maybeSingle<Row>();
    if (error) throw new Error(`Base de données : ${error.message}`);
    if (!data) {
      cache.delete(session.uid);
      return null;
    }
    row = { at: Date.now(), row: data } as unknown as { at: number; row: Row };
    cache.set(session.uid, row);
  }
  const data = (row as unknown as { row: Row }).row;
  if (!data.active || data.token_version !== session.v) return null;
  const { token_version: _v, ...profile } = data;
  void _v;
  return profile;
}

/** Vérifie le rôle. Usage : const { profile, error } = await requireRole(["admin"]); if (!profile) return error; */
export async function requireRole(roles: Role[]): Promise<{ profile: Profile; error: null } | { profile: null; error: NextResponse }> {
  const profile = await getCaller();
  if (!profile) return { profile: null, error: NextResponse.json({ error: "Non connecté ou compte inactif" }, { status: 401 }) };
  if (!roles.includes(profile.role)) return { profile: null, error: NextResponse.json({ error: "Accès refusé" }, { status: 403 }) };
  return { profile, error: null };
}
