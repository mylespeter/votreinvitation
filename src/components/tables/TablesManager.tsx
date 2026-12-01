// src/components/tables/TablesManager.tsx
"use client";

import { useState } from "react";
import { Button, Field, IconButton, Input, Select, useConfirm, useNotify } from "@/components/my-ui";
import { cn } from "@/components/my-ui/lib/utils";
import { useStore } from "@/lib/store";
import { tableLoad } from "@/components/invitations/bits";

/** Paramètres des tables : ajouter, renommer, capacité, ordre, supprimer. */
export function TablesManager() {
  const { tables, invitations, profiles, me, createTable, updateTable, deleteTable } = useStore();
  const toast = useNotify();
  const { confirm, dialog } = useConfirm();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [owner, setOwner] = useState("shared");
  const [cap, setCap] = useState("10");
  const [bulkN, setBulkN] = useState("10");
  const [busy, setBusy] = useState<false | "one" | "many">(false);
  const capacity = Math.max(0, Number(cap) || 0);
  // Propriétaire possible : table partagée ou une personne de l'équipe
  const ownerOptions = [
    { value: "shared", label: "Partagée — tout le monde", short: "Partagée" },
    ...profiles
      .filter((p) => p.active && p.role !== "service")
      .map((p) => ({ value: p.id, label: p.id === me?.id ? `Moi (${p.full_name || p.email})` : p.full_name || p.email, short: p.id === me?.id ? "Moi" : p.full_name || p.email })),
  ];

  async function add() {
    const n = name.trim() || `Table ${tables.length + 1}`;
    setBusy("one");
    try {
      await createTable(n, capacity, desc, owner === "shared" ? null : owner);
      setName("");
      setDesc("");
      toast.success(`« ${n} » ajoutée`);
    } catch (e) {
      toast.error("Ajout impossible", { description: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function addMany() {
    const count = Math.min(100, Math.max(1, Number(bulkN) || 1));
    setBusy("many");
    try {
      const start = tables.length + 1;
      for (let i = 0; i < count; i++) await createTable(`Table ${start + i}`, capacity, undefined, owner === "shared" ? null : owner);
      toast.success(`${count} tables ajoutées`);
    } catch (e) {
      toast.error("Ajout impossible", { description: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string, n: string) {
    const count = invitations.filter((i) => i.table_id === id).length;
    const ok = await confirm({
      title: `Supprimer « ${n} » ?`,
      description: count
        ? `${count} invitation(s) sont à cette table : elles passeront « sans table ». Leurs codes restent valables.`
        : "Cette table est vide.",
      confirmLabel: "Supprimer",
      tone: "danger",
    });
    if (!ok) return;
    try {
      await deleteTable(id);
      toast.success("Table supprimée");
    } catch (e) {
      toast.error("Suppression impossible", { description: (e as Error).message });
    }
  }

  async function move(idx: number, dir: -1 | 1) {
    const a = tables[idx];
    const b = tables[idx + dir];
    if (!a || !b) return;
    const pa = a.position === b.position ? a.position + dir : b.position;
    await Promise.all([updateTable(a.id, { position: pa }), updateTable(b.id, { position: a.position })]);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2.5">
        <div className="grid grid-cols-[minmax(0,1fr)_88px] items-end gap-2">
          <Field label="Titre de la table">
            <Input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder={`Table A${tables.length + 1}`} />
          </Field>
          <Field label="Places">
            <Input type="number" min={0} value={cap} onChange={(e) => setCap(e.target.value)} className="text-center" />
          </Field>
        </div>
        <Field label="Description (facultatif)">
          <Input value={desc} onChange={(e) => setDesc(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder="Ex. : table pour mes amies du secondaire" />
        </Field>
        <Field label="Réservée à" hint="Partagée : tout le monde peut y placer des invités. Sinon, seule cette personne (et l'admin) la voit.">
          <Select value={owner} onChange={(v) => setOwner(v)} options={ownerOptions} />
        </Field>
        <Button size="default" icon="plus" loading={busy === "one"} onClick={add} className="self-start">
          Ajouter la table
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-md bg-head px-3 py-2 text-[13px] text-ink-2">
        Création rapide :
        <Input type="number" min={1} max={100} value={bulkN} onChange={(e) => setBulkN(e.target.value)} className="h-8 w-16 text-center" aria-label="Nombre de tables" />
        tables de {capacity} places
        <Button size="sm" variant="secondary" loading={busy === "many"} onClick={addMany} className="ml-auto">
          Créer
        </Button>
      </div>

      {tables.length === 0 ? (
        <p className="m-0 py-4 text-center text-[13px] text-muted">Aucune table pour l&apos;instant.</p>
      ) : (
        <ul className="m-0 flex list-none flex-col overflow-hidden rounded-[10px] border border-line p-0">
          {tables.map((t, idx) => {
            const load = tableLoad(t.id, invitations);
            return (
              <li key={t.id} className="flex flex-col gap-1 border-t border-line-soft px-2.5 py-2 first:border-t-0">
                <div className="flex items-center gap-2">
                <div className="flex flex-col">
                  <IconButton icon="arrow-up" label="Monter" size={22} iconSize={12} disabled={idx === 0} onClick={() => move(idx, -1)} className="-rotate-45" />
                  <IconButton icon="arrow-down" label="Descendre" size={22} iconSize={12} disabled={idx === tables.length - 1} onClick={() => move(idx, 1)} className="rotate-45" />
                </div>
                <input
                  defaultValue={t.name}
                  aria-label="Nom de la table"
                  onBlur={(e) => {
                    const v = e.target.value.trim();
                    if (v && v !== t.name) updateTable(t.id, { name: v }).then(() => toast.success("Table renommée"));
                  }}
                  className="h-9 min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-2 text-sm font-medium text-ink outline-none hover:border-line focus:border-accent focus:bg-card"
                />
                <span
                  data-tip="Places occupées / capacité"
                  className={cn(
                    "text-xs tabular-nums",
                    load > t.capacity ? "text-bad-ink" : load === t.capacity && t.capacity > 0 ? "text-warn-ink" : "text-muted",
                  )}
                >
                  {load} /
                </span>
                <input
                  type="number"
                  min={0}
                  defaultValue={t.capacity}
                  aria-label="Capacité"
                  onBlur={(e) => {
                    const v = Math.max(0, Number(e.target.value));
                    if (v !== t.capacity) updateTable(t.id, { capacity: v });
                  }}
                  className="h-9 w-16 rounded-md border border-line-strong bg-card text-center text-sm tabular-nums text-ink outline-none focus:border-accent"
                />
                <IconButton icon="trash" label={`Supprimer ${t.name}`} className="hover:bg-bad-bg hover:text-bad-ink" onClick={() => remove(t.id, t.name)} />
                </div>
                <div className="ml-8 flex items-center gap-2">
                  <input
                    defaultValue={t.description ?? ""}
                    aria-label="Description de la table"
                    placeholder="Description (facultatif)"
                    onBlur={(e) => {
                      const v = e.target.value.trim();
                      if (v !== (t.description ?? "")) updateTable(t.id, { description: v || null });
                    }}
                    className="h-8 min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-2 text-[13px] text-ink-2 outline-none placeholder:text-faint hover:border-line focus:border-accent focus:bg-card"
                  />
                  <Select
                    variant="sm"
                    aria-label={`Réservée à — ${t.name}`}
                    value={t.owner_id ?? "shared"}
                    onChange={(v) => updateTable(t.id, { owner_id: v === "shared" ? null : v }).then(() => toast.success("Propriétaire mis à jour")).catch((e) => toast.error("Impossible", { description: (e as Error).message }))}
                    options={ownerOptions}
                    className="w-40 flex-none"
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {dialog}
    </div>
  );
}
