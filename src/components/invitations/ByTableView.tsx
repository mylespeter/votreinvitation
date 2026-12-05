// // src/components/invitations/ByTableView.tsx
// "use client";

// import { useMemo, useState } from "react";
// import {
//   Button,
//   Checkbox,
//   Dialog,
//   DialogBody,
//   DialogFooter,
//   DialogHeader,
//   EmptyState,
//   IconButton,
//   InputGroup,
//   Progress,
//   Select,
//   norm,
// } from "@/components/my-ui";
// import { cn } from "@/components/my-ui/lib/utils";
// import { KindIcon, OpenDot, WhatsAppButton } from "@/components/invitations/bits";
// import { useInvitationActions } from "@/components/invitations/useInvitationActions";
// import { useStore } from "@/lib/store";
// import type { Invitation } from "@/lib/types";
// import { displayName } from "@/lib/utils";

// /** Onglet « Par table » : choisir une table, voir et déplacer ses invités. */
// export function ByTableView({ list, onEdit }: { list: Invitation[]; onEdit: (i: Invitation) => void }) {
//   const { tables } = useStore();
//   const actions = useInvitationActions();
//   const [sel, setSel] = useState<string>("none");
//   const [addOpen, setAddOpen] = useState(false);

//   const load = (id: string | null) => list.filter((i) => (i.table_id ?? null) === id).reduce((s, i) => s + i.places, 0);
//   const noneCount = list.filter((i) => !i.table_id).length;
//   const table = tables.find((t) => t.id === sel) ?? null;
//   const guests = useMemo(
//     () => list.filter((i) => (sel === "none" ? !i.table_id : i.table_id === sel)).sort((a, b) => displayName(a).localeCompare(displayName(b), "fr")),
//     [list, sel],
//   );
//   const used = load(table?.id ?? null);
//   const ratio = table && table.capacity ? (used / table.capacity) * 100 : 0;

//   const chip = (active: boolean) =>
//     cn(
//       "flex min-w-[104px] flex-none cursor-pointer flex-col items-start gap-0.5 rounded-[10px] border px-3 py-2 text-left",
//       active ? "border-accent bg-accent-50" : "border-line bg-card hover:border-accent-300",
//     );

//   return (
//     <div className="flex flex-col gap-3">
//       <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
//         <button type="button" className={chip(sel === "none")} onClick={() => setSel("none")}>
//           <span className="text-[13px] font-semibold text-warn-ink">Sans table</span>
//           <span className="text-xs text-muted">{noneCount} invitation{noneCount > 1 ? "s" : ""}</span>
//         </button>
//         {tables.map((t) => {
//           const l = load(t.id);
//           return (
//             <button key={t.id} type="button" className={chip(sel === t.id)} onClick={() => setSel(t.id)}>
//               <span className="ui-trunc max-w-[140px] text-[13px] font-semibold">{t.name}</span>
//               <span className={cn("text-xs tabular-nums", l > t.capacity ? "text-bad-ink" : l === t.capacity && t.capacity > 0 ? "text-warn-ink" : "text-muted")}>
//                 {l} / {t.capacity}
//               </span>
//             </button>
//           );
//         })}
//       </div>

//       <div className="flex flex-col gap-3 rounded-[10px] border border-line bg-card p-3.5">
//         <div className="flex items-center gap-3">
//           <div className="min-w-0 flex-1">
//             <h3 className="m-0 ui-trunc text-[15px] font-semibold">{table ? table.name : "Sans table"}</h3>
//             <p className="m-0 text-xs text-muted">
//               {guests.length} invitation{guests.length > 1 ? "s" : ""} · {used} place{used > 1 ? "s" : ""}
//               {table ? ` sur ${table.capacity}` : ""}
//             </p>
//             {table?.description && <p className="m-0 mt-0.5 text-xs text-ink-2">{table.description}</p>}
//           </div>
//           {table && (
//             <Button size="md" variant="secondary" icon="plus" onClick={() => setAddOpen(true)}>
//               Ajouter
//             </Button>
//           )}
//         </div>
//         {table && <Progress value={Math.min(100, ratio)} showValue={false} size="sm" color={ratio > 100 ? "var(--bad)" : ratio === 100 ? "var(--warn)" : "var(--accent)"} />}

