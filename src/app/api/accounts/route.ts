import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { PROFILE_COLS, requireRole } from "@/lib/auth-server";
import { hashPassword } from "@/lib/password";
import type { Account, Profile, Role } from "@/lib/types";

export const runtime = "nodejs";

const ROLES: Role[] = ["admin", "client", "service"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Liste des comptes (admin) */
export async function GET() {
  const { profile: caller, error: denied } = await requireRole(["admin"]);
  if (!caller) return denied as NextResponse;
  const admin = supabaseAdmin();

  const [{ data: profiles, error }, { data: inv }] = await Promise.all([
    admin.from("profiles").select(`${PROFILE_COLS},last_login_at`).order("created_at", { ascending: true }),
    admin.from("invitations").select("created_by"),
  ]);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const counts = new Map<string, number>();
  (inv ?? []).forEach((r: { created_by: string | null }) => {
    if (r.created_by) counts.set(r.created_by, (counts.get(r.created_by) ?? 0) + 1);
  });

  const accounts: Account[] = ((profiles ?? []) as Array<Profile & { last_login_at: string | null }>).map(({ last_login_at, ...p }) => ({
    ...p,
    last_sign_in_at: last_login_at,
    invitations_count: counts.get(p.id) ?? 0,
  }));
  return NextResponse.json({ accounts });
}

/** Création d'un compte (admin) */
export async function POST(req: Request) {
  const { profile: caller, error: denied } = await requireRole(["admin"]);
  if (!caller) return denied as NextResponse;
  const body = (await req.json().catch(() => ({}))) as {
    email?: string;
    password?: string;
    full_name?: string;
    phone?: string;
    role?: Role;
  };
  const email = (body.email ?? "").trim().toLowerCase();
  const full_name = (body.full_name ?? "").trim();
  const role: Role = ROLES.includes(body.role as Role) ? (body.role as Role) : "client";
  if (!EMAIL.test(email)) return NextResponse.json({ error: "Adresse e-mail invalide." }, { status: 400 });
  if (!body.password || body.password.length < 8)
    return NextResponse.json({ error: "Le mot de passe doit faire au moins 8 caractères." }, { status: 400 });
  if (!full_name) return NextResponse.json({ error: "Le nom est obligatoire." }, { status: 400 });

  const admin = supabaseAdmin();
  const { data: exists } = await admin.from("profiles").select("id").eq("email", email).maybeSingle();
  if (exists) return NextResponse.json({ error: "Un compte existe déjà avec cet e-mail." }, { status: 400 });
  const { data: profile, error: e2 } = await admin
    .from("profiles")
    .insert({ email, full_name, phone: body.phone?.trim() || null, role, active: true, password_hash: await hashPassword(body.password) })
    .select(PROFILE_COLS)
    .single();
  if (e2) return NextResponse.json({ error: e2.message }, { status: 500 });
  return NextResponse.json({ account: { ...profile, last_sign_in_at: null, invitations_count: 0 } });
}
