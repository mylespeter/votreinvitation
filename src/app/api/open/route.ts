import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

// Robots d'aperçu de liens (WhatsApp, Facebook, Telegram…) : on ne compte pas leurs visites
const BOTS = /bot|crawler|spider|facebookexternalhit|whatsapp|telegram|slack|discord|preview|embedly|skype|linkedin|twitter|google|bing|curl|wget|python|headless/i;

export async function POST(req: Request) {
  const ua = req.headers.get("user-agent") || "";
  if (BOTS.test(ua)) return NextResponse.json({ ok: true, skipped: true });
  const { code } = (await req.json().catch(() => ({}))) as { code?: string };
  if (!code || !/^\d{6}$/.test(code)) return NextResponse.json({ error: "Code invalide" }, { status: 400 });
  const { error } = await supabaseAdmin().rpc("track_open", { p_code: code });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
