// import { NextResponse } from "next/server";
// import { supabaseAdmin } from "@/lib/supabase/admin";
// import { requireRole } from "@/lib/auth-server";

// export const runtime = "nodejs";

// const pick = (o: Record<string, unknown> | undefined, keys: string[]) => {
//   const out: Record<string, unknown> = {};
//   for (const k of keys) if (o && k in o) out[k] = o[k];
//   return out;
// };
// // Colonnes modifiables (code, créateur, compteurs d'ouverture : jamais depuis le navigateur)
// const INV = ["kind", "category", "name", "partner_name", "places", "phone", "table_id", "notes", "sent_at", "delivered_at", "checked_in_at"];
// const TAB = ["name", "capacity", "position", "description", "owner_id"];

// type Body = {
//   op: string;
//   row?: Record<string, unknown>;
//   patch?: Record<string, unknown>;
//   ids?: string[];
//   id?: string;
//   data?: unknown;
// };

// /** Écritures de l'équipe (admin + client). Le rôle est vérifié ici, côté serveur. */
// export async function POST(req: Request) {
//   const { profile, error: denied } = await requireRole(["admin", "client"]);
//   if (!profile) return denied as NextResponse;
//   const b = (await req.json().catch(() => ({}))) as Body;
//   const db = supabaseAdmin();
//   const denyTable = () => NextResponse.json({ error: "Cette table est réservée à quelqu'un d'autre." }, { status: 403 });
//   /** Peut-on utiliser cette table ? (partagée, à soi, ou admin) */
//   const canUseTable = async (tableId: unknown) => {
//     if (!tableId || typeof tableId !== "string" || profile.role === "admin") return true;
//     const { data } = await db.from("reception_tables").select("owner_id").eq("id", tableId).maybeSingle<{ owner_id: string | null }>();
//     return !data || !data.owner_id || data.owner_id === profile.id;
//   };
//   const done = (r: { data: unknown; error: { message: string } | null }) =>
//     r.error ? NextResponse.json({ error: r.error.message }, { status: 400 }) : NextResponse.json({ data: r.data });

//   switch (b.op) {
//     case "invitation.create":
//       if (!(await canUseTable(b.row?.table_id))) return denyTable();
//       return done(await db.from("invitations").insert({ ...pick(b.row, INV), created_by: profile.id }).select("*").single());
//     case "invitation.update":
//       if (b.patch && "table_id" in b.patch && !(await canUseTable(b.patch.table_id))) return denyTable();
//       return done(await db.from("invitations").update(pick(b.patch, INV)).in("id", b.ids ?? []).select("*"));
//     case "invitation.delete":
//       return done(await db.from("invitations").delete().in("id", b.ids ?? []));
//     case "table.create":
//       return done(await db.from("reception_tables").insert(pick(b.row, TAB)).select("*").single());
//     case "table.update":
//       if (!(await canUseTable(b.id))) return denyTable();
//       return done(await db.from("reception_tables").update(pick(b.patch, TAB)).eq("id", b.id ?? "").select("*").single());
//     case "table.delete":
//       if (!(await canUseTable(b.id))) return denyTable();
//       return done(await db.from("reception_tables").delete().eq("id", b.id ?? ""));
//     case "settings.save":
//       return done(await db.from("settings").upsert({ id: 1, data: b.data, updated_at: new Date().toISOString() }));
//     default:
//       return NextResponse.json({ error: "Opération inconnue" }, { status: 400 });
//   }
// }
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/auth-server";

export const runtime = "nodejs";

const pick = (o: Record<string, unknown> | undefined, keys: string[]) => {
  const out: Record<string, unknown> = {};
  for (const k of keys) if (o && k in o) out[k] = o[k];
  return out;
};
// Colonnes modifiables (code, créateur, compteurs d'ouverture : jamais depuis le navigateur).
// - `partner_name` n'existe plus : un couple = une seule invitation, un seul nom.
// - `kind` n'est acceptée qu'à la création : impossible de passer de numérique à papier (ou l'inverse) ensuite.
const INV_CREATE = ["kind", "category", "name", "places", "phone", "table_id", "notes", "sent_at", "delivered_at", "checked_in_at"];
const INV_UPDATE = ["category", "name", "places", "phone", "table_id", "notes", "sent_at", "delivered_at", "checked_in_at"];
// Ce qu'un non-propriétaire a encore le droit de faire (pointage le jour J)
const INV_OTHERS = ["checked_in_at"];
const CATEGORIES = ["solo", "couple"]; // plus de type « famille »
const TAB = ["name", "capacity", "position", "description", "owner_id"];

