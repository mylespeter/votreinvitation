// src/components/admin/MyAccountDialog.tsx
"use client";

import { authFetch } from "@/lib/api";
import { useEffect, useState } from "react";
import {
  Badge,
  Button,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  Field,
  Input,
  PasswordInput,
  Separator,
  useNotify,
} from "@/components/my-ui";
import { useStore } from "@/lib/store";
import { ROLE_DESCRIPTION, ROLE_LABEL, ROLE_TONE } from "@/lib/roles";
import type { Profile } from "@/lib/types";

/** « Mon compte » : nom, téléphone et mot de passe de l'utilisateur connecté. */
export function MyAccountDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { me, setMe } = useStore();
  const toast = useNotify();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [cur, setCur] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<{ name?: string; pw?: string; cur?: string }>({});

  useEffect(() => {
    if (!open || !me) return;
    setName(me.full_name);
    setPhone(me.phone ?? "");
    setPw("");
    setPw2("");
    setCur("");
    setErr({});
  }, [open, me]);

  async function save() {
    const e: typeof err = {};
    if (!name.trim()) e.name = "Le nom est obligatoire.";
    if (pw && !cur) e.cur = "Entrez votre mot de passe actuel.";
    if (pw && pw.length < 8) e.pw = "Au moins 8 caractères.";
    else if (pw && pw !== pw2) e.pw = "Les deux mots de passe ne sont pas identiques.";
    setErr(e);
    if (e.name || e.pw || e.cur) return;
    setBusy(true);
    try {
      const res = await authFetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: name, phone, password: pw || undefined, current_password: cur }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setMe(json.profile as Profile);
      toast.success("Compte mis à jour", { description: pw ? "Nouveau mot de passe enregistré." : undefined });
      onClose();
    } catch (x) {
      toast.error("Enregistrement impossible", { description: (x as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} size="md" aria-label="Mon compte">
      <DialogHeader title="Mon compte" description={me?.email} onClose={onClose} />
      <DialogBody>
        {me && (
          <div className="flex items-center gap-2 text-[13px] text-muted">
            <Badge tone={ROLE_TONE[me.role]}>{ROLE_LABEL[me.role]}</Badge>
            {ROLE_DESCRIPTION[me.role]}
          </div>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Nom complet" error={err.name}>
            <Input value={name} onChange={(e) => setName(e.target.value)} data-autofocus />
          </Field>
          <Field label="Téléphone">
            <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0991234567" />
          </Field>
        </div>
        <Separator />
        <Field label="Mot de passe actuel" hint="Nécessaire seulement pour changer de mot de passe." error={err.cur}>
          <PasswordInput value={cur} onChange={setCur} meter={false} autoComplete="current-password" />
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Nouveau mot de passe" hint="Laisser vide pour ne pas changer." error={err.pw}>
            <PasswordInput value={pw} onChange={setPw} meter autoComplete="new-password" />
          </Field>
          <Field label="Confirmer">
            <PasswordInput value={pw2} onChange={setPw2} meter={false} autoComplete="new-password" />
          </Field>
        </div>
      </DialogBody>
      <DialogFooter>
        <Button variant="secondary" size="md" onClick={onClose} disabled={busy}>
          Annuler
        </Button>
        <Button size="md" icon="check" loading={busy} onClick={save}>
          Enregistrer
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
