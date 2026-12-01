import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/auth-server";

export const runtime = "nodejs";

const ALLOWED = /^(image\/(jpeg|png|webp|gif|svg\+xml)|audio\/(mpeg|mp3|mp4|aac|ogg|wav|x-m4a))$/;

export async function POST(req: Request) {
  const { profile: caller, error: denied } = await requireRole(["admin", "client"]);
  if (!caller) return denied as NextResponse;

  const form = await req.formData();
  const file = form.get("file");
  const folder = String(form.get("folder") || "divers").replace(/[^a-z0-9-]/gi, "");
  if (!(file instanceof File)) return NextResponse.json({ error: "Fichier manquant" }, { status: 400 });
  if (!ALLOWED.test(file.type)) return NextResponse.json({ error: "Format non accepté" }, { status: 400 });
  if (file.size > 15 * 1024 * 1024) return NextResponse.json({ error: "Fichier trop lourd (15 Mo max)" }, { status: 400 });

  const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const admin = supabaseAdmin();
  const { error } = await admin.storage
    .from("media")
    .upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type, upsert: false, cacheControl: "31536000" });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data } = admin.storage.from("media").getPublicUrl(path);
  return NextResponse.json({ url: data.publicUrl });
}
