// // src/app/admin/tables/page.tsx
// "use client";

// import { useEffect, useMemo, useState } from "react";
// import {
//   Button,
//   Card,
//   CardHeader,
//   Checkbox,
//   Dialog,
//   DialogBody,
//   DialogFooter,
//   DialogHeader,
//   Drawer,
//   EmptyState,
//   IconButton,
//   InputGroup,
//   Progress,
//   Segmented,
//   Select,
//   Skeleton,
//   StatLine,
//   norm,
// } from "@/components/my-ui";
// import { cn } from "@/components/my-ui/lib/utils";
// import { Gate, Page, PageHeader } from "@/components/admin/Gate";
// import { RoundTable } from "@/components/tables/RoundTable";
// import { TablesManager } from "@/components/tables/TablesManager";
// import { KindIcon, OpenDot } from "@/components/invitations/bits";
// import { useInvitationActions } from "@/components/invitations/useInvitationActions";
// import { useStore } from "@/lib/store";
// import type { Invitation, InvitationKind, ReceptionTable } from "@/lib/types";
// import { displayName } from "@/lib/utils";

// export default function TablesRoute() {
//   return (
//     <Gate need="manage">
//       <TablesPage />
//     </Gate>
//   );
// }

// function TablesPage() {
//   const { tables, invitations, loading, me, profileById } = useStore();
//   const [settingsOpen, setSettingsOpen] = useState(false);
//   const [assignTo, setAssignTo] = useState<ReceptionTable | null>(null);
//   const [moving, setMoving] = useState<Invitation | null>(null);
//   const [kindF, setKindF] = useState<InvitationKind | "all">("all");
//   const [mineOnly, setMineOnly] = useState<"all" | "mine">("all");
//   const [view, setView] = useState<"plan" | "list">("plan");
//   const [detail, setDetail] = useState<string | null | undefined>(undefined); // undefined = fermé, null = sans table

//   const shown = useMemo(
//     () =>
//       invitations.filter(
//         (i) => (kindF === "all" || i.kind === kindF) && (mineOnly === "all" || i.created_by === me?.id),
//       ),
//     [invitations, kindF, mineOnly, me],
//   );
//   const byTable = useMemo(() => {
//     const m = new Map<string | null, Invitation[]>();
//     shown.forEach((i) => {
//       const k = i.table_id ?? null;
//       if (!m.has(k)) m.set(k, []);
//       m.get(k)!.push(i);
//     });
//     m.forEach((l) => l.sort((a, b) => displayName(a).localeCompare(displayName(b), "fr")));
//     return m;
//   }, [shown]);

//   const capacity = tables.reduce((s, t) => s + t.capacity, 0);
//   const seated = invitations.filter((i) => i.table_id).reduce((s, i) => s + i.places, 0);
//   const unseated = invitations.filter((i) => !i.table_id);

//   return (
//     <Page>
//       <PageHeader
//         title="Tables"
//         subtitle="Liens numériques et invitations papier peuvent partager la même table."
//         actions={
//           <>
//             <Button variant="secondary" size="md" icon="sliders" onClick={() => setSettingsOpen(true)}>
//               Paramètres des tables
//             </Button>
//             <Button size="md" icon="plus" onClick={() => setSettingsOpen(true)}>
//               Nouvelle table
//             </Button>
//           </>
//         }
//       />

//       <StatLine
//         items={[
//           { icon: "table", value: tables.length, label: "Tables" },
//           { value: `${seated}${capacity ? ` / ${capacity}` : ""}`, label: "Places occupées", tone: seated > capacity ? "bad" : undefined },
//           { value: unseated.length, label: "Sans table", tone: unseated.length ? "warn" : "ok" },
//         ]}
//       />

//       <div className="flex flex-wrap items-center gap-2">
//         <Segmented
//           label="Type d'invités"
//           value={kindF}
//           onChange={setKindF}
//           items={[
//             { value: "all", label: "Tous les invités", icon: "users" },
//             { value: "digital", label: "Numériques", icon: "link" },
//             { value: "paper", label: "Papier", icon: "file" },
//           ]}
//         />
//         <Segmented
//           label="Affichage"
//           value={view}
//           onChange={setView}
//           items={[
//             { value: "plan", label: "Plan", icon: "table" },
//             { value: "list", label: "Liste", icon: "list" },
//           ]}
//         />
//         <Segmented
//           label="Créateur"
//           value={mineOnly}
//           onChange={setMineOnly}
//           items={[
//             { value: "all", label: "Toutes" },
//             { value: "mine", label: "Mes invitations", icon: "user" },
//           ]}
//         />
//       </div>

