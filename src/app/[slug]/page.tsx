import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getSettingsServer } from "@/lib/settings";
import type { Invitation, ReceptionTable } from "@/lib/types";
import { codeFromSlug, coupleName, displayName, fillTemplate, invitePath, siteUrl } from "@/lib/utils";
import { InvitationView } from "@/components/invitation/InvitationView";
import "./invitation.css";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const DEMO: Invitation = {
  id: "demo",
  code: "000000",
  kind: "digital",
  category: "couple",
  name: "Couple Jean",
  partner_name: null,
  places: 2,
  phone: null,
  table_id: null,
  notes: null,
  sent_at: null,
  delivered_at: null,
  open_count: 0,
  first_opened_at: null,
  last_opened_at: null,
  checked_in_at: null,
  created_by: null,
  created_at: "",
  updated_at: "",
};

/** Charge l'invitation à partir du code à 6 chiffres contenu dans l'URL /nom-invite-123456 */
const load = cache(async (slug: string) => {
  const settings = await getSettingsServer();
  if (slug === "apercu") return { settings, inv: DEMO, table: { name: "Table d'honneur" } as Pick<ReceptionTable, "name">, demo: true };

  const code = codeFromSlug(slug);
  if (!code) return null;
  const sb = supabaseAdmin();
  const { data: inv } = await sb.from("invitations").select("*").eq("code", code).maybeSingle<Invitation>();
  if (!inv) return null;
  let table: Pick<ReceptionTable, "name"> | null = null;
  if (inv.table_id) {
    const { data } = await sb.from("reception_tables").select("name").eq("id", inv.table_id).maybeSingle<Pick<ReceptionTable, "name">>();
    table = data ?? null;
  }
  return { settings, inv, table, demo: false };
});

/** URL de base du site : d'après la requête (fiable en production), sinon NEXT_PUBLIC_SITE_URL. */
async function baseUrl() {
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host");
  if (!host) return siteUrl();
  const proto = h.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

function absolute(base: string, url: string) {
  if (/^https?:\/\//.test(url)) return url;
  return base + (url.startsWith("/") ? url : `/${url}`);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await load(slug);
  if (!data) return { title: "Invitation introuvable" };
  const { settings: s, inv, table } = data;
  const title = fillTemplate(s.whatsapp.apercuTitre, s, inv, table);
  const description = fillTemplate(s.whatsapp.apercuDescription, s, inv, table);
  const base = await baseUrl();
  const image = absolute(base, s.whatsapp.apercuImage || "/invitation/og-default.jpg");
  const url = absolute(base, data.demo ? "/apercu" : invitePath(inv));
  return {
    metadataBase: new URL(base),
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      type: "website",
      locale: "fr_FR",
      url,
      title,
      description,
      siteName: `Mariage ${coupleName(s)}`,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function InvitationPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const data = await load(slug);
  if (!data) return notFound();
  const { settings, inv, table, demo } = data;

  // Le nom peut changer : le code reste la référence. On redirige vers l'URL à jour.
  if (!demo) {
    const canonical = invitePath(inv).slice(1);
    if (decodeURIComponent(slug) !== canonical) {
      redirect(`/${canonical}${sp.preview ? "?preview=1" : ""}`);
    }
  }

  return (
    <InvitationView
      s={settings}
      track={!demo && !sp.preview}
      guest={{
        name: displayName(inv),
        places: inv.places,
        code: inv.code,
        tableName: table?.name ?? null,
      }}
    />
  );
}
