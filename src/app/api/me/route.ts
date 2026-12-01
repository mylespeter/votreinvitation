import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { PROFILE_COLS, getCaller, invalidateCaller } from "@/lib/auth-server";
import { hashPassword, verifyPassword } from "@/lib/password";
import { COOKIE, cookieOptions, signSession } from "@/lib/session";

export const runtime = "nodejs";

/** L'utilisateur modifie son propre nom, téléphone et mot de passe (pas son rôle). */
export async function PATCH(req: Request) {
  const me = await getCaller();
  if (!me) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { full_name?: string; phone?: string; password?: string; current_password?: string };
  const full_name = (body.full_name ?? me.full_name).trim();
  if (!full_name) return NextResponse.json({ error: "Le nom est obligatoire." }, { status: 400 });

  const db = supabaseAdmin();
  const patch: Record<string, unknown> = { full_name, phone: body.phone?.trim() || null, updated_at: new Date().toISOString() };
  let newVersion: number | null = null;
  if (body.password) {
    if (body.password.length < 8) return NextResponse.json({ error: "Le mot de passe doit faire au moins 8 caractères." }, { status: 400 });
    const { data: row } = await db.from("profiles").select("password_hash,token_version").eq("id", me.id).single<{ password_hash: string | null; token_version: number }>();
    if (!(await verifyPassword(body.current_password ?? "", row?.password_hash)))
      return NextResponse.json({ error: "Mot de passe actuel incorrect." }, { status: 400 });
    patch.password_hash = await hashPassword(body.password);
    newVersion = (row?.token_version ?? 0) + 1;
    patch.token_version = newVersion;
  }
  const { data, error } = await db.from("profiles").update(patch).eq("id", me.id).select(PROFILE_COLS).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  invalidateCaller(me.id);
  const res = NextResponse.json({ profile: data });
  // Changement de mot de passe : les autres appareils sont déconnectés, celui-ci reste connecté
  if (newVersion !== null) res.cookies.set(COOKIE, await signSession(me.id, newVersion), cookieOptions());
  return res;
}