//       {loading ? (
//         <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
//           {Array.from({ length: 6 }).map((_, i) => (
//             <Skeleton key={i} className="h-56 rounded-lg" />
//           ))}
//         </div>
//       ) : tables.length === 0 ? (
//         <EmptyState
//           icon="table"
//           title="Aucune table"
//           className="py-12"
//           action={
//             <Button size="md" icon="plus" onClick={() => setSettingsOpen(true)}>
//               Ajouter des tables
//             </Button>
//           }
//         >
//           Ajoutez vos tables dans les paramètres, puis placez-y vos invités.
//         </EmptyState>
//       ) : view === "plan" ? (
//         <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
//           {tables.map((t) => {
//             const g = byTable.get(t.id) ?? [];
//             const names = g.map(displayName);
//             return (
//               <div key={t.id} className="group relative">
//                 <button
//                   type="button"
//                   onClick={() => setDetail(t.id)}
//                   className="flex w-full cursor-pointer flex-col items-center gap-1.5 rounded-[12px] border border-line bg-card p-3 text-center group-hover:border-accent-300"
//                 >
//                   <RoundTable table={t} guests={g} size={188} />
//                   <span className="ui-trunc w-full text-xs text-muted">{(t.owner_id ? `Pour ${profileById.get(t.owner_id)?.full_name || "…"} · ` : "") + (t.description || (names.length ? `${names.length} invitation${names.length > 1 ? "s" : ""}` : "Table vide"))}</span>
//                 </button>
//                 {/* Au survol : la liste des personnes à cette table */}
//                 <div className="pointer-events-none absolute left-1/2 top-full z-30 mt-1 hidden w-60 -translate-x-1/2 rounded-[10px] border border-line bg-card p-3 text-left shadow-lg md:group-hover:block">
//                   <p className="m-0 text-[13px] font-semibold">{t.name}</p>
//                   {t.description && <p className="m-0 mb-1.5 text-xs text-muted">{t.description}</p>}
//                   {g.length === 0 ? (
//                     <p className="m-0 text-xs text-muted">Aucun invité pour l&apos;instant.</p>
//                   ) : (
//                     <ul className="m-0 mt-1.5 flex max-h-56 list-none flex-col gap-1 overflow-hidden p-0">
//                       {g.slice(0, 12).map((x) => (
//                         <li key={x.id} className="flex items-center gap-2 text-xs">
//                           <span className="ui-trunc flex-1">{displayName(x)}</span>
//                           <span className="tabular-nums text-muted">{x.places} pl.</span>
//                         </li>
//                       ))}
//                       {g.length > 12 && <li className="text-xs text-muted">+ {g.length - 12} autre(s)</li>}
//                     </ul>
//                   )}
//                 </div>
//               </div>
//             );
//           })}
//           {(byTable.get(null)?.length ?? 0) > 0 && (
//             <button
//               type="button"
//               onClick={() => setDetail(null)}
//               className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-[12px] border border-dashed border-line-strong bg-head p-3 text-center hover:border-accent-300"
//             >
//               <span className="text-2xl font-semibold tabular-nums text-warn-ink">{byTable.get(null)!.length}</span>
//               <span className="text-sm font-medium">Sans table</span>
//               <span className="text-xs text-muted">{byTable.get(null)!.reduce((a, i) => a + i.places, 0)} places à placer</span>
//             </button>
//           )}
//         </div>
//       ) : (
//         <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
//           {tables.map((t) => (
//             <TableCard key={t.id} table={t} guests={byTable.get(t.id) ?? []} onAssign={() => setAssignTo(t)} onMove={setMoving} />
//           ))}
//           {(byTable.get(null)?.length ?? 0) > 0 && <TableCard table={null} guests={byTable.get(null) ?? []} onMove={setMoving} />}
//         </div>
//       )}

