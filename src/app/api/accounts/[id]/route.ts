import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { PROFILE_COLS, invalidateCaller, requireRole } from "@/lib/auth-server";
import { hashPassword } from "@/lib/password";
import type { Profile, Role } from "@/lib/types";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };
const ROLES: Role[] = ["admin", "client", "service"];

/** Nombre d'admins actifs, en excluant éventuellement un compte */
async function activeAdmins(excludeId?: string) {
  let q = supabaseAdmin().from("profiles").select("id", { count: "exact", head: true }).eq("role", "admin").eq("active", true);
  if (excludeId) q = q.neq("id", excludeId);
  const { count } = await q;
  return count ?? 0;
}

/** Modifier un compte : nom, téléphone, rôle, actif, mot de passe */
export async function PATCH(req: Request, { params }: Ctx) {
  const { profile: caller, error: denied } = await requireRole(["admin"]);
  if (!caller) return denied as NextResponse;
  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as Partial<Pick<Profile, "full_name" | "phone" | "role" | "active">> & {
    password?: string;
  };
  const admin = supabaseAdmin();
  const { data: current } = await admin.from("profiles").select(PROFILE_COLS).eq("id", id).maybeSingle<Profile>();
  if (!current) return NextResponse.json({ error: "Compte introuvable." }, { status: 404 });

  const patch: Partial<Profile> & { password_hash?: string; token_version?: number } = { updated_at: new Date().toISOString() };
  if (typeof body.full_name === "string") {
    if (!body.full_name.trim()) return NextResponse.json({ error: "Le nom est obligatoire." }, { status: 400 });
    patch.full_name = body.full_name.trim();
  }
  if (body.phone !== undefined) patch.phone = body.phone?.trim() || null;
  if (body.role !== undefined) {
    if (!ROLES.includes(body.role)) return NextResponse.json({ error: "Rôle inconnu." }, { status: 400 });
    patch.role = body.role;
  }
  if (typeof body.active === "boolean") patch.active = body.active;

  // Ne jamais retirer le dernier administrateur actif
  const losesAdmin =
    current.role === "admin" && current.active && ((patch.role && patch.role !== "admin") || patch.active === false);
  if (losesAdmin && (await activeAdmins(id)) === 0)
    return NextResponse.json({ error: "Il doit rester au moins un administrateur actif." }, { status: 400 });

  // Nouveau mot de passe, désactivation ou changement de rôle : les sessions ouvertes sont révoquées
  const { data: tv } = await admin.from("profiles").select("token_version").eq("id", id).single<{ token_version: number }>();
  if (body.password) {
    if (body.password.length < 8) return NextResponse.json({ error: "Le mot de passe doit faire au moins 8 caractères." }, { status: 400 });
    patch.password_hash = await hashPassword(body.password);
    patch.token_version = (tv?.token_version ?? 0) + 1;
  } else if ((typeof body.active === "boolean" && body.active !== current.active) || (body.role && body.role !== current.role)) {
    patch.token_version = (tv?.token_version ?? 0) + 1;
  }

  const { data, error } = await admin.from("profiles").update(patch).eq("id", id).select(PROFILE_COLS).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  invalidateCaller(id);
  return NextResponse.json({ account: data });
}

/** Supprimer un compte (ses invitations restent, sans créateur) */
export async function DELETE(_req: Request, { params }: Ctx) {
  const { profile: caller, error: denied } = await requireRole(["admin"]);
  if (!caller) return denied as NextResponse;
  const { id } = await params;
  if (id === caller.id) return NextResponse.json({ error: "Vous ne pouvez pas supprimer votre propre compte." }, { status: 400 });
  const admin = supabaseAdmin();
  const { data: current } = await admin.from("profiles").select(PROFILE_COLS).eq("id", id).maybeSingle<Profile>();
  if (current?.role === "admin" && current.active && (await activeAdmins(id)) === 0)
    return NextResponse.json({ error: "Il doit rester au moins un administrateur actif." }, { status: 400 });
  const { error } = await admin.from("profiles").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  invalidateCaller(id);
  return NextResponse.json({ ok: true });
}