type Body = {
  op: string;
  row?: Record<string, unknown>;
  patch?: Record<string, unknown>;
  ids?: string[];
  id?: string;
  data?: unknown;
};

/** Écritures de l'équipe (admin + client). Le rôle est vérifié ici, côté serveur. */
export async function POST(req: Request) {
  const { profile, error: denied } = await requireRole(["admin", "client"]);
  if (!profile) return denied as NextResponse;
  const b = (await req.json().catch(() => ({}))) as Body;
  const db = supabaseAdmin();
  const denyTable = () => NextResponse.json({ error: "Cette table est réservée à quelqu'un d'autre." }, { status: 403 });
  const denyInv = () => NextResponse.json({ error: "Vous ne pouvez pas modifier l'invitation de quelqu'un d'autre." }, { status: 403 });
  const badCat = () => NextResponse.json({ error: "Catégorie invalide (solo ou couple)." }, { status: 400 });
  /** Peut-on utiliser cette table ? (partagée, à soi, ou admin) */
  const canUseTable = async (tableId: unknown) => {
    if (!tableId || typeof tableId !== "string" || profile.role === "admin") return true;
    const { data } = await db.from("reception_tables").select("owner_id").eq("id", tableId).maybeSingle<{ owner_id: string | null }>();
    return !data || !data.owner_id || data.owner_id === profile.id;
  };
  /** Toutes ces invitations sont-elles à moi ? (l'admin peut tout gérer) */
  const ownsAll = async (ids: string[]) => {
    if (profile.role === "admin") return true;
    if (ids.length === 0) return false;
    const { data } = await db.from("invitations").select("id,created_by").in("id", ids);
    return !!data && data.length === ids.length && data.every((r) => r.created_by === profile.id);
  };
  const done = (r: { data: unknown; error: { message: string } | null }) =>
    r.error ? NextResponse.json({ error: r.error.message }, { status: 400 }) : NextResponse.json({ data: r.data });

  switch (b.op) {
    case "invitation.create": {
      if (b.row?.category !== undefined && !CATEGORIES.includes(String(b.row.category))) return badCat();
      if (!(await canUseTable(b.row?.table_id))) return denyTable();
      return done(await db.from("invitations").insert({ ...pick(b.row, INV_CREATE), created_by: profile.id }).select("*").single());
    }
    case "invitation.update": {
      const ids = b.ids ?? [];
      const patch = b.patch ?? {};
      if (patch.category !== undefined && !CATEGORIES.includes(String(patch.category))) return badCat();
      const mine = await ownsAll(ids);
      if (!mine) {
        // Pas le propriétaire : seul le pointage du jour J reste permis
        const keys = Object.keys(pick(patch, INV_UPDATE));
        if (keys.length === 0 || !keys.every((k) => INV_OTHERS.includes(k))) return denyInv();
      }
      if ("table_id" in patch && !(await canUseTable(patch.table_id))) return denyTable();
      return done(await db.from("invitations").update(pick(patch, INV_UPDATE)).in("id", ids).select("*"));
    }
    case "invitation.delete": {
      const ids = b.ids ?? [];
      if (!(await ownsAll(ids))) return denyInv();
      return done(await db.from("invitations").delete().in("id", ids));
    }
    case "table.create":
      return done(await db.from("reception_tables").insert(pick(b.row, TAB)).select("*").single());
    case "table.update":
      if (!(await canUseTable(b.id))) return denyTable();
      return done(await db.from("reception_tables").update(pick(b.patch, TAB)).eq("id", b.id ?? "").select("*").single());
    case "table.delete":
      if (!(await canUseTable(b.id))) return denyTable();
      return done(await db.from("reception_tables").delete().eq("id", b.id ?? ""));
    case "settings.save":
      return done(await db.from("settings").upsert({ id: 1, data: b.data, updated_at: new Date().toISOString() }));
    default:
      return NextResponse.json({ error: "Opération inconnue" }, { status: 400 });
  }
}