//       <Drawer open={detail !== undefined} onClose={() => setDetail(undefined)} aria-label="Détail de la table">
//         <DialogHeader title={detail ? tables.find((t) => t.id === detail)?.name ?? "Table" : "Sans table"} onClose={() => setDetail(undefined)} />
//         <div className="flex-1 overflow-y-auto px-5 pb-5 pt-2">
//           {detail !== undefined && (
//             <TableCard
//               table={detail ? tables.find((t) => t.id === detail) ?? null : null}
//               guests={byTable.get(detail ?? null) ?? []}
//               onAssign={() => {
//                 const t = tables.find((x) => x.id === detail);
//                 if (t) setAssignTo(t);
//               }}
//               onMove={setMoving}
//             />
//           )}
//         </div>
//       </Drawer>

//       <Drawer open={settingsOpen} onClose={() => setSettingsOpen(false)} aria-label="Paramètres des tables">
//         <DialogHeader title="Paramètres des tables" description="Ajoutez, renommez, réordonnez ou supprimez des tables." onClose={() => setSettingsOpen(false)} />
//         <div className="flex-1 overflow-y-auto px-5 pb-5 pt-4">
//           <TablesManager />
//         </div>
//       </Drawer>

//       <AssignDialog table={assignTo} onClose={() => setAssignTo(null)} />
//       <MoveDialog guest={moving} onClose={() => setMoving(null)} />
//     </Page>
//   );
// }

// function TableCard({
//   table,
//   guests,
//   onAssign,
//   onMove,
// }: {
//   table: ReceptionTable | null;
//   guests: Invitation[];
//   onAssign?: () => void;
//   onMove: (g: Invitation) => void;
// }) {
//   const { invitations } = useStore();
//   const load = table ? invitations.filter((i) => i.table_id === table.id).reduce((s, i) => s + i.places, 0) : 0;
//   const ratio = table && table.capacity ? (load / table.capacity) * 100 : 0;
//   const nDigital = guests.filter((g) => g.kind === "digital").length;
//   const nPaper = guests.length - nDigital;
//   const color = ratio > 100 ? "var(--bad)" : ratio === 100 ? "var(--warn)" : "var(--accent)";

//   return (
//     <Card className={cn(!table && "border-dashed bg-head")}>
//       <CardHeader
//         title={table ? table.name : "Sans table"}
//         subtitle={
//           <span className="flex flex-wrap items-center gap-x-3">
//             {table?.description && <span className="w-full">{table.description}</span>}
//             <span className="flex items-center gap-1">
//               <KindIcon kind="digital" size={12} /> {nDigital}
//             </span>
//             <span className="flex items-center gap-1">
//               <KindIcon kind="paper" size={12} /> {nPaper}
//             </span>
//           </span>
//         }
//         aside={
//           table ? (
//             <span
//               className={cn(
//                 "rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
//                 ratio > 100 ? "bg-bad-bg text-bad-ink" : ratio === 100 ? "bg-warn-bg text-warn-ink" : "bg-soft text-ink-2",
//               )}
//             >
//               {load} / {table.capacity}
//             </span>
//           ) : undefined
//         }
//       />
//       {table && <Progress value={Math.min(100, ratio)} showValue={false} size="sm" color={color} />}

//       <ul className="m-0 flex max-h-72 list-none flex-col overflow-y-auto p-0">
//         {guests.length === 0 && <li className="py-4 text-center text-[13px] text-muted">Aucun invité</li>}
//         {guests.map((g) => (
//           <li key={g.id} className="group flex items-center gap-2 border-t border-line-soft py-1.5 first:border-t-0">
//             <KindIcon kind={g.kind} size={13} />
//             {g.kind === "digital" && <OpenDot inv={g} />}
//             <span className="ui-trunc flex-1 text-[13px]">{displayName(g)}</span>
//             <span className="text-xs tabular-nums text-muted">{g.places} p.</span>
//             <IconButton icon="sort" label={`Déplacer ${displayName(g)}`} className="opacity-60 group-hover:opacity-100" onClick={() => onMove(g)} />
//           </li>
//         ))}
//       </ul>

//       {table && (
//         <Button variant="ghost" size="md" icon="plus" className="w-full" onClick={onAssign}>
//           Ajouter des invités
//         </Button>
//       )}
//     </Card>
//   );
// }

