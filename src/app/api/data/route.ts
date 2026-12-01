import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { PROFILE_COLS, getCaller } from "@/lib/auth-server";
import { canManage } from "@/lib/roles";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Toutes les données de l'application pour l'utilisateur connecté. */
export async function GET() {
  const me = await getCaller();
  if (!me) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  if (!canManage(me.role)) return NextResponse.json({ me, invitations: [], tables: [], settings: null, profiles: [] });

  const db = supabaseAdmin();
  // Tables : l'admin voit tout ; les autres voient les tables partagées + les leurs
  let tq = db.from("reception_tables").select("*").order("position").order("created_at");
  if (me.role !== "admin") tq = tq.or(`owner_id.is.null,owner_id.eq.${me.id}`);
  const [i, t, s, p] = await Promise.all([
    db.from("invitations").select("*").order("created_at", { ascending: false }),
    tq,
    db.from("settings").select("data").eq("id", 1).maybeSingle(),
    db.from("profiles").select(PROFILE_COLS).order("full_name"),
  ]);
  const err = i.error || t.error || s.error || p.error;
  if (err) return NextResponse.json({ error: err.message }, { status: 500 });
  return NextResponse.json({ me, invitations: i.data, tables: t.data, settings: s.data?.data ?? null, profiles: p.data });
}