//         {guests.length === 0 ? (
//           <EmptyState icon="table" title={table ? "Table vide" : "Tout le monde a une table"} className="py-8">
//             {table ? "Ajoutez des invités à cette table." : "Aucune invitation sans table."}
//           </EmptyState>
//         ) : (
//           <ul className="m-0 flex list-none flex-col p-0">
//             {guests.map((g) => (
//               <li key={g.id} className="flex items-center gap-2.5 border-t border-line-soft py-2 first:border-t-0">
//                 {g.kind === "digital" ? <OpenDot inv={g} /> : <KindIcon kind="paper" size={13} />}
//                 <button type="button" onClick={() => onEdit(g)} className="ui-trunc min-w-0 flex-1 cursor-pointer border-0 bg-transparent p-0 text-left text-sm font-medium text-ink">
//                   {displayName(g)}
//                 </button>
//                 <span className="text-xs tabular-nums text-muted">{g.places} pl.</span>
//                 <Select
//                   variant="sm"
//                   aria-label={`Déplacer ${displayName(g)}`}
//                   value={g.table_id ?? ""}
//                   placeholder="Table"
//                   className="max-sm:hidden"
//                   onChange={(v) => actions.setTable([g.id], v || null)}
//                   options={[{ value: "", label: "— Sans table —" }, ...tables.map((t) => ({ value: t.id, label: t.name }))]}
//                 />
//                 {g.kind === "digital" && <WhatsAppButton size={30} onClick={() => actions.sendWhatsApp(g)} />}
//                 {table ? (
//                   <IconButton icon="x" label="Retirer de la table" onClick={() => actions.setTable([g.id], null)} />
//                 ) : (
//                   tables.length > 0 && (
//                     <Select
//                       variant="sm"
//                       aria-label={`Placer ${displayName(g)}`}
//                       value=""
//                       placeholder="Placer…"
//                       onChange={(v) => v && actions.setTable([g.id], v)}
//                       options={tables.map((t) => ({ value: t.id, label: t.name }))}
//                     />
//                   )
//                 )}
//               </li>
//             ))}
//           </ul>
//         )}
//       </div>

//       <AddGuestsDialog table={addOpen ? table : null} onClose={() => setAddOpen(false)} />
//     </div>
//   );
// }

// function AddGuestsDialog({ table, onClose }: { table: { id: string; name: string } | null; onClose: () => void }) {
//   const { invitations } = useStore();
//   const actions = useInvitationActions();
//   const [q, setQ] = useState("");
//   const [sel, setSel] = useState<Set<string>>(new Set());
//   const [busy, setBusy] = useState(false);
//   const list = useMemo(() => {
//     const n = norm(q);
//     return invitations
//       .filter((i) => !i.table_id && (!n || norm(displayName(i)).includes(n)))
//       .sort((a, b) => displayName(a).localeCompare(displayName(b), "fr"));
//   }, [invitations, q]);
//   const close = () => {
//     setSel(new Set());
//     setQ("");
//     onClose();
//   };
//   return (
//     <Dialog open={!!table} onClose={close} size="md" aria-label="Ajouter des invités">
//       <DialogHeader title={`Ajouter à « ${table?.name ?? ""} »`} description="Invitations sans table." onClose={close} />
//       <DialogBody className="max-h-[60vh] overflow-y-auto">
//         <InputGroup icon="search" placeholder="Rechercher…" aria-label="Rechercher" value={q} onChange={(e) => setQ(e.target.value)} />
//         <ul className="m-0 flex list-none flex-col overflow-hidden rounded-[10px] border border-line p-0">
//           {list.length === 0 && <li className="p-6 text-center text-[13px] text-muted">Aucune invitation sans table</li>}
//           {list.map((i) => (
//             <li key={i.id} className="border-t border-line-soft first:border-t-0">
//               <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-head">
//                 <Checkbox
//                   aria-label={displayName(i)}
//                   checked={sel.has(i.id)}
//                   onChange={(e) =>
//                     setSel((p) => {
//                       const n = new Set(p);
//                       if (e.target.checked) n.add(i.id);
//                       else n.delete(i.id);
//                       return n;
//                     })
//                   }
//                 />
//                 <KindIcon kind={i.kind} size={13} />
//                 <span className="ui-trunc flex-1 text-sm">{displayName(i)}</span>
//                 <span className="text-xs tabular-nums text-muted">{i.places} pl.</span>
//               </label>
//             </li>
//           ))}
//         </ul>
//       </DialogBody>
//       <DialogFooter>
//         <Button variant="secondary" size="md" onClick={close}>
//           Annuler
//         </Button>
//         <Button
//           size="md"
//           icon="check"
//           disabled={!sel.size}
//           loading={busy}
//           onClick={async () => {
//             if (!table) return;
//             setBusy(true);
//             await actions.setTable([...sel], table.id);
//             setBusy(false);
//             close();
//           }}
//         >
//           Placer ({sel.size})
//         </Button>
//       </DialogFooter>
//     </Dialog>
//   );
// }
// src/components/invitations/ByTableView.tsx
"use client";