// /** Déplacer un invité vers une autre table */
// function MoveDialog({ guest, onClose }: { guest: Invitation | null; onClose: () => void }) {
//   const { tables } = useStore();
//   const actions = useInvitationActions();
//   const [v, setV] = useState("");
//   const [busy, setBusy] = useState(false);
//   useEffect(() => setV(guest?.table_id ?? ""), [guest]);
//   return (
//     <Dialog open={!!guest} onClose={onClose} size="sm" aria-label="Déplacer">
//       <DialogHeader title={guest ? `Déplacer ${displayName(guest)}` : "Déplacer"} description={guest ? `${guest.places} place(s)` : undefined} onClose={onClose} />
//       <DialogBody>
//         <Select
//           aria-label="Nouvelle table"
//           value={v}
//           onChange={setV}
//           options={[{ value: "", label: "— Sans table —" }, ...tables.map((t) => ({ value: t.id, label: t.name, meta: `${t.capacity} places` }))]}
//         />
//       </DialogBody>
//       <DialogFooter>
//         <Button variant="secondary" size="md" onClick={onClose}>
//           Annuler
//         </Button>
//         <Button
//           size="md"
//           icon="check"
//           loading={busy}
//           onClick={async () => {
//             if (!guest) return;
//             setBusy(true);
//             await actions.setTable([guest.id], v || null);
//             setBusy(false);
//             onClose();
//           }}
//         >
//           Déplacer
//         </Button>
//       </DialogFooter>
//     </Dialog>
//   );
// }

// function AssignDialog({ table, onClose }: { table: ReceptionTable | null; onClose: () => void }) {
//   const { invitations, tableById } = useStore();
//   const actions = useInvitationActions();
//   const [q, setQ] = useState("");
//   const [showAll, setShowAll] = useState(false);
//   const [sel, setSel] = useState<Set<string>>(new Set());
//   const [busy, setBusy] = useState(false);

//   const list = useMemo(() => {
//     if (!table) return [];
//     const needle = norm(q);
//     return invitations
//       .filter((i) => i.table_id !== table.id && (showAll || !i.table_id))
//       .filter((i) => !needle || norm(`${displayName(i)} ${i.code}`).includes(needle))
//       .sort((a, b) => displayName(a).localeCompare(displayName(b), "fr"));
//   }, [invitations, table, q, showAll]);

//   const selPlaces = invitations.filter((i) => sel.has(i.id)).reduce((s, i) => s + i.places, 0);
//   const close = () => {
//     setSel(new Set());
//     setQ("");
//     onClose();
//   };

//   return (
//     <Dialog open={!!table} onClose={close} size="lg" aria-label="Ajouter des invités">
//       <DialogHeader title={`Ajouter à « ${table?.name ?? ""} »`} description="Invitations numériques ou papier à placer à cette table." onClose={close} />
//       <DialogBody className="max-h-[62vh] overflow-y-auto">
//         <InputGroup icon="search" placeholder="Rechercher…" aria-label="Rechercher" value={q} onChange={(e) => setQ(e.target.value)} />
//         <Checkbox label="Afficher aussi les invités déjà placés ailleurs" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} />
//         <ul className="m-0 flex list-none flex-col overflow-hidden rounded-[10px] border border-line p-0">
//           {list.length === 0 && <li className="p-6 text-center text-[13px] text-muted">Aucune invitation disponible</li>}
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
//                 {i.table_id && <span className="text-xs text-muted">{tableById.get(i.table_id)?.name}</span>}
//                 <span className="text-xs tabular-nums text-muted">{i.places} p.</span>
//               </label>
//             </li>
//           ))}
//         </ul>
//       </DialogBody>
//       <DialogFooter className="items-center">
//         <span className="mr-auto text-[13px] text-muted">
//           {sel.size} sélectionnée(s) · {selPlaces} place(s)
//         </span>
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
//           Placer à cette table
//         </Button>
//       </DialogFooter>
//     </Dialog>
//   );
// }
// src/app/admin/tables/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Button,
  Card,
  CardHeader,
  Checkbox,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  Drawer,
  EmptyState,
  IconButton,
  InputGroup,
  Progress,
  Segmented,
  Select,
  Skeleton,
  StatLine,
  norm,
} from "@/components/my-ui";
import { cn } from "@/components/my-ui/lib/utils";
import { Gate, Page, PageHeader } from "@/components/admin/Gate";
import { RoundTable } from "@/components/tables/RoundTable";
import { TablesManager } from "@/components/tables/TablesManager";
import { KindIcon, OpenDot } from "@/components/invitations/bits";
import { useInvitationActions } from "@/components/invitations/useInvitationActions";
import { useStore } from "@/lib/store";
import type { Invitation, InvitationKind, ReceptionTable } from "@/lib/types";
import { displayName } from "@/lib/utils";

