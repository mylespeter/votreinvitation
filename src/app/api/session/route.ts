import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCaller } from "@/lib/auth-server";
import { COOKIE, cookieOptions, readSession, signSession } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Session courante. Renouvelle le cookie (session glissante de 30 jours). */
export async function GET() {
  const me = await getCaller();
  if (!me) return NextResponse.json({ me: null }, { status: 401 });
  const s = await readSession((await cookies()).get(COOKIE)?.value);
  const res = NextResponse.json({ me });
  if (s) res.cookies.set(COOKIE, await signSession(s.uid, s.v), cookieOptions());
  return res;
}