import { useMemo, useState } from "react";
import {
  Button,
  Checkbox,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  DropdownMenu,
  EmptyState,
  IconButton,
  InputGroup,
  MenuItem,
  MenuSeparator,
  Progress,
  Select,
  norm,
} from "@/components/my-ui";
import { cn } from "@/components/my-ui/lib/utils";
import { KindIcon, OpenDot, WhatsAppButton, WhatsAppIcon } from "@/components/invitations/bits";
import { useInvitationActions } from "@/components/invitations/useInvitationActions";
import { useStore } from "@/lib/store";
import type { Invitation } from "@/lib/types";
import { displayName } from "@/lib/utils";

/** Onglet « Par table » : choisir une table, voir et déplacer ses invités. */
export function ByTableView({ list, onEdit }: { list: Invitation[]; onEdit: (i: Invitation) => void }) {
  const { tables, me } = useStore();
  const actions = useInvitationActions();
  const [sel, setSel] = useState<string>("none");
  const [addOpen, setAddOpen] = useState(false);

  // Seul le créateur (ou un admin) peut modifier / envoyer / déplacer une invitation
  const isAdmin = me?.role === "admin";
  const canEdit = (i: Invitation) => isAdmin || (!!me && i.created_by === me.id);

  const load = (id: string | null) => list.filter((i) => (i.table_id ?? null) === id).reduce((s, i) => s + i.places, 0);
  const noneCount = list.filter((i) => !i.table_id).length;
  const table = tables.find((t) => t.id === sel) ?? null;
  const guests = useMemo(
    () => list.filter((i) => (sel === "none" ? !i.table_id : i.table_id === sel)).sort((a, b) => displayName(a).localeCompare(displayName(b), "fr")),
    [list, sel],
  );
  const used = load(table?.id ?? null);
  const ratio = table && table.capacity ? (used / table.capacity) * 100 : 0;

  const chip = (active: boolean) =>
    cn(
      "flex min-w-[104px] flex-none cursor-pointer flex-col items-start gap-0.5 rounded-[10px] border px-3 py-2 text-left",
      active ? "border-accent bg-accent-50" : "border-line bg-card hover:border-accent-300",
    );

  return (
    <div className="flex flex-col gap-3">
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <button type="button" className={chip(sel === "none")} onClick={() => setSel("none")}>
          <span className="text-[13px] font-semibold text-warn-ink">Sans table</span>
          <span className="text-xs text-muted">{noneCount} invitation{noneCount > 1 ? "s" : ""}</span>
        </button>
        {tables.map((t) => {
          const l = load(t.id);
          return (
            <button key={t.id} type="button" className={chip(sel === t.id)} onClick={() => setSel(t.id)}>
              <span className="ui-trunc max-w-[140px] text-[13px] font-semibold">{t.name}</span>
              <span className={cn("text-xs tabular-nums", l > t.capacity ? "text-bad-ink" : l === t.capacity && t.capacity > 0 ? "text-warn-ink" : "text-muted")}>
                {l} / {t.capacity}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 rounded-[10px] border border-line bg-card p-3.5">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="m-0 ui-trunc text-[15px] font-semibold">{table ? table.name : "Sans table"}</h3>
            <p className="m-0 text-xs text-muted">
              {guests.length} invitation{guests.length > 1 ? "s" : ""} · {used} place{used > 1 ? "s" : ""}
              {table ? ` sur ${table.capacity}` : ""}
            </p>
            {table?.description && <p className="m-0 mt-0.5 text-xs text-ink-2">{table.description}</p>}
          </div>
          {table && (
            <Button size="md" variant="secondary" icon="plus" onClick={() => setAddOpen(true)}>
              Ajouter
            </Button>
          )}
        </div>
        {table && <Progress value={Math.min(100, ratio)} showValue={false} size="sm" color={ratio > 100 ? "var(--bad)" : ratio === 100 ? "var(--warn)" : "var(--accent)"} />}

        {guests.length === 0 ? (
          <EmptyState icon="table" title={table ? "Table vide" : "Tout le monde a une table"} className="py-8">
            {table ? "Ajoutez des invités à cette table." : "Aucune invitation sans table."}
          </EmptyState>
        ) : (
          <ul className="m-0 flex list-none flex-col p-0">
            {guests.map((g) => {
              const own = canEdit(g);
              return (
                <li key={g.id} className="flex items-center gap-2.5 border-t border-line-soft py-2 first:border-t-0">
                  {g.kind === "digital" ? <OpenDot inv={g} /> : <KindIcon kind="paper" size={13} />}
                  <button type="button" onClick={() => onEdit(g)} className="ui-trunc min-w-0 flex-1 cursor-pointer border-0 bg-transparent p-0 text-left text-sm font-medium text-ink">
                    {displayName(g)}
                  </button>
                  <span className="text-xs tabular-nums text-muted">{g.places} pl.</span>
                  {own && (
                    <Select
                      variant="sm"
                      aria-label={`Déplacer ${displayName(g)}`}
                      value={g.table_id ?? ""}
                      placeholder="Table"
                      className="max-sm:hidden"
                      onChange={(v) => actions.setTable([g.id], v || null)}
                      options={[{ value: "", label: "— Sans table —" }, ...tables.map((t) => ({ value: t.id, label: t.name }))]}
                    />
                  )}
                  {/* WhatsApp : numérique ET papier, comme sur la page des invitations */}
                  <div className="ml-1 flex items-center gap-2.5">
                    {own && <WhatsAppButton size={30} onClick={() => actions.sendWhatsApp(g)} />}
                    {own &&
                      (table ? (
                        <span className="inline-flex max-sm:hidden">
                          <IconButton icon="x" label="Retirer de la table" onClick={() => actions.setTable([g.id], null)} />
                        </span>
                      ) : (
                        tables.length > 0 && (
                          <Select
                            variant="sm"
                            aria-label={`Placer ${displayName(g)}`}
                            value=""
                            placeholder="Placer…"
                            onChange={(v) => v && actions.setTable([g.id], v)}
                            options={tables.map((t) => ({ value: t.id, label: t.name }))}
                          />
                        )
                      ))}
                    <DropdownMenu label={`Actions pour ${displayName(g)}`} trigger={(p) => <IconButton {...p} icon="more" label={`Plus d'actions : ${displayName(g)}`} />}>
                      {(close) => (
                        <>
                          {own && (
                            <MenuItem onSelect={() => { close(); actions.sendWhatsApp(g); }}>
                              <span className="inline-flex items-center gap-2"><WhatsAppIcon size={14} /> Envoyer sur WhatsApp</span>
                            </MenuItem>
                          )}
                          {own && (
                            <MenuItem icon="edit" onSelect={() => { close(); onEdit(g); }}>
                              Modifier
                            </MenuItem>
                          )}
                          <MenuItem icon="link" onSelect={() => { close(); actions.copyLink(g); }}>
                            Copier le lien
                          </MenuItem>
                          <MenuItem icon="eye" onSelect={() => { close(); actions.preview(g); }}>
                            Voir l&apos;invitation
                          </MenuItem>
                          {own && table && (
                            <>
                              <MenuSeparator />
                              <MenuItem icon="x" onSelect={() => { close(); actions.setTable([g.id], null); }}>
                                Retirer de la table
                              </MenuItem>
                            </>
                          )}
                        </>
                      )}
                    </DropdownMenu>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <AddGuestsDialog table={addOpen ? table : null} onClose={() => setAddOpen(false)} />
    </div>
  );
}

function AddGuestsDialog({ table, onClose }: { table: { id: string; name: string } | null; onClose: () => void }) {
  const { invitations } = useStore();
  const actions = useInvitationActions();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const list = useMemo(() => {
    const n = norm(q);
    return invitations
      .filter((i) => !i.table_id && (!n || norm(displayName(i)).includes(n)))
      .sort((a, b) => displayName(a).localeCompare(displayName(b), "fr"));
  }, [invitations, q]);
  const close = () => {
    setSel(new Set());
    setQ("");
    onClose();
  };
  return (
    <Dialog open={!!table} onClose={close} size="md" aria-label="Ajouter des invités">
      <DialogHeader title={`Ajouter à « ${table?.name ?? ""} »`} description="Invitations sans table." onClose={close} />
      <DialogBody className="max-h-[60vh] overflow-y-auto">
        <InputGroup icon="search" placeholder="Rechercher…" aria-label="Rechercher" value={q} onChange={(e) => setQ(e.target.value)} />
        <ul className="m-0 flex list-none flex-col overflow-hidden rounded-[10px] border border-line p-0">
          {list.length === 0 && <li className="p-6 text-center text-[13px] text-muted">Aucune invitation sans table</li>}
          {list.map((i) => (
            <li key={i.id} className="border-t border-line-soft first:border-t-0">
              <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-head">
                <Checkbox
                  aria-label={displayName(i)}
                  checked={sel.has(i.id)}
                  onChange={(e) =>
                    setSel((p) => {
                      const n = new Set(p);
                      if (e.target.checked) n.add(i.id);
                      else n.delete(i.id);
                      return n;
                    })
                  }
                />
                <KindIcon kind={i.kind} size={13} />
                <span className="ui-trunc flex-1 text-sm">{displayName(i)}</span>
                <span className="text-xs tabular-nums text-muted">{i.places} pl.</span>
              </label>
            </li>
          ))}
        </ul>
      </DialogBody>
      <DialogFooter>
        <Button variant="secondary" size="md" onClick={close}>
          Annuler
        </Button>
        <Button
          size="md"
          icon="check"
          disabled={!sel.size}
          loading={busy}
          onClick={async () => {
            if (!table) return;
            setBusy(true);
            await actions.setTable([...sel], table.id);
            setBusy(false);
            close();
          }}
        >
          Placer ({sel.size})
        </Button>
      </DialogFooter>
    </Dialog>
  );
}