export default function TablesRoute() {
  return (
    <Gate need="manage">
      <TablesPage />
    </Gate>
  );
}

/**
 * Droits sur cette page :
 * - admin : configure / ajoute les tables, déplace n'importe quel invité vers n'importe quelle table
 * - autres : ne configurent rien ; ne déplacent que LEURS invités, vers leurs tables ou les tables partagées
 */
function usePerms() {
  const { me } = useStore();
  const isAdmin = me?.role === "admin";
  return {
    me,
    isAdmin,
    /** Table utilisable : partagée (sans propriétaire) ou à soi. L'admin peut tout utiliser. */
    canUseTable: (t: ReceptionTable) => isAdmin || !t.owner_id || t.owner_id === me?.id,
    /** Invité modifiable : celui qu'on a créé. L'admin peut tout modifier. */
    canMoveGuest: (g: Invitation) => isAdmin || g.created_by === me?.id,
  };
}

function TablesPage() {
  const { tables, invitations, loading, profileById } = useStore();
  const { me, isAdmin, canUseTable, canMoveGuest } = usePerms();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [assignTo, setAssignTo] = useState<ReceptionTable | null>(null);
  const [moving, setMoving] = useState<Invitation | null>(null);
  const [kindF, setKindF] = useState<InvitationKind | "all">("all");
  // Par défaut : l'admin voit tout, les autres voient leurs invitations
  const [mineChoice, setMineChoice] = useState<"all" | "mine" | null>(null);
  const mineOnly = mineChoice ?? (isAdmin ? "all" : "mine");
  const [view, setView] = useState<"plan" | "list">("plan");
  const [detail, setDetail] = useState<string | null | undefined>(undefined); // undefined = fermé, null = sans table

  const shown = useMemo(
    () =>
      invitations.filter(
        (i) => (kindF === "all" || i.kind === kindF) && (mineOnly === "all" || i.created_by === me?.id),
      ),
    [invitations, kindF, mineOnly, me],
  );
  const byTable = useMemo(() => {
    const m = new Map<string | null, Invitation[]>();
    shown.forEach((i) => {
      const k = i.table_id ?? null;
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(i);
    });
    m.forEach((l) => l.sort((a, b) => displayName(a).localeCompare(displayName(b), "fr")));
    return m;
  }, [shown]);

  // Les tables occupées tiennent compte de tous les invités (la capacité est partagée)
  const capacity = tables.reduce((s, t) => s + t.capacity, 0);
  const seated = invitations.filter((i) => i.table_id).reduce((s, i) => s + i.places, 0);
  // « Sans table » : toutes les invitations pour l'admin, uniquement les siennes pour les autres
  const unseated = invitations.filter((i) => !i.table_id && (isAdmin || i.created_by === me?.id));

  return (
    <Page>
      <PageHeader
        title="Tables"
        subtitle={
          isAdmin
            ? "Liens numériques et invitations papier peuvent partager la même table."
            : "Placez vos invités sur vos tables ou sur les tables partagées."
        }
        actions={
          isAdmin ? (
            <>
              <Button variant="secondary" size="md" icon="sliders" onClick={() => setSettingsOpen(true)}>
                Paramètres des tables
              </Button>
              <Button size="md" icon="plus" onClick={() => setSettingsOpen(true)}>
                Nouvelle table
              </Button>
            </>
          ) : undefined
        }
      />

      <StatLine
        items={[
          { icon: "table", value: tables.length, label: "Tables" },
          { value: `${seated}${capacity ? ` / ${capacity}` : ""}`, label: "Places occupées", tone: seated > capacity ? "bad" : undefined },
          { value: unseated.length, label: "Sans table", tone: unseated.length ? "warn" : "ok" },
        ]}
      />

      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          label="Type d'invités"
          value={kindF}
          onChange={setKindF}
          items={[
            { value: "all", label: "Tous les invités", icon: "users" },
            { value: "digital", label: "Numériques", icon: "link" },
            { value: "paper", label: "Papier", icon: "file" },
          ]}
        />
        <Segmented
          label="Affichage"
          value={view}
          onChange={setView}
          items={[
            { value: "plan", label: "Plan", icon: "table" },
            { value: "list", label: "Liste", icon: "list" },
          ]}
        />
        <Segmented
          label="Créateur"
          value={mineOnly}
          onChange={setMineChoice}
          items={[
            { value: "all", label: "Toutes" },
            { value: "mine", label: "Mes invitations", icon: "user" },
          ]}
        />
      </div>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-56 rounded-lg" />
          ))}
        </div>
      ) : tables.length === 0 ? (
        <EmptyState
          icon="table"
          title="Aucune table"
          className="py-12"
          action={
            isAdmin ? (
              <Button size="md" icon="plus" onClick={() => setSettingsOpen(true)}>
                Ajouter des tables
              </Button>
            ) : undefined
          }
        >
          {isAdmin
            ? "Ajoutez vos tables dans les paramètres, puis placez-y vos invités."
            : "Aucune table n'est disponible pour le moment. L'administrateur doit en ajouter."}
        </EmptyState>
      ) : view === "plan" ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {tables.map((t) => {
            const g = byTable.get(t.id) ?? [];
            const names = g.map(displayName);
            return (
              <div key={t.id} className="group relative">
                <button
                  type="button"
                  onClick={() => setDetail(t.id)}
                  className="flex w-full cursor-pointer flex-col items-center gap-1.5 rounded-[12px] border border-line bg-card p-3 text-center group-hover:border-accent-300"
                >
                  <RoundTable table={t} guests={g} size={188} />
                  <span className="ui-trunc w-full text-xs text-muted">{(t.owner_id ? `Pour ${profileById.get(t.owner_id)?.full_name || "…"} · ` : "") + (t.description || (names.length ? `${names.length} invitation${names.length > 1 ? "s" : ""}` : "Table vide"))}</span>
                </button>
                {/* Au survol : la liste des personnes à cette table */}
                <div className="pointer-events-none absolute left-1/2 top-full z-30 mt-1 hidden w-60 -translate-x-1/2 rounded-[10px] border border-line bg-card p-3 text-left shadow-lg md:group-hover:block">
                  <p className="m-0 text-[13px] font-semibold">{t.name}</p>
                  {t.description && <p className="m-0 mb-1.5 text-xs text-muted">{t.description}</p>}
                  {g.length === 0 ? (
                    <p className="m-0 text-xs text-muted">Aucun invité pour l&apos;instant.</p>
                  ) : (
                    <ul className="m-0 mt-1.5 flex max-h-56 list-none flex-col gap-1 overflow-hidden p-0">
                      {g.slice(0, 12).map((x) => (
                        <li key={x.id} className="flex items-center gap-2 text-xs">
                          <span className="ui-trunc flex-1">{displayName(x)}</span>
                          <span className="tabular-nums text-muted">{x.places} pl.</span>
                        </li>
                      ))}
                      {g.length > 12 && <li className="text-xs text-muted">+ {g.length - 12} autre(s)</li>}
                    </ul>
                  )}
                </div>
              </div>
            );
          })}
          {(byTable.get(null)?.length ?? 0) > 0 && (
            <button
              type="button"
              onClick={() => setDetail(null)}
              className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-[12px] border border-dashed border-line-strong bg-head p-3 text-center hover:border-accent-300"
            >
              <span className="text-2xl font-semibold tabular-nums text-warn-ink">{byTable.get(null)!.length}</span>
              <span className="text-sm font-medium">Sans table</span>
              <span className="text-xs text-muted">{byTable.get(null)!.reduce((a, i) => a + i.places, 0)} places à placer</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {tables.map((t) => (
            <TableCard
              key={t.id}
              table={t}
              guests={byTable.get(t.id) ?? []}
              onAssign={canUseTable(t) ? () => setAssignTo(t) : undefined}
              onMove={setMoving}
              canMove={canMoveGuest}
            />
          ))}
          {(byTable.get(null)?.length ?? 0) > 0 && <TableCard table={null} guests={byTable.get(null) ?? []} onMove={setMoving} canMove={canMoveGuest} />}
        </div>
      )}

      <Drawer open={detail !== undefined} onClose={() => setDetail(undefined)} aria-label="Détail de la table">
        <DialogHeader title={detail ? tables.find((t) => t.id === detail)?.name ?? "Table" : "Sans table"} onClose={() => setDetail(undefined)} />
        <div className="flex-1 overflow-y-auto px-5 pb-5 pt-2">
          {detail !== undefined && (
            <TableCard
              table={detail ? tables.find((t) => t.id === detail) ?? null : null}
              guests={byTable.get(detail ?? null) ?? []}
              onAssign={
                detail
                  ? () => {
                      const t = tables.find((x) => x.id === detail);
                      if (t && canUseTable(t)) setAssignTo(t);
                    }
                  : undefined
              }
              onMove={setMoving}
              canMove={canMoveGuest}
            />
          )}
        </div>
      </Drawer>

      {/* Configuration des tables : réservée à l'admin */}
      {isAdmin && (
        <Drawer open={settingsOpen} onClose={() => setSettingsOpen(false)} aria-label="Paramètres des tables">
          <DialogHeader title="Paramètres des tables" description="Ajoutez, renommez, réordonnez ou supprimez des tables." onClose={() => setSettingsOpen(false)} />
          <div className="flex-1 overflow-y-auto px-5 pb-5 pt-4">
            <TablesManager />
          </div>
        </Drawer>
      )}

      <AssignDialog table={assignTo} onClose={() => setAssignTo(null)} />
      <MoveDialog guest={moving} onClose={() => setMoving(null)} />
    </Page>
  );
}

