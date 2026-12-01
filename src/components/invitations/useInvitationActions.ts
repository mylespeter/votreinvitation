// src/components/invitations/useInvitationActions.ts
"use client";

import { useRouter } from "next/navigation";
import { copyText, useNotify } from "@/components/my-ui";
import { useStore } from "@/lib/store";
import type { Invitation } from "@/lib/types";
import { displayName, fillTemplate, inviteUrl, whatsappUrl } from "@/lib/utils";

export function useInvitationActions() {
  const { settings, tableById, updateInvitation, updateInvitations } = useStore();
  const toast = useNotify();
  const router = useRouter();
  const tableOf = (inv: Invitation) => (inv.table_id ? tableById.get(inv.table_id) ?? null : null);
  const fail = (e: unknown) => toast.error("Action impossible", { description: (e as Error).message });

  return {
    /** Ouvre WhatsApp avec le message + lien, et marque l'invitation comme envoyée */
    sendWhatsApp(inv: Invitation) {
      window.open(whatsappUrl(inv, settings, tableOf(inv)), "_blank", "noopener");
      if (!inv.sent_at) updateInvitation(inv.id, { sent_at: new Date().toISOString() }).catch(fail);
    },
    async copyLink(inv: Invitation) {
      if (await copyText(inviteUrl(inv))) toast.success("Lien copié", { description: inviteUrl(inv) });
    },
    async copyMessage(inv: Invitation) {
      if (await copyText(fillTemplate(settings.whatsapp.message, settings, inv, tableOf(inv)))) toast.success("Message copié");
    },
    async copyCode(inv: Invitation) {
      if (await copyText(inv.code)) toast.success(`Code ${inv.code} copié`);
    },
    preview(inv: Invitation) {
      window.open(`${inviteUrl(inv)}?preview=1`, "_blank");
    },
    async toggleSent(inv: Invitation) {
      try {
        await updateInvitation(inv.id, { sent_at: inv.sent_at ? null : new Date().toISOString() });
        toast.success(inv.sent_at ? "Marquée comme non envoyée" : "Marquée comme envoyée");
      } catch (e) {
        fail(e);
      }
    },
    async toggleDelivered(inv: Invitation) {
      try {
        await updateInvitation(inv.id, { delivered_at: inv.delivered_at ? null : new Date().toISOString() });
        toast.success(inv.delivered_at ? "Carte marquée non remise" : "Carte marquée remise");
      } catch (e) {
        fail(e);
      }
    },
    async toggleCheckIn(inv: Invitation) {
      try {
        await updateInvitation(inv.id, { checked_in_at: inv.checked_in_at ? null : new Date().toISOString() });
        toast.success(inv.checked_in_at ? "Présence annulée" : `${displayName(inv)} est arrivé(e)`);
      } catch (e) {
        fail(e);
      }
    },
    async setTable(ids: string[], tableId: string | null) {
      try {
        await updateInvitations(ids, { table_id: tableId });
        toast.success(tableId ? `Table « ${tableById.get(tableId)?.name} » assignée` : "Table retirée", {
          description: ids.length > 1 ? `${ids.length} invitations` : undefined,
        });
      } catch (e) {
        fail(e);
      }
    },
    async markSent(ids: string[]) {
      try {
        await updateInvitations(ids, { sent_at: new Date().toISOString() });
        toast.success(`${ids.length} invitation(s) marquée(s) envoyée(s)`);
      } catch (e) {
        fail(e);
      }
    },
    print(ids: string[]) {
      router.push(`/admin/imprimer?ids=${ids.join(",")}`);
    },
  };
}
