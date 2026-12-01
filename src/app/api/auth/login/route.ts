import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { verifyPassword } from "@/lib/password";
import { COOKIE, cookieOptions, signSession } from "@/lib/session";
import { fail, reset, tooMany } from "@/lib/ratelimit";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { email?: string; password?: string };
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = `${ip}|${email}`;
  if (tooMany(key)) return NextResponse.json({ error: "Trop d'essais. Réessayez dans quelques minutes." }, { status: 429 });
  if (!email || !password) return NextResponse.json({ error: "E-mail et mot de passe requis." }, { status: 400 });

  const admin = supabaseAdmin();
  const { data: user, error: dbErr } = await admin
    .from("profiles")
    .select("id,active,password_hash,token_version")
    .eq("email", email)
    .maybeSingle<{ id: string; active: boolean; password_hash: string | null; token_version: number }>();

  if (dbErr) {
    console.error("✗ [login] Erreur base de données :", dbErr.message);
    return NextResponse.json({ error: `Erreur serveur : ${dbErr.message}` }, { status: 500 });
  }
  const ok = await verifyPassword(password, user?.password_hash);
  if (!user || !ok) {
    const why = !user ? "aucun compte avec cet e-mail" : !user.password_hash ? "ce compte n'a pas encore de mot de passe" : "mot de passe incorrect";
    console.warn(`⚠ [login] refusé pour ${email} : ${why}`);
    fail(key);
    return NextResponse.json({ error: "E-mail ou mot de passe incorrect." }, { status: 401 });
  }
  if (!user.active) return NextResponse.json({ error: "Ce compte est désactivé. Contactez l'administrateur." }, { status: 403 });

  reset(key);
  await admin.from("profiles").update({ last_login_at: new Date().toISOString() }).eq("id", user.id);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, await signSession(user.id, user.token_version), cookieOptions());
  return res;
}