function TableCard({
  table,
  guests,
  onAssign,
  onMove,
  canMove,
}: {
  table: ReceptionTable | null;
  guests: Invitation[];
  onAssign?: () => void;
  onMove: (g: Invitation) => void;
  canMove: (g: Invitation) => boolean;
}) {
  const { invitations } = useStore();
  const load = table ? invitations.filter((i) => i.table_id === table.id).reduce((s, i) => s + i.places, 0) : 0;
  const ratio = table && table.capacity ? (load / table.capacity) * 100 : 0;
  const nDigital = guests.filter((g) => g.kind === "digital").length;
  const nPaper = guests.length - nDigital;
  const color = ratio > 100 ? "var(--bad)" : ratio === 100 ? "var(--warn)" : "var(--accent)";

  return (
    <Card className={cn(!table && "border-dashed bg-head")}>
      <CardHeader
        title={table ? table.name : "Sans table"}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-3">
            {table?.description && <span className="w-full">{table.description}</span>}
            <span className="flex items-center gap-1">
              <KindIcon kind="digital" size={12} /> {nDigital}
            </span>
            <span className="flex items-center gap-1">
              <KindIcon kind="paper" size={12} /> {nPaper}
            </span>
          </span>
        }
        aside={
          table ? (
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
                ratio > 100 ? "bg-bad-bg text-bad-ink" : ratio === 100 ? "bg-warn-bg text-warn-ink" : "bg-soft text-ink-2",
              )}
            >
              {load} / {table.capacity}
            </span>
          ) : undefined
        }
      />
      {table && <Progress value={Math.min(100, ratio)} showValue={false} size="sm" color={color} />}

      <ul className="m-0 flex max-h-72 list-none flex-col overflow-y-auto p-0">
        {guests.length === 0 && <li className="py-4 text-center text-[13px] text-muted">Aucun invité</li>}
        {guests.map((g) => (
          <li key={g.id} className="group flex items-center gap-2 border-t border-line-soft py-1.5 first:border-t-0">
            <KindIcon kind={g.kind} size={13} />
            {g.kind === "digital" && <OpenDot inv={g} />}
            <span className="ui-trunc flex-1 text-[13px]">{displayName(g)}</span>
            <span className="text-xs tabular-nums text-muted">{g.places} p.</span>
            {canMove(g) && (
              <IconButton icon="sort" label={`Déplacer ${displayName(g)}`} className="opacity-60 group-hover:opacity-100" onClick={() => onMove(g)} />
            )}
          </li>
        ))}
      </ul>

      {table && onAssign && (
        <Button variant="ghost" size="md" icon="plus" className="w-full" onClick={onAssign}>
          Ajouter des invités
        </Button>
      )}
    </Card>
  );
}

/** Déplacer un invité vers une autre table (ses tables + les tables partagées ; tout pour l'admin) */
function MoveDialog({ guest, onClose }: { guest: Invitation | null; onClose: () => void }) {
  const { tables } = useStore();
  const { canUseTable, canMoveGuest } = usePerms();
  const actions = useInvitationActions();
  const [v, setV] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => setV(guest?.table_id ?? ""), [guest]);

  const usable = tables.filter(canUseTable);
  // Si l'invité est déjà sur une table non autorisée, on l'affiche quand même pour que le Select reste cohérent
  const current = guest?.table_id ? tables.find((t) => t.id === guest.table_id) : undefined;
  const options = [
    { value: "", label: "— Sans table —" },
    ...(current && !usable.some((t) => t.id === current.id) ? [current] : usable).map((t) => ({ value: t.id, label: t.name, meta: `${t.capacity} places` })),
    ...usable.filter((t) => t.id !== current?.id || usable.some((u) => u.id === current.id)).filter((t) => !(current && !usable.some((u) => u.id === current.id) && false)).map(() => null as never).slice(0, 0),
  ];
  const finalOptions = [
    { value: "", label: "— Sans table —" },
    ...usable.map((t) => ({ value: t.id, label: t.name, meta: `${t.capacity} places` })),
  ];
  void options;

  return (
    <Dialog open={!!guest} onClose={onClose} size="sm" aria-label="Déplacer">
      <DialogHeader title={guest ? `Déplacer ${displayName(guest)}` : "Déplacer"} description={guest ? `${guest.places} place(s)` : undefined} onClose={onClose} />
      <DialogBody>
        <Select aria-label="Nouvelle table" value={v} onChange={setV} options={finalOptions} />
      </DialogBody>
      <DialogFooter>
        <Button variant="secondary" size="md" onClick={onClose}>
          Annuler
        </Button>
        <Button
          size="md"
          icon="check"
          loading={busy}
          onClick={async () => {
            if (!guest || !canMoveGuest(guest)) return;
            const target = v ? tables.find((t) => t.id === v) : null;
            if (target && !canUseTable(target)) return;
            setBusy(true);
            await actions.setTable([guest.id], v || null);
            setBusy(false);
            onClose();
          }}
        >
          Déplacer
        </Button>
      </DialogFooter>
    </Dialog>
  );
}

function AssignDialog({ table, onClose }: { table: ReceptionTable | null; onClose: () => void }) {
  const { invitations, tableById } = useStore();
  const { canUseTable, canMoveGuest } = usePerms();
  const actions = useInvitationActions();
  const [q, setQ] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  const list = useMemo(() => {
    if (!table || !canUseTable(table)) return [];
    const needle = norm(q);
    return invitations
      .filter(canMoveGuest) // un utilisateur ne place que ses propres invités
      .filter((i) => i.table_id !== table.id && (showAll || !i.table_id))
      .filter((i) => !needle || norm(`${displayName(i)} ${i.code}`).includes(needle))
      .sort((a, b) => displayName(a).localeCompare(displayName(b), "fr"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invitations, table, q, showAll]);

  const selPlaces = invitations.filter((i) => sel.has(i.id)).reduce((s, i) => s + i.places, 0);
  const close = () => {
    setSel(new Set());
    setQ("");
    onClose();
  };

  return (
    <Dialog open={!!table} onClose={close} size="lg" aria-label="Ajouter des invités">
      <DialogHeader title={`Ajouter à « ${table?.name ?? ""} »`} description="Invitations numériques ou papier à placer à cette table." onClose={close} />
      <DialogBody className="max-h-[62vh] overflow-y-auto">
        <InputGroup icon="search" placeholder="Rechercher…" aria-label="Rechercher" value={q} onChange={(e) => setQ(e.target.value)} />
        <Checkbox label="Afficher aussi les invités déjà placés ailleurs" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} />
        <ul className="m-0 flex list-none flex-col overflow-hidden rounded-[10px] border border-line p-0">
          {list.length === 0 && <li className="p-6 text-center text-[13px] text-muted">Aucune invitation disponible</li>}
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
                {i.table_id && <span className="text-xs text-muted">{tableById.get(i.table_id)?.name}</span>}
                <span className="text-xs tabular-nums text-muted">{i.places} p.</span>
              </label>
            </li>
          ))}
        </ul>
      </DialogBody>
      <DialogFooter className="items-center">
        <span className="mr-auto text-[13px] text-muted">
          {sel.size} sélectionnée(s) · {selPlaces} place(s)
        </span>
        <Button variant="secondary" size="md" onClick={close}>
          Annuler
        </Button>
        <Button
          size="md"
          icon="check"
          disabled={!sel.size}
          loading={busy}
          onClick={async () => {
            if (!table || !canUseTable(table)) return;
            setBusy(true);
            await actions.setTable([...sel], table.id);
            setBusy(false);
            close();
          }}
        >
          Placer à cette table
        </Button>
      </DialogFooter>
    </Dialog>
  );
}