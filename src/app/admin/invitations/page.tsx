

// // // // // src/app/admin/invitations/page.tsx
// // // // "use client";

// // // // import { Suspense, useEffect, useMemo, useState } from "react";
// // // // import { useSearchParams } from "next/navigation";
// // // // import {
// // // //   Avatar,
// // // //   Badge,
// // // //   Button,
// // // //   DataTable,
// // // //   Dialog,
// // // //   DialogBody,
// // // //   DialogFooter,
// // // //   DialogHeader,
// // // //   DropdownMenu,
// // // //   EmptyState,
// // // //   Field,
// // // //   Icon,
// // // //   IconButton,
// // // //   InputGroup,
// // // //   MenuItem,
// // // //   MenuSeparator,
// // // //   Segmented,
// // // //   Select,
// // // //   StatLine,
// // // //   TableLoading,
// // // //   Tabs,
// // // //   initials,
// // // //   norm,
// // // //   useConfirm,
// // // //   useNotify,
// // // //   type Column,
// // // // } from "@/components/my-ui";
// // // // import { Gate, Page, PageHeader } from "@/components/admin/Gate";
// // // // import { ByTableView } from "@/components/invitations/ByTableView";
// // // // import { InvitationForm } from "@/components/invitations/InvitationForm";
// // // // import { CATEGORY_LABEL, CodeChip, KindBadge, KindIcon, OpenDot, WhatsAppButton, WhatsAppIcon } from "@/components/invitations/bits";
// // // // import { useInvitationActions } from "@/components/invitations/useInvitationActions";
// // // // import { useStore } from "@/lib/store";
// // // // import type { Invitation, InvitationKind } from "@/lib/types";
// // // // import { displayName, downloadCsv, fmtDateTime, inviteUrl, timeAgo } from "@/lib/utils";

// // // // type Tab = InvitationKind | "all" | "tables";
// // // // type Scope = "all" | "mine";
// // // // type Status = "all" | "unsent" | "sent" | "opened" | "delivered" | "undelivered" | "present";

// // // // export default function InvitationsRoute() {
// // // //   return (
// // // //     <Gate need="manage">
// // // //       <Suspense>
// // // //         <InvitationsPage />
// // // //       </Suspense>
// // // //     </Gate>
// // // //   );
// // // // }

// // // // function InvitationsPage() {
// // // //   const params = useSearchParams();
// // // //   const { invitations, tables, tableById, profiles, profileById, me, loading, deleteInvitations } = useStore();
// // // //   const actions = useInvitationActions();
// // // //   const toast = useNotify();
// // // //   const { confirm, dialog } = useConfirm();

// // // //   // Par défaut : « Mes invitations » (sauf si l'URL demande autre chose)
// // // //   const [tab, setTab] = useState<Tab>((params.get("kind") as Tab) || "digital");
// // // //   const [scope, setScope] = useState<Scope>(params.get("scope") === "all" || params.get("creator") ? "all" : "mine");
// // // //   const [creator, setCreator] = useState<string>(params.get("creator") || "all");
// // // //   const [tableF, setTableF] = useState<string>(params.get("table") || "all");
// // // //   const [statusF, setStatusF] = useState<Status>("all");
// // // //   const [catF, setCatF] = useState<string>("all");
// // // //   const [q, setQ] = useState("");
// // // //   const [formOpen, setFormOpen] = useState(false);
// // // //   const [editing, setEditing] = useState<Invitation | null>(null);
// // // //   const [assignIds, setAssignIds] = useState<string[] | null>(null);

// // // //   const changeScope = (v: Scope) => {
// // // //     setScope(v);
// // // //     setCreator("all");
// // // //   };

// // // //   // Seul le créateur (ou un admin) peut modifier / supprimer / envoyer une invitation
// // // //   const isAdmin = me?.role === "admin";
// // // //   const canEdit = (i: Invitation) => isAdmin || (!!me && i.created_by === me.id);

// // // //   // Périmètre : toutes / les miennes / celles d'une personne
// // // //   const scoped = useMemo(() => {
// // // //     if (scope === "mine") return invitations.filter((i) => i.created_by === me?.id);
// // // //     if (creator === "none") return invitations.filter((i) => !i.created_by);
// // // //     if (creator !== "all") return invitations.filter((i) => i.created_by === creator);
// // // //     return invitations;
// // // //   }, [invitations, scope, creator, me]);

// // // //   const counts = useMemo(
// // // //     () => ({
// // // //       digital: scoped.filter((i) => i.kind === "digital").length,
// // // //       paper: scoped.filter((i) => i.kind === "paper").length,
// // // //       all: scoped.length,
// // // //       mine: invitations.filter((i) => i.created_by === me?.id).length,
// // // //     }),
// // // //     [scoped, invitations, me],
// // // //   );

// // // //   const rows = useMemo(() => {
// // // //     const needle = norm(q.trim());
// // // //     return scoped.filter((i) => {
// // // //       if (tab !== "all" && i.kind !== tab) return false;
// // // //       if (tableF === "none" && i.table_id) return false;
// // // //       if (tableF !== "all" && tableF !== "none" && i.table_id !== tableF) return false;
// // // //       if (catF !== "all" && i.category !== catF) return false;
// // // //       if (statusF === "unsent" && !(i.kind === "digital" && !i.sent_at && i.open_count === 0)) return false;
// // // //       // « Envoyé » vaut aussi pour une carte papier envoyée en numérique via WhatsApp
// // // //       if (statusF === "sent" && !(!!i.sent_at && i.open_count === 0)) return false;
// // // //       if (statusF === "opened" && !(i.open_count > 0)) return false;
// // // //       if (statusF === "delivered" && !(i.kind === "paper" && !!i.delivered_at)) return false;
// // // //       if (statusF === "undelivered" && !(i.kind === "paper" && !i.delivered_at)) return false;
// // // //       if (statusF === "present" && !i.checked_in_at) return false;
// // // //       if (needle) {
// // // //         const hay = norm(`${displayName(i)} ${i.code} ${i.table_id ? tableById.get(i.table_id)?.name ?? "" : ""}`);
// // // //         if (!hay.includes(needle)) return false;
// // // //       }
// // // //       return true;
// // // //     });
// // // //   }, [scoped, tab, tableF, catF, statusF, q, tableById]);

// // // //   const scopedPlaces = scoped.reduce((s, i) => s + i.places, 0);

// // // //   const statusOptions = [
// // // //     { value: "all", label: "Tous" },
// // // //     ...(tab !== "paper" ? [{ value: "unsent", label: "Non envoyé", dot: "var(--line-strong)" }] : []),
// // // //     { value: "sent", label: "Envoyé, non ouvert", dot: "var(--warn)" },
// // // //     { value: "opened", label: "Ouvert", dot: "var(--ok)" },
// // // //     ...(tab !== "digital"
// // // //       ? [
// // // //           { value: "delivered", label: "Carte remise", dot: "var(--ok)" },
// // // //           { value: "undelivered", label: "Carte à remettre", dot: "var(--warn)" },
// // // //         ]
// // // //       : []),
// // // //     { value: "present", label: "Présent le jour J" },
// // // //   ];

// // // //   const creatorOptions = [
// // // //     { value: "all", label: "Tout le monde" },
// // // //     ...profiles.map((p) => ({
// // // //       value: p.id,
// // // //       label: p.id === me?.id ? `${p.full_name || p.email} (moi)` : p.full_name || p.email,
// // // //       avatar: initials(p.full_name || p.email),
// // // //       meta: String(invitations.filter((i) => i.created_by === p.id).length),
// // // //     })),
// // // //     { value: "none", label: "Sans créateur" },
// // // //   ];

// // // //   const filtersOn = tableF !== "all" || statusF !== "all" || catF !== "all" || creator !== "all" || q !== "";

// // // //   const openCreate = () => {
// // // //     setEditing(null);
// // // //     setFormOpen(true);
// // // //   };
// // // //   const openEdit = (inv: Invitation) => {
// // // //     if (!canEdit(inv)) {
// // // //       actions.preview(inv);
// // // //       return;
// // // //     }
// // // //     setEditing(inv);
// // // //     setFormOpen(true);
// // // //   };

// // // //   async function remove(list: Invitation[], clear?: () => void) {
// // // //     const own = list.filter(canEdit);
// // // //     if (own.length === 0) {
// // // //       toast.error("Suppression impossible", { description: "Vous ne pouvez supprimer que vos propres invitations." });
// // // //       return;
// // // //     }
// // // //     const ok = await confirm({
// // // //       title: own.length > 1 ? `Supprimer ${own.length} invitations ?` : `Supprimer « ${displayName(own[0])} » ?`,
// // // //       description: "Les codes associés ne fonctionneront plus. Action définitive.",
// // // //       confirmLabel: "Supprimer",
// // // //       tone: "danger",
// // // //     });
// // // //     if (!ok) return;
// // // //     try {
// // // //       await deleteInvitations(own.map((r) => r.id));
// // // //       clear?.();
// // // //       toast.success(own.length > 1 ? `${own.length} invitations supprimées` : "Invitation supprimée");
// // // //     } catch (e) {
// // // //       toast.error("Suppression impossible", { description: (e as Error).message });
// // // //     }
// // // //   }

// // // //   function exportCsv(list: Invitation[]) {
// // // //     downloadCsv(`invitations-${new Date().toISOString().slice(0, 10)}.csv`, [
// // // //       ["Nom", "Catégorie", "Type", "Code", "Places", "Table", "Téléphone", "Lien", "Créée par", "Envoyé", "Ouvertures", "Dernière ouverture", "Remise", "Présent", "Notes"],
// // // //       ...list.map((i) => [
// // // //         displayName(i),
// // // //         CATEGORY_LABEL[i.category],
// // // //         i.kind === "digital" ? "Numérique" : "Papier",
// // // //         i.code,
// // // //         i.places,
// // // //         i.table_id ? tableById.get(i.table_id)?.name ?? "" : "",
// // // //         i.phone ?? "",
// // // //         inviteUrl(i),
// // // //         i.created_by ? profileById.get(i.created_by)?.full_name ?? "" : "",
// // // //         fmtDateTime(i.sent_at),
// // // //         i.open_count,
// // // //         fmtDateTime(i.last_opened_at),
// // // //         fmtDateTime(i.delivered_at),
// // // //         fmtDateTime(i.checked_in_at),
// // // //         i.notes ?? "",
// // // //       ]),
// // // //     ]);
// // // //   }

// // // //   const byId = (ids: Array<string | number>) => invitations.filter((i) => ids.includes(i.id));
// // // //   /** Dans une sélection, seulement celles que je peux modifier */
// // // //   const editableOf = (ids: Array<string | number>) => byId(ids).filter(canEdit);

// // // //   const statusCell = (inv: Invitation) => {
// // // //     if (inv.kind === "paper")
// // // //       return (
// // // //         <span className="flex min-w-0 flex-col items-start gap-0.5">
// // // //           {inv.delivered_at ? (
// // // //             <Badge tone="ok" size="sm" dot>
// // // //               Remise
// // // //             </Badge>
// // // //           ) : (
// // // //             <Badge tone="warn" size="sm" dot>
// // // //               À remettre
// // // //             </Badge>
// // // //           )}
// // // //           {inv.open_count > 0 ? (
// // // //             <span className="ui-trunc text-xs text-ok-ink" data-tip={`Dernière ouverture : ${fmtDateTime(inv.last_opened_at)}`}>
// // // //               Lien ouvert{inv.open_count > 1 ? ` · ${inv.open_count}×` : ""}
// // // //             </span>
// // // //           ) : inv.sent_at ? (
// // // //             <span className="ui-trunc text-xs text-muted">WhatsApp · {timeAgo(inv.sent_at)}</span>
// // // //           ) : null}
// // // //         </span>
// // // //       );
// // // //     if (inv.open_count > 0)
// // // //       return (
// // // //         <span className="flex min-w-0 flex-col" data-tip={`Dernière ouverture : ${fmtDateTime(inv.last_opened_at)}`}>
// // // //           <span className="text-[13px] font-medium text-ok-ink">Ouvert{inv.open_count > 1 ? ` · ${inv.open_count}×` : ""}</span>
// // // //           <span className="ui-trunc text-xs text-muted">{timeAgo(inv.last_opened_at)}</span>
// // // //         </span>
// // // //       );
// // // //     if (inv.sent_at)
// // // //       return (
// // // //         <span className="flex min-w-0 flex-col">
// // // //           <span className="text-[13px] font-medium text-warn-ink">Envoyé</span>
// // // //           <span className="ui-trunc text-xs text-muted">{timeAgo(inv.sent_at)}</span>
// // // //         </span>
// // // //       );
// // // //     return <span className="text-[13px] text-muted">Non envoyé</span>;
// // // //   };

// // // //   // NB : on masque les colonnes secondaires avec `hide` (appliqué à l'en-tête ET aux cellules).
// // // //   // Largeurs : la colonne « Invité » avait une largeur libre et absorbait tout l'espace ;
// // // //   // elle est maintenant bornée et les autres colonnes ont une largeur fixe.
// // // //   const columns: Column<Invitation>[] = [
// // // //     {
// // // //       key: "name",
// // // //       header: "Invité",
// // // //       mobile: "title",
// // // //       width: "240px",
// // // //       sort: (r) => norm(displayName(r)),
// // // //       cell: (r) => (
// // // //         <div className="flex min-w-0 max-w-full items-center gap-2.5">
// // // //           {r.kind === "digital" ? <OpenDot inv={r} /> : <KindIcon kind="paper" size={13} />}
// // // //           <div className="flex min-w-0 flex-col">
// // // //             <button
// // // //               type="button"
// // // //               onClick={() => openEdit(r)}
// // // //               className="ui-trunc max-w-full cursor-pointer border-0 bg-transparent p-0 text-left text-sm font-medium text-ink hover:text-accent-700"
// // // //             >
// // // //               {displayName(r)}
// // // //             </button>
// // // //             <span className="ui-dt-desktop ui-trunc text-xs text-muted">
// // // //               {CATEGORY_LABEL[r.category]} · {r.places} pl.
// // // //               {r.checked_in_at ? " · présent" : ""}
// // // //             </span>
// // // //             <span className="ui-dt-mobile ui-trunc items-center gap-1.5 text-xs text-muted">
// // // //               <span>{r.places} pl.</span>
// // // //               {r.table_id && <span className="text-accent-700">· {tableById.get(r.table_id)?.name}</span>}
// // // //               {r.checked_in_at && <span className="text-ok-ink">· présent</span>}
// // // //             </span>
// // // //           </div>
// // // //         </div>
// // // //       ),
// // // //     },
// // // //     {
// // // //       key: "status",
// // // //       header: "Statut",
// // // //       width: "150px",
// // // //       hide: "md",
// // // //       sort: (r) => (r.kind === "paper" ? (r.delivered_at ? 1 : 0) : r.open_count > 0 ? 2 + r.open_count : r.sent_at ? 1 : 0),
// // // //       cell: statusCell,
// // // //     },
// // // //     {
// // // //       key: "code",
// // // //       header: "Code",
// // // //       hide: "md",
// // // //       width: "100px",
// // // //       sort: (r) => r.code,
// // // //       cell: (r) => (
// // // //         <button type="button" onClick={() => actions.copyCode(r)} data-tip="Copier le code" className="cursor-pointer border-0 bg-transparent p-0">
// // // //           <CodeChip code={r.code} />
// // // //         </button>
// // // //       ),
// // // //     },
// // // //     ...(tab === "all"
// // // //       ? [{ key: "kind", header: "Type", width: "120px", hide: "md" as const, sort: (r: Invitation) => r.kind, cell: (r: Invitation) => <KindBadge kind={r.kind} /> }]
// // // //       : []),
// // // //     {
// // // //       key: "table",
// // // //       header: "Table",
// // // //       hide: "md",
// // // //       width: "180px",
// // // //       sort: (r) => (r.table_id ? norm(tableById.get(r.table_id)?.name ?? "") : "~"),
// // // //       cell: (r) =>
// // // //         canEdit(r) ? (
// // // //           <Select
// // // //             variant="sm"
// // // //             aria-label={`Table de ${displayName(r)}`}
// // // //             value={r.table_id ?? ""}
// // // //             placeholder="Sans table"
// // // //             onChange={(v) => actions.setTable([r.id], v || null)}
// // // //             options={[{ value: "", label: "— Sans table —" }, ...tables.map((t) => ({ value: t.id, label: t.name }))]}
// // // //           />
// // // //         ) : (
// // // //           <span className="ui-trunc text-[13px] text-muted">{r.table_id ? tableById.get(r.table_id)?.name ?? "—" : "Sans table"}</span>
// // // //         ),
// // // //     },
// // // //     {
// // // //       key: "creator",
// // // //       header: "Créée par",
// // // //       width: "160px",
// // // //       hide: "lg",
// // // //       sort: (r) => norm(r.created_by ? profileById.get(r.created_by)?.full_name ?? "" : "~"),
// // // //       cell: (r) => {
// // // //         const p = r.created_by ? profileById.get(r.created_by) : null;
// // // //         if (!p) return <span className="text-xs text-faint">—</span>;
// // // //         const n = p.full_name || p.email;
// // // //         return (
// // // //           <span className="flex min-w-0 items-center gap-2">
// // // //             <Avatar initials={initials(n)} size="xs" tone={p.id === me?.id ? "accent" : "gray"} />
// // // //             <span className="ui-trunc text-[13px]">{p.id === me?.id ? "Moi" : n}</span>
// // // //           </span>
// // // //         );
// // // //       },
// // // //     },
// // // //     {
// // // //       key: "actions",
// // // //       header: "",
// // // //       width: "150px",
// // // //       align: "right",
// // // //       mobile: "aside",
// // // //       cell: (r) => {
// // // //         const own = canEdit(r);
// // // //         return (
// // // //           <div className="flex items-center justify-end gap-1">
// // // //             {/* WhatsApp : numérique ET papier (une carte papier peut aussi être envoyée en numérique) */}
// // // //             {own && <WhatsAppButton size={30} onClick={() => actions.sendWhatsApp(r)} />}
// // // //             {own && r.kind === "paper" && <IconButton icon="print" label="Imprimer la carte" onClick={() => actions.print([r.id])} />}
// // // //             {own && (
// // // //               <span className="ui-dt-desktop inline-flex">
// // // //                 <IconButton icon="edit" label="Modifier" onClick={() => openEdit(r)} />
// // // //               </span>
// // // //             )}
// // // //             <DropdownMenu label={`Actions pour ${displayName(r)}`} trigger={(p) => <IconButton {...p} icon="more" label={`Plus d'actions : ${displayName(r)}`} />}>
// // // //               {(close) => (
// // // //                 <>
// // // //                   {own && (
// // // //                     <MenuItem icon="send" onSelect={() => { close(); actions.sendWhatsApp(r); }}>
// // // //                       <span className="inline-flex items-center gap-2"><WhatsAppIcon size={14} /> Envoyer sur WhatsApp</span>
// // // //                     </MenuItem>
// // // //                   )}
// // // //                   <MenuItem icon="link" onSelect={() => { close(); actions.copyLink(r); }}>
// // // //                     Copier le lien
// // // //                   </MenuItem>
// // // //                   <MenuItem icon="eye" onSelect={() => { close(); actions.preview(r); }}>
// // // //                     Voir l&apos;invitation
// // // //                   </MenuItem>
// // // //                   {own && (
// // // //                     <>
// // // //                       <MenuSeparator />
// // // //                       <MenuItem icon="trash" danger onSelect={() => { close(); remove([r]); }}>
// // // //                         Supprimer
// // // //                       </MenuItem>
// // // //                     </>
// // // //                   )}
// // // //                 </>
// // // //               )}
// // // //             </DropdownMenu>
// // // //           </div>
// // // //         );
// // // //       },
// // // //     },
// // // //   ];

// // // //   return (
// // // //     <Page>
// // // //       <PageHeader
// // // //         title="Invitations"
// // // //         subtitle={`${scope === "mine" ? "Mes invitations" : creator !== "all" ? "Filtrées par créateur" : "Toutes les invitations"} • ${scoped.length} invitation${scoped.length > 1 ? "s" : ""} • ${scopedPlaces} places`}
// // // //         actions={
// // // //           <>
// // // //             <Button variant="secondary" size="md" icon="download" onClick={() => exportCsv(rows)}>
// // // //               Exporter
// // // //             </Button>
// // // //             <Button size="md" icon="plus" onClick={openCreate}>
// // // //               Nouvelle invitation
// // // //             </Button>
// // // //           </>
// // // //         }
// // // //       />

// // // //       <StatLine
// // // //         className="max-sm:hidden"
// // // //         items={[
// // // //           { icon: "link", value: counts.digital, label: "Numériques" },
// // // //           { icon: "file", value: counts.paper, label: "Papier" },
// // // //           { value: scoped.filter((i) => i.sent_at || i.open_count > 0).length, label: "Envoyées", tone: "warn" },
// // // //           { value: scoped.filter((i) => i.open_count > 0).length, label: "Ouvertes", tone: "ok" },
// // // //           { value: scoped.filter((i) => !i.table_id).length, label: "Sans table", tone: "bad" },
// // // //         ]}
// // // //       />

// // // //       <Tabs
// // // //         label="Type d'invitation"
// // // //         value={tab}
// // // //         onChange={(v) => {
// // // //           setTab(v);
// // // //           setStatusF("all");
// // // //         }}
// // // //         items={[
// // // //           { value: "digital", label: "Numériques", icon: "link", count: counts.digital },
// // // //           { value: "paper", label: "Papier", icon: "file", count: counts.paper },
// // // //           { value: "all", label: "Toutes", icon: "list", count: counts.all },
// // // //           { value: "tables", label: "Par table", icon: "table", count: tables.length },
// // // //         ]}
// // // //       />

// // // //       {tab === "tables" ? (
// // // //         <ByTableView list={scoped} onEdit={openEdit} />
// // // //       ) : (
// // // //         <TableLoading isLoading={loading} hasRows={invitations.length > 0}>
// // // //           <DataTable
// // // //             key={tab}
// // // //             caption="Liste des invitations"
// // // //             rows={rows}
// // // //             columns={columns}
// // // //             getId={(r) => r.id}
// // // //             itemLabel={["invitation", "invitations"]}
// // // //             defaultSort={{ key: "name", dir: 1 }}
// // // //             perPageOptions={[10, 25, 50, 100]}
// // // //             defaultPerPage={25}
// // // //             summary={(list) => `${list.reduce((s, i) => s + i.places, 0)} places sur cette sélection`}
// // // //             toolbar={
// // // //               <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
// // // //                 <InputGroup
// // // //                   icon="search"
// // // //                   placeholder="Nom, code, table…"
// // // //                   aria-label="Rechercher une invitation"
// // // //                   value={q}
// // // //                   onChange={(e) => setQ(e.target.value)}
// // // //                   wrapClassName="w-full sm:max-w-[320px]"
// // // //                 />
// // // //                 <Segmented
// // // //                   label="Voir"
// // // //                   value={scope}
// // // //                   onChange={changeScope}
// // // //                   className="sm:ml-auto"
// // // //                   items={[
// // // //                     { value: "mine", label: `Mes invitations (${counts.mine})`, icon: "user" },
// // // //                     { value: "all", label: "Toutes", icon: "users" },
// // // //                   ]}
// // // //                 />
// // // //               </div>
// // // //             }
// // // //             filters={
// // // //               <>
// // // //                 {scope === "all" && (
// // // //                   <Select variant="filter" prefix="Créée par : " aria-label="Créée par" value={creator} onChange={setCreator} options={creatorOptions} />
// // // //                 )}
// // // //                 <Select
// // // //                   variant="filter"
// // // //                   prefix="Table : "
// // // //                   aria-label="Table"
// // // //                   value={tableF}
// // // //                   onChange={setTableF}
// // // //                   options={[{ value: "all", label: "Toutes" }, { value: "none", label: "Sans table" }, ...tables.map((t) => ({ value: t.id, label: t.name }))]}
// // // //                 />
// // // //                 <Select variant="filter" prefix="Statut : " aria-label="Statut" value={statusF} onChange={(v) => setStatusF(v as Status)} options={statusOptions} />
// // // //                 <Select
// // // //                   variant="filter"
// // // //                   prefix="Catégorie : "
// // // //                   aria-label="Catégorie"
// // // //                   value={catF}
// // // //                   onChange={setCatF}
// // // //                   options={[
// // // //                     { value: "all", label: "Toutes" },
// // // //                     { value: "solo", label: "Solo" },
// // // //                     { value: "couple", label: "Couple" },
// // // //                   ]}
// // // //                 />
// // // //                 {filtersOn && (
// // // //                   <Button
// // // //                     variant="ghost"
// // // //                     size="sm"
// // // //                     icon="x"
// // // //                     onClick={() => {
// // // //                       setTableF("all");
// // // //                       setStatusF("all");
// // // //                       setCatF("all");
// // // //                       setCreator("all");
// // // //                       setQ("");
// // // //                     }}
// // // //                   >
// // // //                     Effacer les filtres
// // // //                   </Button>
// // // //                 )}
// // // //               </>
// // // //             }
// // // //             bulkActions={(ids, clear) => {
// // // //               // Les actions de masse ne touchent que mes propres invitations
// // // //               const mine = editableOf(ids);
// // // //               if (mine.length === 0) {
// // // //                 return <span className="text-xs text-muted">Vous ne pouvez agir que sur vos propres invitations.</span>;
// // // //               }
// // // //               const mineIds = mine.map((r) => r.id);
// // // //               const withPaper = mine.filter((r) => r.kind === "paper");
// // // //               return (
// // // //                 <>
// // // //                   <button type="button" className="inline-flex items-center gap-1" onClick={() => setAssignIds(mineIds.map(String))}>
// // // //                     <Icon name="table" size={14} /> Table
// // // //                   </button>
// // // //                   <button
// // // //                     type="button"
// // // //                     className="inline-flex items-center gap-1"
// // // //                     onClick={async () => {
// // // //                       await actions.markSent(mineIds);
// // // //                       clear();
// // // //                     }}
// // // //                   >
// // // //                     <Icon name="check" size={14} /> Marquer envoyées
// // // //                   </button>
// // // //                   {withPaper.length > 0 && (
// // // //                     <button type="button" className="inline-flex items-center gap-1" onClick={() => actions.print(withPaper.map((r) => String(r.id)))}>
// // // //                       <Icon name="print" size={14} /> Imprimer
// // // //                     </button>
// // // //                   )}
// // // //                   <button type="button" className="inline-flex items-center gap-1" onClick={() => exportCsv(byId(ids))}>
// // // //                     <Icon name="download" size={14} /> CSV
// // // //                   </button>
// // // //                   <button type="button" className="inline-flex items-center gap-1" onClick={() => remove(mine, clear)}>
// // // //                     <Icon name="trash" size={14} /> Supprimer
// // // //                   </button>
// // // //                 </>
// // // //               );
// // // //             }}
// // // //             empty={
// // // //               <EmptyState
// // // //                 icon={scope === "mine" ? "user" : tab === "paper" ? "file" : "mail"}
// // // //                 title={
// // // //                   invitations.length === 0
// // // //                     ? "Aucune invitation pour l'instant"
// // // //                     : scope === "mine" && counts.mine === 0
// // // //                       ? "Vous n'avez encore créé aucune invitation"
// // // //                       : "Aucune invitation ne correspond"
// // // //                 }
// // // //                 action={
// // // //                   invitations.length === 0 || (scope === "mine" && counts.mine === 0) ? (
// // // //                     <Button size="md" icon="plus" onClick={openCreate}>
// // // //                       Nouvelle invitation
// // // //                     </Button>
// // // //                   ) : (
// // // //                     <Button variant="secondary" size="md" onClick={() => changeScope("all")}>
// // // //                       Voir toutes les invitations
// // // //                     </Button>
// // // //                   )
// // // //                 }
// // // //               >
// // // //                 {invitations.length === 0 ? "Créez la première : un code unique à 6 chiffres sera généré." : "Modifiez la recherche ou les filtres."}
// // // //               </EmptyState>
// // // //             }
// // // //           />
// // // //         </TableLoading>
// // // //       )}

// // // //       {tab !== "tables" && (
// // // //         <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
// // // //           <span className="flex items-center gap-1.5">
// // // //             <span className="size-2 rounded-full border border-line-strong" /> Non envoyé
// // // //           </span>
// // // //           <span className="flex items-center gap-1.5">
// // // //             <span className="size-2 rounded-full bg-warn" /> Envoyé
// // // //           </span>
// // // //           <span className="flex items-center gap-1.5">
// // // //             <span className="size-2 rounded-full bg-ok" /> Lien ouvert
// // // //           </span>
// // // //         </div>
// // // //       )}

// // // //       <InvitationForm open={formOpen} onClose={() => setFormOpen(false)} editing={editing} defaultKind={tab === "paper" ? "paper" : "digital"} />
// // // //       <AssignTableDialog ids={assignIds} onClose={() => setAssignIds(null)} />
// // // //       {dialog}
// // // //     </Page>
// // // //   );
// // // // }

// // // // /** Choisir une table pour plusieurs invitations à la fois */
// // // // function AssignTableDialog({ ids, onClose }: { ids: string[] | null; onClose: () => void }) {
// // // //   const { tables, invitations } = useStore();
// // // //   const actions = useInvitationActions();
// // // //   const [table, setTable] = useState("");
// // // //   const [busy, setBusy] = useState(false);
// // // //   useEffect(() => setTable(""), [ids]);
// // // //   const places = invitations.filter((i) => ids?.includes(i.id)).reduce((s, i) => s + i.places, 0);

// // // //   return (
// // // //     <Dialog open={!!ids} onClose={onClose} size="sm" aria-label="Assigner une table">
// // // //       <DialogHeader title="Assigner une table" description={`${ids?.length ?? 0} invitation(s) · ${places} place(s)`} onClose={onClose} />
// // // //       <DialogBody>
// // // //         <Field label="Table">
// // // //           <Select
// // // //             value={table}
// // // //             onChange={setTable}
// // // //             placeholder="Choisir une table"
// // // //             options={[{ value: "__none", label: "— Retirer la table —" }, ...tables.map((t) => ({ value: t.id, label: t.name, meta: `${t.capacity} places` }))]}
// // // //           />
// // // //         </Field>
// // // //       </DialogBody>
// // // //       <DialogFooter>
// // // //         <Button variant="secondary" size="md" onClick={onClose}>
// // // //           Annuler
// // // //         </Button>
// // // //         <Button
// // // //           size="md"
// // // //           icon="check"
// // // //           disabled={!table}
// // // //           loading={busy}
// // // //           onClick={async () => {
// // // //             if (!ids) return;
// // // //             setBusy(true);
// // // //             await actions.setTable(ids, table === "__none" ? null : table);
// // // //             setBusy(false);
// // // //             onClose();
// // // //           }}
// // // //         >
// // // //           Appliquer
// // // //         </Button>
// // // //       </DialogFooter>
// // // //     </Dialog>
// // // //   );
// // // // }

// // // // src/app/admin/invitations/page.tsx
// // // "use client";

// // // import { Suspense, useEffect, useMemo, useState } from "react";
// // // import { useSearchParams } from "next/navigation";
// // // import {
// // //   Avatar,
// // //   Badge,
// // //   Button,
// // //   DataTable,
// // //   Dialog,
// // //   DialogBody,
// // //   DialogFooter,
// // //   DialogHeader,
// // //   DropdownMenu,
// // //   EmptyState,
// // //   Field,
// // //   Icon,
// // //   IconButton,
// // //   InputGroup,
// // //   MenuItem,
// // //   MenuSeparator,
// // //   Segmented,
// // //   Select,
// // //   StatLine,
// // //   TableLoading,
// // //   Tabs,
// // //   initials,
// // //   norm,
// // //   useConfirm,
// // //   useNotify,
// // //   type Column,
// // // } from "@/components/my-ui";
// // // import { Gate, Page, PageHeader } from "@/components/admin/Gate";
// // // import { ByTableView } from "@/components/invitations/ByTableView";
// // // import { InvitationForm } from "@/components/invitations/InvitationForm";
// // // import { CATEGORY_LABEL, CodeChip, KindBadge, KindIcon, OpenDot, WhatsAppButton, WhatsAppIcon } from "@/components/invitations/bits";
// // // import { useInvitationActions } from "@/components/invitations/useInvitationActions";
// // // import { useStore } from "@/lib/store";
// // // import type { Invitation, InvitationKind } from "@/lib/types";
// // // import { displayName, downloadCsv, fmtDateTime, inviteUrl, timeAgo } from "@/lib/utils";

// // // type Tab = InvitationKind | "all" | "tables";
// // // type Scope = "all" | "mine";
// // // type Status = "all" | "unsent" | "sent" | "opened" | "delivered" | "undelivered" | "present";

// // // export default function InvitationsRoute() {
// // //   return (
// // //     <Gate need="manage">
// // //       <Suspense>
// // //         <InvitationsPage />
// // //       </Suspense>
// // //     </Gate>
// // //   );
// // // }

// // // function InvitationsPage() {
// // //   const params = useSearchParams();
// // //   const { invitations, tables, tableById, profiles, profileById, me, loading, deleteInvitations } = useStore();
// // //   const actions = useInvitationActions();
// // //   const toast = useNotify();
// // //   const { confirm, dialog } = useConfirm();

// // //   // Par défaut : « Mes invitations » (sauf si l'URL demande autre chose)
// // //   const [tab, setTab] = useState<Tab>((params.get("kind") as Tab) || "digital");
// // //   const [scope, setScope] = useState<Scope>(params.get("scope") === "all" || params.get("creator") ? "all" : "mine");
// // //   const [creator, setCreator] = useState<string>(params.get("creator") || "all");
// // //   const [tableF, setTableF] = useState<string>(params.get("table") || "all");
// // //   const [statusF, setStatusF] = useState<Status>("all");
// // //   const [catF, setCatF] = useState<string>("all");
// // //   const [q, setQ] = useState("");
// // //   const [formOpen, setFormOpen] = useState(false);
// // //   const [editing, setEditing] = useState<Invitation | null>(null);
// // //   const [assignIds, setAssignIds] = useState<string[] | null>(null);

// // //   const changeScope = (v: Scope) => {
// // //     setScope(v);
// // //     setCreator("all");
// // //   };

// // //   // Seul le créateur (ou un admin) peut modifier / supprimer / envoyer une invitation
// // //   const isAdmin = me?.role === "admin";
// // //   const canEdit = (i: Invitation) => isAdmin || (!!me && i.created_by === me.id);

// // //   // Périmètre : toutes / les miennes / celles d'une personne
// // //   const scoped = useMemo(() => {
// // //     if (scope === "mine") return invitations.filter((i) => i.created_by === me?.id);
// // //     if (creator === "none") return invitations.filter((i) => !i.created_by);
// // //     if (creator !== "all") return invitations.filter((i) => i.created_by === creator);
// // //     return invitations;
// // //   }, [invitations, scope, creator, me]);

// // //   const counts = useMemo(
// // //     () => ({
// // //       digital: scoped.filter((i) => i.kind === "digital").length,
// // //       paper: scoped.filter((i) => i.kind === "paper").length,
// // //       all: scoped.length,
// // //       mine: invitations.filter((i) => i.created_by === me?.id).length,
// // //     }),
// // //     [scoped, invitations, me],
// // //   );

// // //   const rows = useMemo(() => {
// // //     const needle = norm(q.trim());
// // //     return scoped.filter((i) => {
// // //       if (tab !== "all" && i.kind !== tab) return false;
// // //       if (tableF === "none" && i.table_id) return false;
// // //       if (tableF !== "all" && tableF !== "none" && i.table_id !== tableF) return false;
// // //       if (catF !== "all" && i.category !== catF) return false;
// // //       if (statusF === "unsent" && !(i.kind === "digital" && !i.sent_at && i.open_count === 0)) return false;
// // //       // « Envoyé » vaut aussi pour une carte papier envoyée en numérique via WhatsApp
// // //       if (statusF === "sent" && !(!!i.sent_at && i.open_count === 0)) return false;
// // //       if (statusF === "opened" && !(i.open_count > 0)) return false;
// // //       if (statusF === "delivered" && !(i.kind === "paper" && !!i.delivered_at)) return false;
// // //       if (statusF === "undelivered" && !(i.kind === "paper" && !i.delivered_at)) return false;
// // //       if (statusF === "present" && !i.checked_in_at) return false;
// // //       if (needle) {
// // //         const hay = norm(`${displayName(i)} ${i.code} ${i.table_id ? tableById.get(i.table_id)?.name ?? "" : ""}`);
// // //         if (!hay.includes(needle)) return false;
// // //       }
// // //       return true;
// // //     });
// // //   }, [scoped, tab, tableF, catF, statusF, q, tableById]);

// // //   const scopedPlaces = scoped.reduce((s, i) => s + i.places, 0);

// // //   const statusOptions = [
// // //     { value: "all", label: "Tous" },
// // //     ...(tab !== "paper" ? [{ value: "unsent", label: "Non envoyé", dot: "var(--line-strong)" }] : []),
// // //     { value: "sent", label: "Envoyé, non ouvert", dot: "var(--warn)" },
// // //     { value: "opened", label: "Ouvert", dot: "var(--ok)" },
// // //     ...(tab !== "digital"
// // //       ? [
// // //           { value: "delivered", label: "Carte remise", dot: "var(--ok)" },
// // //           { value: "undelivered", label: "Carte à remettre", dot: "var(--warn)" },
// // //         ]
// // //       : []),
// // //     { value: "present", label: "Présent le jour J" },
// // //   ];

// // //   const creatorOptions = [
// // //     { value: "all", label: "Tout le monde" },
// // //     ...profiles.map((p) => ({
// // //       value: p.id,
// // //       label: p.id === me?.id ? `${p.full_name || p.email} (moi)` : p.full_name || p.email,
// // //       avatar: initials(p.full_name || p.email),
// // //       meta: String(invitations.filter((i) => i.created_by === p.id).length),
// // //     })),
// // //     { value: "none", label: "Sans créateur" },
// // //   ];

// // //   const filtersOn = tableF !== "all" || statusF !== "all" || catF !== "all" || creator !== "all" || q !== "";

// // //   const openCreate = () => {
// // //     setEditing(null);
// // //     setFormOpen(true);
// // //   };
// // //   const openEdit = (inv: Invitation) => {
// // //     if (!canEdit(inv)) {
// // //       actions.preview(inv);
// // //       return;
// // //     }
// // //     setEditing(inv);
// // //     setFormOpen(true);
// // //   };

// // //   async function remove(list: Invitation[], clear?: () => void) {
// // //     const own = list.filter(canEdit);
// // //     if (own.length === 0) {
// // //       toast.error("Suppression impossible", { description: "Vous ne pouvez supprimer que vos propres invitations." });
// // //       return;
// // //     }
// // //     const ok = await confirm({
// // //       title: own.length > 1 ? `Supprimer ${own.length} invitations ?` : `Supprimer « ${displayName(own[0])} » ?`,
// // //       description: "Les codes associés ne fonctionneront plus. Action définitive.",
// // //       confirmLabel: "Supprimer",
// // //       tone: "danger",
// // //     });
// // //     if (!ok) return;
// // //     try {
// // //       await deleteInvitations(own.map((r) => r.id));
// // //       clear?.();
// // //       toast.success(own.length > 1 ? `${own.length} invitations supprimées` : "Invitation supprimée");
// // //     } catch (e) {
// // //       toast.error("Suppression impossible", { description: (e as Error).message });
// // //     }
// // //   }

// // //   function exportCsv(list: Invitation[]) {
// // //     downloadCsv(`invitations-${new Date().toISOString().slice(0, 10)}.csv`, [
// // //       ["Nom", "Catégorie", "Type", "Code", "Places", "Table", "Téléphone", "Lien", "Créée par", "Envoyé", "Ouvertures", "Dernière ouverture", "Remise", "Présent", "Notes"],
// // //       ...list.map((i) => [
// // //         displayName(i),
// // //         CATEGORY_LABEL[i.category],
// // //         i.kind === "digital" ? "Numérique" : "Papier",
// // //         i.code,
// // //         i.places,
// // //         i.table_id ? tableById.get(i.table_id)?.name ?? "" : "",
// // //         i.phone ?? "",
// // //         inviteUrl(i),
// // //         i.created_by ? profileById.get(i.created_by)?.full_name ?? "" : "",
// // //         fmtDateTime(i.sent_at),
// // //         i.open_count,
// // //         fmtDateTime(i.last_opened_at),
// // //         fmtDateTime(i.delivered_at),
// // //         fmtDateTime(i.checked_in_at),
// // //         i.notes ?? "",
// // //       ]),
// // //     ]);
// // //   }

// // //   const byId = (ids: Array<string | number>) => invitations.filter((i) => ids.includes(i.id));
// // //   /** Dans une sélection, seulement celles que je peux modifier */
// // //   const editableOf = (ids: Array<string | number>) => byId(ids).filter(canEdit);

// // //   const statusCell = (inv: Invitation) => {
// // //     if (inv.kind === "paper")
// // //       return (
// // //         <span className="flex min-w-0 flex-col items-start gap-0.5">
// // //           {inv.delivered_at ? (
// // //             <Badge tone="ok" size="sm" dot>
// // //               Remise
// // //             </Badge>
// // //           ) : (
// // //             <Badge tone="warn" size="sm" dot>
// // //               À remettre
// // //             </Badge>
// // //           )}
// // //           {inv.open_count > 0 ? (
// // //             <span className="ui-trunc text-xs text-ok-ink" data-tip={`Dernière ouverture : ${fmtDateTime(inv.last_opened_at)}`}>
// // //               Lien ouvert{inv.open_count > 1 ? ` · ${inv.open_count}×` : ""}
// // //             </span>
// // //           ) : inv.sent_at ? (
// // //             <span className="ui-trunc text-xs text-muted">WhatsApp · {timeAgo(inv.sent_at)}</span>
// // //           ) : null}
// // //         </span>
// // //       );
// // //     if (inv.open_count > 0)
// // //       return (
// // //         <span className="flex min-w-0 flex-col" data-tip={`Dernière ouverture : ${fmtDateTime(inv.last_opened_at)}`}>
// // //           <span className="text-[13px] font-medium text-ok-ink">Ouvert{inv.open_count > 1 ? ` · ${inv.open_count}×` : ""}</span>
// // //           <span className="ui-trunc text-xs text-muted">{timeAgo(inv.last_opened_at)}</span>
// // //         </span>
// // //       );
// // //     if (inv.sent_at)
// // //       return (
// // //         <span className="flex min-w-0 flex-col">
// // //           <span className="text-[13px] font-medium text-warn-ink">Envoyé</span>
// // //           <span className="ui-trunc text-xs text-muted">{timeAgo(inv.sent_at)}</span>
// // //         </span>
// // //       );
// // //     return <span className="text-[13px] text-muted">Non envoyé</span>;
// // //   };

// // //   // NB : on masque les colonnes secondaires avec `hide` (appliqué à l'en-tête ET aux cellules).
// // //   // Largeurs : la colonne « Invité » avait une largeur libre et absorbait tout l'espace ;
// // //   // elle est maintenant bornée et les autres colonnes ont une largeur fixe.
// // //   const columns: Column<Invitation>[] = [
// // //     {
// // //       key: "name",
// // //       header: "Invité",
// // //       mobile: "title",
// // //       width: "240px",
// // //       sort: (r) => norm(displayName(r)),
// // //       cell: (r) => (
// // //         <div className="flex min-w-0 max-w-full items-center gap-2.5">
// // //           {r.kind === "digital" ? <OpenDot inv={r} /> : <KindIcon kind="paper" size={13} />}
// // //           <div className="flex min-w-0 flex-col">
// // //             <button
// // //               type="button"
// // //               onClick={() => openEdit(r)}
// // //               className="ui-trunc max-w-full cursor-pointer border-0 bg-transparent p-0 text-left text-sm font-medium text-ink hover:text-accent-700"
// // //             >
// // //               {displayName(r)}
// // //             </button>
// // //             <span className="ui-dt-desktop ui-trunc text-xs text-muted">
// // //               {CATEGORY_LABEL[r.category]} · {r.places} pl.
// // //               {r.checked_in_at ? " · présent" : ""}
// // //             </span>
// // //             <span className="ui-dt-mobile ui-trunc items-center gap-1.5 text-xs text-muted">
// // //               <span>{r.places} pl.</span>
// // //               {r.table_id && <span className="text-accent-700">· {tableById.get(r.table_id)?.name}</span>}
// // //               {r.checked_in_at && <span className="text-ok-ink">· présent</span>}
// // //             </span>
// // //           </div>
// // //         </div>
// // //       ),
// // //     },
// // //     {
// // //       key: "status",
// // //       header: "Statut",
// // //       width: "150px",
// // //       hide: "md",
// // //       sort: (r) => (r.kind === "paper" ? (r.delivered_at ? 1 : 0) : r.open_count > 0 ? 2 + r.open_count : r.sent_at ? 1 : 0),
// // //       cell: statusCell,
// // //     },
// // //     {
// // //       // Le code n'est pas affiché sur mobile
// // //       key: "code",
// // //       header: "Code",
// // //       hide: "md",
// // //       width: "100px",
// // //       sort: (r) => r.code,
// // //       cell: (r) => (
// // //         <span className="max-md:hidden">
// // //           <button type="button" onClick={() => actions.copyCode(r)} data-tip="Copier le code" className="cursor-pointer border-0 bg-transparent p-0">
// // //             <CodeChip code={r.code} />
// // //           </button>
// // //         </span>
// // //       ),
// // //     },
// // //     ...(tab === "all"
// // //       ? [{ key: "kind", header: "Type", width: "120px", hide: "md" as const, sort: (r: Invitation) => r.kind, cell: (r: Invitation) => <KindBadge kind={r.kind} /> }]
// // //       : []),
// // //     {
// // //       key: "table",
// // //       header: "Table",
// // //       hide: "md",
// // //       width: "180px",
// // //       sort: (r) => (r.table_id ? norm(tableById.get(r.table_id)?.name ?? "") : "~"),
// // //       cell: (r) =>
// // //         canEdit(r) ? (
// // //           <Select
// // //             variant="sm"
// // //             aria-label={`Table de ${displayName(r)}`}
// // //             value={r.table_id ?? ""}
// // //             placeholder="Sans table"
// // //             onChange={(v) => actions.setTable([r.id], v || null)}
// // //             options={[{ value: "", label: "— Sans table —" }, ...tables.map((t) => ({ value: t.id, label: t.name }))]}
// // //           />
// // //         ) : (
// // //           <span className="ui-trunc text-[13px] text-muted">{r.table_id ? tableById.get(r.table_id)?.name ?? "—" : "Sans table"}</span>
// // //         ),
// // //     },
// // //     {
// // //       key: "creator",
// // //       header: "Créée par",
// // //       width: "160px",
// // //       hide: "lg",
// // //       sort: (r) => norm(r.created_by ? profileById.get(r.created_by)?.full_name ?? "" : "~"),
// // //       cell: (r) => {
// // //         const p = r.created_by ? profileById.get(r.created_by) : null;
// // //         if (!p) return <span className="text-xs text-faint">—</span>;
// // //         // Créée par moi : rien à afficher
// // //         if (p.id === me?.id) return null;
// // //         const n = p.full_name || p.email;
// // //         return (
// // //           <span className="flex min-w-0 items-center gap-2">
// // //             <Avatar initials={initials(n)} size="xs" tone="gray" />
// // //             <span className="ui-trunc text-[13px]">{n}</span>
// // //           </span>
// // //         );
// // //       },
// // //     },
// // //     {
// // //       key: "actions",
// // //       header: "",
// // //       width: "170px",
// // //       align: "right",
// // //       mobile: "aside",
// // //       cell: (r) => {
// // //         const own = canEdit(r);
// // //         return (
// // //           <div className="flex items-center justify-end gap-2.5">
// // //             {/* WhatsApp : numérique ET papier (une carte papier peut aussi être envoyée en numérique) */}
// // //             {own && <WhatsAppButton size={30} onClick={() => actions.sendWhatsApp(r)} />}
// // //             {own && r.kind === "paper" && <IconButton icon="print" label="Imprimer la carte" onClick={() => actions.print([r.id])} />}
// // //             {own && (
// // //               <span className="ui-dt-desktop inline-flex">
// // //                 <IconButton icon="edit" label="Modifier" onClick={() => openEdit(r)} />
// // //               </span>
// // //             )}
// // //             <DropdownMenu label={`Actions pour ${displayName(r)}`} trigger={(p) => <IconButton {...p} icon="more" label={`Plus d'actions : ${displayName(r)}`} />}>
// // //               {(close) => (
// // //                 <>
// // //                   {own && (
// // //                     <MenuItem onSelect={() => { close(); actions.sendWhatsApp(r); }}>
// // //                       <span className="inline-flex items-center gap-2"><WhatsAppIcon size={14} /> Envoyer sur WhatsApp</span>
// // //                     </MenuItem>
// // //                   )}
// // //                   {own && (
// // //                     <MenuItem icon="edit" onSelect={() => { close(); openEdit(r); }}>
// // //                       Modifier
// // //                     </MenuItem>
// // //                   )}
// // //                   <MenuItem icon="link" onSelect={() => { close(); actions.copyLink(r); }}>
// // //                     Copier le lien
// // //                   </MenuItem>
// // //                   <MenuItem icon="eye" onSelect={() => { close(); actions.preview(r); }}>
// // //                     Voir l&apos;invitation
// // //                   </MenuItem>
// // //                   {own && (
// // //                     <>
// // //                       <MenuSeparator />
// // //                       <MenuItem icon="trash" danger onSelect={() => { close(); remove([r]); }}>
// // //                         Supprimer
// // //                       </MenuItem>
// // //                     </>
// // //                   )}
// // //                 </>
// // //               )}
// // //             </DropdownMenu>
// // //           </div>
// // //         );
// // //       },
// // //     },
// // //   ];

// // //   return (
// // //     <Page>
// // //       <PageHeader
// // //         title="Invitations"
// // //         subtitle={`${scope === "mine" ? "Mes invitations" : creator !== "all" ? "Filtrées par créateur" : "Toutes les invitations"} • ${scoped.length} invitation${scoped.length > 1 ? "s" : ""} • ${scopedPlaces} places`}
// // //         actions={
// // //           <>
// // //             <Button variant="secondary" size="md" icon="download" onClick={() => exportCsv(rows)}>
// // //               Exporter
// // //             </Button>
// // //             <Button size="md" icon="plus" onClick={openCreate}>
// // //               Nouvelle invitation
// // //             </Button>
// // //           </>
// // //         }
// // //       />

// // //       <StatLine
// // //         className="max-sm:hidden"
// // //         items={[
// // //           { icon: "link", value: counts.digital, label: "Numériques" },
// // //           { icon: "file", value: counts.paper, label: "Papier" },
// // //           { value: scoped.filter((i) => i.sent_at || i.open_count > 0).length, label: "Envoyées", tone: "warn" },
// // //           { value: scoped.filter((i) => i.open_count > 0).length, label: "Ouvertes", tone: "ok" },
// // //           { value: scoped.filter((i) => !i.table_id).length, label: "Sans table", tone: "bad" },
// // //         ]}
// // //       />

// // //       <Tabs
// // //         label="Type d'invitation"
// // //         value={tab}
// // //         onChange={(v) => {
// // //           setTab(v);
// // //           setStatusF("all");
// // //         }}
// // //         items={[
// // //           { value: "digital", label: "Numériques", icon: "link", count: counts.digital },
// // //           { value: "paper", label: "Papier", icon: "file", count: counts.paper },
// // //           { value: "all", label: "Toutes", icon: "list", count: counts.all },
// // //           { value: "tables", label: "Par table", icon: "table", count: tables.length },
// // //         ]}
// // //       />

// // //       {tab === "tables" ? (
// // //         <ByTableView list={scoped} onEdit={openEdit} />
// // //       ) : (
// // //         <TableLoading isLoading={loading} hasRows={invitations.length > 0}>
// // //           <DataTable
// // //             key={tab}
// // //             caption="Liste des invitations"
// // //             rows={rows}
// // //             columns={columns}
// // //             getId={(r) => r.id}
// // //             itemLabel={["invitation", "invitations"]}
// // //             defaultSort={{ key: "name", dir: 1 }}
// // //             perPageOptions={[10, 25, 50, 100]}
// // //             defaultPerPage={25}
// // //             summary={(list) => `${list.reduce((s, i) => s + i.places, 0)} places sur cette sélection`}
// // //             toolbar={
// // //               <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
// // //                 <InputGroup
// // //                   icon="search"
// // //                   placeholder="Nom, code, table…"
// // //                   aria-label="Rechercher une invitation"
// // //                   value={q}
// // //                   onChange={(e) => setQ(e.target.value)}
// // //                   wrapClassName="w-full sm:max-w-[320px]"
// // //                 />
// // //                 <Segmented
// // //                   label="Voir"
// // //                   value={scope}
// // //                   onChange={changeScope}
// // //                   className="sm:ml-auto"
// // //                   items={[
// // //                     { value: "mine", label: `Mes invitations (${counts.mine})`, icon: "user" },
// // //                     { value: "all", label: "Toutes", icon: "users" },
// // //                   ]}
// // //                 />
// // //               </div>
// // //             }
// // //             filters={
// // //               <>
// // //                 {scope === "all" && (
// // //                   <Select variant="filter" prefix="Créée par : " aria-label="Créée par" value={creator} onChange={setCreator} options={creatorOptions} />
// // //                 )}
// // //                 <Select
// // //                   variant="filter"
// // //                   prefix="Table : "
// // //                   aria-label="Table"
// // //                   value={tableF}
// // //                   onChange={setTableF}
// // //                   options={[{ value: "all", label: "Toutes" }, { value: "none", label: "Sans table" }, ...tables.map((t) => ({ value: t.id, label: t.name }))]}
// // //                 />
// // //                 <Select variant="filter" prefix="Statut : " aria-label="Statut" value={statusF} onChange={(v) => setStatusF(v as Status)} options={statusOptions} />
// // //                 <Select
// // //                   variant="filter"
// // //                   prefix="Catégorie : "
// // //                   aria-label="Catégorie"
// // //                   value={catF}
// // //                   onChange={setCatF}
// // //                   options={[
// // //                     { value: "all", label: "Toutes" },
// // //                     { value: "solo", label: "Solo" },
// // //                     { value: "couple", label: "Couple" },
// // //                   ]}
// // //                 />
// // //                 {filtersOn && (
// // //                   <Button
// // //                     variant="ghost"
// // //                     size="sm"
// // //                     icon="x"
// // //                     onClick={() => {
// // //                       setTableF("all");
// // //                       setStatusF("all");
// // //                       setCatF("all");
// // //                       setCreator("all");
// // //                       setQ("");
// // //                     }}
// // //                   >
// // //                     Effacer les filtres
// // //                   </Button>
// // //                 )}
// // //               </>
// // //             }
// // //             bulkActions={(ids, clear) => {
// // //               // Les actions de masse ne touchent que mes propres invitations
// // //               const mine = editableOf(ids);
// // //               if (mine.length === 0) {
// // //                 return <span className="text-xs text-muted">Vous ne pouvez agir que sur vos propres invitations.</span>;
// // //               }
// // //               const mineIds = mine.map((r) => r.id);
// // //               const withPaper = mine.filter((r) => r.kind === "paper");
// // //               return (
// // //                 <>
// // //                   <button type="button" className="inline-flex items-center gap-1" onClick={() => setAssignIds(mineIds.map(String))}>
// // //                     <Icon name="table" size={14} /> Table
// // //                   </button>
// // //                   <button
// // //                     type="button"
// // //                     className="inline-flex items-center gap-1"
// // //                     onClick={async () => {
// // //                       await actions.markSent(mineIds);
// // //                       clear();
// // //                     }}
// // //                   >
// // //                     <Icon name="check" size={14} /> Marquer envoyées
// // //                   </button>
// // //                   {withPaper.length > 0 && (
// // //                     <button type="button" className="inline-flex items-center gap-1" onClick={() => actions.print(withPaper.map((r) => String(r.id)))}>
// // //                       <Icon name="print" size={14} /> Imprimer
// // //                     </button>
// // //                   )}
// // //                   <button type="button" className="inline-flex items-center gap-1" onClick={() => exportCsv(byId(ids))}>
// // //                     <Icon name="download" size={14} /> CSV
// // //                   </button>
// // //                   <button type="button" className="inline-flex items-center gap-1" onClick={() => remove(mine, clear)}>
// // //                     <Icon name="trash" size={14} /> Supprimer
// // //                   </button>
// // //                 </>
// // //               );
// // //             }}
// // //             empty={
// // //               <EmptyState
// // //                 icon={scope === "mine" ? "user" : tab === "paper" ? "file" : "mail"}
// // //                 title={
// // //                   invitations.length === 0
// // //                     ? "Aucune invitation pour l'instant"
// // //                     : scope === "mine" && counts.mine === 0
// // //                       ? "Vous n'avez encore créé aucune invitation"
// // //                       : "Aucune invitation ne correspond"
// // //                 }
// // //                 action={
// // //                   invitations.length === 0 || (scope === "mine" && counts.mine === 0) ? (
// // //                     <Button size="md" icon="plus" onClick={openCreate}>
// // //                       Nouvelle invitation
// // //                     </Button>
// // //                   ) : (
// // //                     <Button variant="secondary" size="md" onClick={() => changeScope("all")}>
// // //                       Voir toutes les invitations
// // //                     </Button>
// // //                   )
// // //                 }
// // //               >
// // //                 {invitations.length === 0 ? "Créez la première : un code unique à 6 chiffres sera généré." : "Modifiez la recherche ou les filtres."}
// // //               </EmptyState>
// // //             }
// // //           />
// // //         </TableLoading>
// // //       )}

// // //       {tab !== "tables" && (
// // //         <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
// // //           <span className="flex items-center gap-1.5">
// // //             <span className="size-2 rounded-full border border-line-strong" /> Non envoyé
// // //           </span>
// // //           <span className="flex items-center gap-1.5">
// // //             <span className="size-2 rounded-full bg-warn" /> Envoyé
// // //           </span>
// // //           <span className="flex items-center gap-1.5">
// // //             <span className="size-2 rounded-full bg-ok" /> Lien ouvert
// // //           </span>
// // //         </div>
// // //       )}

// // //       <InvitationForm open={formOpen} onClose={() => setFormOpen(false)} editing={editing} defaultKind={tab === "paper" ? "paper" : "digital"} />
// // //       <AssignTableDialog ids={assignIds} onClose={() => setAssignIds(null)} />
// // //       {dialog}
// // //     </Page>
// // //   );
// // // }

// // // /** Choisir une table pour plusieurs invitations à la fois */
// // // function AssignTableDialog({ ids, onClose }: { ids: string[] | null; onClose: () => void }) {
// // //   const { tables, invitations } = useStore();
// // //   const actions = useInvitationActions();
// // //   const [table, setTable] = useState("");
// // //   const [busy, setBusy] = useState(false);
// // //   useEffect(() => setTable(""), [ids]);
// // //   const places = invitations.filter((i) => ids?.includes(i.id)).reduce((s, i) => s + i.places, 0);

// // //   return (
// // //     <Dialog open={!!ids} onClose={onClose} size="sm" aria-label="Assigner une table">
// // //       <DialogHeader title="Assigner une table" description={`${ids?.length ?? 0} invitation(s) · ${places} place(s)`} onClose={onClose} />
// // //       <DialogBody>
// // //         <Field label="Table">
// // //           <Select
// // //             value={table}
// // //             onChange={setTable}
// // //             placeholder="Choisir une table"
// // //             options={[{ value: "__none", label: "— Retirer la table —" }, ...tables.map((t) => ({ value: t.id, label: t.name, meta: `${t.capacity} places` }))]}
// // //           />
// // //         </Field>
// // //       </DialogBody>
// // //       <DialogFooter>
// // //         <Button variant="secondary" size="md" onClick={onClose}>
// // //           Annuler
// // //         </Button>
// // //         <Button
// // //           size="md"
// // //           icon="check"
// // //           disabled={!table}
// // //           loading={busy}
// // //           onClick={async () => {
// // //             if (!ids) return;
// // //             setBusy(true);
// // //             await actions.setTable(ids, table === "__none" ? null : table);
// // //             setBusy(false);
// // //             onClose();
// // //           }}
// // //         >
// // //           Appliquer
// // //         </Button>
// // //       </DialogFooter>
// // //     </Dialog>
// // //   );
// // // }

// // // src/app/admin/invitations/page.tsx
// // "use client";

// // import { Suspense, useEffect, useMemo, useState } from "react";
// // import { useSearchParams } from "next/navigation";
// // import {
// //   Avatar,
// //   Badge,
// //   Button,
// //   DataTable,
// //   Dialog,
// //   DialogBody,
// //   DialogFooter,
// //   DialogHeader,
// //   DropdownMenu,
// //   EmptyState,
// //   Field,
// //   Icon,
// //   IconButton,
// //   InputGroup,
// //   MenuItem,
// //   MenuSeparator,
// //   Segmented,
// //   Select,
// //   StatLine,
// //   TableLoading,
// //   Tabs,
// //   initials,
// //   norm,
// //   useConfirm,
// //   useNotify,
// //   type Column,
// // } from "@/components/my-ui";
// // import { Gate, Page, PageHeader } from "@/components/admin/Gate";
// // import { ByTableView } from "@/components/invitations/ByTableView";
// // import { InvitationForm } from "@/components/invitations/InvitationForm";
// // import { CATEGORY_LABEL, CodeChip, KindBadge, KindIcon, OpenDot, WhatsAppButton, WhatsAppIcon } from "@/components/invitations/bits";
// // import { useInvitationActions } from "@/components/invitations/useInvitationActions";
// // import { useStore } from "@/lib/store";
// // import type { Invitation, InvitationKind } from "@/lib/types";
// // import { displayName, downloadCsv, fmtDateTime, inviteUrl, timeAgo } from "@/lib/utils";

// // type Tab = InvitationKind | "all" | "tables";
// // type Scope = "all" | "mine";
// // type Status = "all" | "unsent" | "sent" | "opened" | "delivered" | "undelivered" | "present";

// // export default function InvitationsRoute() {
// //   return (
// //     <Gate need="manage">
// //       <Suspense>
// //         <InvitationsPage />
// //       </Suspense>
// //     </Gate>
// //   );
// // }

// // function InvitationsPage() {
// //   const params = useSearchParams();
// //   const { invitations, tables, tableById, profiles, profileById, me, loading, deleteInvitations } = useStore();
// //   const actions = useInvitationActions();
// //   const toast = useNotify();
// //   const { confirm, dialog } = useConfirm();

// //   // Par défaut : « Mes invitations » (sauf si l'URL demande autre chose)
// //   const [tab, setTab] = useState<Tab>((params.get("kind") as Tab) || "digital");
// //   const [scope, setScope] = useState<Scope>(params.get("scope") === "all" || params.get("creator") ? "all" : "mine");
// //   const [creator, setCreator] = useState<string>(params.get("creator") || "all");
// //   const [tableF, setTableF] = useState<string>(params.get("table") || "all");
// //   const [statusF, setStatusF] = useState<Status>("all");
// //   const [catF, setCatF] = useState<string>("all");
// //   const [q, setQ] = useState("");
// //   const [formOpen, setFormOpen] = useState(false);
// //   const [editing, setEditing] = useState<Invitation | null>(null);
// //   const [assignIds, setAssignIds] = useState<string[] | null>(null);
// //   // Mobile : filtres masqués par défaut, affichés avec le bouton « Filtres »
// //   const [showFilters, setShowFilters] = useState(false);

// //   const changeScope = (v: Scope) => {
// //     setScope(v);
// //     setCreator("all");
// //   };

// //   // Seul le créateur (ou un admin) peut modifier / supprimer / envoyer une invitation
// //   const isAdmin = me?.role === "admin";
// //   const canEdit = (i: Invitation) => isAdmin || (!!me && i.created_by === me.id);

// //   // Périmètre : toutes / les miennes / celles d'une personne
// //   const scoped = useMemo(() => {
// //     if (scope === "mine") return invitations.filter((i) => i.created_by === me?.id);
// //     if (creator === "none") return invitations.filter((i) => !i.created_by);
// //     if (creator !== "all") return invitations.filter((i) => i.created_by === creator);
// //     return invitations;
// //   }, [invitations, scope, creator, me]);

// //   const counts = useMemo(
// //     () => ({
// //       digital: scoped.filter((i) => i.kind === "digital").length,
// //       paper: scoped.filter((i) => i.kind === "paper").length,
// //       all: scoped.length,
// //       mine: invitations.filter((i) => i.created_by === me?.id).length,
// //     }),
// //     [scoped, invitations, me],
// //   );

// //   const rows = useMemo(() => {
// //     const needle = norm(q.trim());
// //     return scoped.filter((i) => {
// //       if (tab !== "all" && i.kind !== tab) return false;
// //       if (tableF === "none" && i.table_id) return false;
// //       if (tableF !== "all" && tableF !== "none" && i.table_id !== tableF) return false;
// //       if (catF !== "all" && i.category !== catF) return false;
// //       if (statusF === "unsent" && !(i.kind === "digital" && !i.sent_at && i.open_count === 0)) return false;
// //       // « Envoyé » vaut aussi pour une carte papier envoyée en numérique via WhatsApp
// //       if (statusF === "sent" && !(!!i.sent_at && i.open_count === 0)) return false;
// //       if (statusF === "opened" && !(i.open_count > 0)) return false;
// //       if (statusF === "delivered" && !(i.kind === "paper" && !!i.delivered_at)) return false;
// //       if (statusF === "undelivered" && !(i.kind === "paper" && !i.delivered_at)) return false;
// //       if (statusF === "present" && !i.checked_in_at) return false;
// //       if (needle) {
// //         const hay = norm(`${displayName(i)} ${i.code} ${i.table_id ? tableById.get(i.table_id)?.name ?? "" : ""}`);
// //         if (!hay.includes(needle)) return false;
// //       }
// //       return true;
// //     });
// //   }, [scoped, tab, tableF, catF, statusF, q, tableById]);

// //   const scopedPlaces = scoped.reduce((s, i) => s + i.places, 0);

// //   const statusOptions = [
// //     { value: "all", label: "Tous" },
// //     ...(tab !== "paper" ? [{ value: "unsent", label: "Non envoyé", dot: "var(--line-strong)" }] : []),
// //     { value: "sent", label: "Envoyé, non ouvert", dot: "var(--warn)" },
// //     { value: "opened", label: "Ouvert", dot: "var(--ok)" },
// //     ...(tab !== "digital"
// //       ? [
// //           { value: "delivered", label: "Carte remise", dot: "var(--ok)" },
// //           { value: "undelivered", label: "Carte à remettre", dot: "var(--warn)" },
// //         ]
// //       : []),
// //     { value: "present", label: "Présent le jour J" },
// //   ];

// //   const creatorOptions = [
// //     { value: "all", label: "Tout le monde" },
// //     ...profiles.map((p) => ({
// //       value: p.id,
// //       label: p.id === me?.id ? `${p.full_name || p.email} (moi)` : p.full_name || p.email,
// //       avatar: initials(p.full_name || p.email),
// //       meta: String(invitations.filter((i) => i.created_by === p.id).length),
// //     })),
// //     { value: "none", label: "Sans créateur" },
// //   ];

// //   const filtersOn = tableF !== "all" || statusF !== "all" || catF !== "all" || creator !== "all" || q !== "";

// //   const openCreate = () => {
// //     setEditing(null);
// //     setFormOpen(true);
// //   };
// //   const openEdit = (inv: Invitation) => {
// //     if (!canEdit(inv)) {
// //       actions.preview(inv);
// //       return;
// //     }
// //     setEditing(inv);
// //     setFormOpen(true);
// //   };

// //   async function remove(list: Invitation[], clear?: () => void) {
// //     const own = list.filter(canEdit);
// //     if (own.length === 0) {
// //       toast.error("Suppression impossible", { description: "Vous ne pouvez supprimer que vos propres invitations." });
// //       return;
// //     }
// //     const ok = await confirm({
// //       title: own.length > 1 ? `Supprimer ${own.length} invitations ?` : `Supprimer « ${displayName(own[0])} » ?`,
// //       description: "Les codes associés ne fonctionneront plus. Action définitive.",
// //       confirmLabel: "Supprimer",
// //       tone: "danger",
// //     });
// //     if (!ok) return;
// //     try {
// //       await deleteInvitations(own.map((r) => r.id));
// //       clear?.();
// //       toast.success(own.length > 1 ? `${own.length} invitations supprimées` : "Invitation supprimée");
// //     } catch (e) {
// //       toast.error("Suppression impossible", { description: (e as Error).message });
// //     }
// //   }

// //   function exportCsv(list: Invitation[]) {
// //     downloadCsv(`invitations-${new Date().toISOString().slice(0, 10)}.csv`, [
// //       ["Nom", "Catégorie", "Type", "Code", "Places", "Table", "Téléphone", "Lien", "Créée par", "Envoyé", "Ouvertures", "Dernière ouverture", "Remise", "Présent", "Notes"],
// //       ...list.map((i) => [
// //         displayName(i),
// //         CATEGORY_LABEL[i.category],
// //         i.kind === "digital" ? "Numérique" : "Papier",
// //         i.code,
// //         i.places,
// //         i.table_id ? tableById.get(i.table_id)?.name ?? "" : "",
// //         i.phone ?? "",
// //         inviteUrl(i),
// //         i.created_by ? profileById.get(i.created_by)?.full_name ?? "" : "",
// //         fmtDateTime(i.sent_at),
// //         i.open_count,
// //         fmtDateTime(i.last_opened_at),
// //         fmtDateTime(i.delivered_at),
// //         fmtDateTime(i.checked_in_at),
// //         i.notes ?? "",
// //       ]),
// //     ]);
// //   }

// //   const byId = (ids: Array<string | number>) => invitations.filter((i) => ids.includes(i.id));
// //   /** Dans une sélection, seulement celles que je peux modifier */
// //   const editableOf = (ids: Array<string | number>) => byId(ids).filter(canEdit);

// //   const statusCell = (inv: Invitation) => {
// //     if (inv.kind === "paper")
// //       return (
// //         <span className="flex min-w-0 flex-col items-start gap-0.5">
// //           {inv.delivered_at ? (
// //             <Badge tone="ok" size="sm" dot>
// //               Remise
// //             </Badge>
// //           ) : (
// //             <Badge tone="warn" size="sm" dot>
// //               À remettre
// //             </Badge>
// //           )}
// //           {inv.open_count > 0 ? (
// //             <span className="ui-trunc text-xs text-ok-ink" data-tip={`Dernière ouverture : ${fmtDateTime(inv.last_opened_at)}`}>
// //               Lien ouvert{inv.open_count > 1 ? ` · ${inv.open_count}×` : ""}
// //             </span>
// //           ) : inv.sent_at ? (
// //             <span className="ui-trunc text-xs text-muted">WhatsApp · {timeAgo(inv.sent_at)}</span>
// //           ) : null}
// //         </span>
// //       );
// //     if (inv.open_count > 0)
// //       return (
// //         <span className="flex min-w-0 flex-col" data-tip={`Dernière ouverture : ${fmtDateTime(inv.last_opened_at)}`}>
// //           <span className="text-[13px] font-medium text-ok-ink">Ouvert{inv.open_count > 1 ? ` · ${inv.open_count}×` : ""}</span>
// //           <span className="ui-trunc text-xs text-muted">{timeAgo(inv.last_opened_at)}</span>
// //         </span>
// //       );
// //     if (inv.sent_at)
// //       return (
// //         <span className="flex min-w-0 flex-col">
// //           <span className="text-[13px] font-medium text-warn-ink">Envoyé</span>
// //           <span className="ui-trunc text-xs text-muted">{timeAgo(inv.sent_at)}</span>
// //         </span>
// //       );
// //     return <span className="text-[13px] text-muted">Non envoyé</span>;
// //   };

// //   // NB : on masque les colonnes secondaires avec `hide` (appliqué à l'en-tête ET aux cellules).
// //   // Largeurs : la colonne « Invité » avait une largeur libre et absorbait tout l'espace ;
// //   // elle est maintenant bornée et les autres colonnes ont une largeur fixe.
// //   const columns: Column<Invitation>[] = [
// //     {
// //       key: "name",
// //       header: "Invité",
// //       mobile: "title",
// //       width: "240px",
// //       sort: (r) => norm(displayName(r)),
// //       cell: (r) => (
// //         <div className="flex min-w-0 max-w-full items-center gap-2.5">
// //           {r.kind === "digital" ? <OpenDot inv={r} /> : <KindIcon kind="paper" size={13} />}
// //           <div className="flex min-w-0 flex-col">
// //             <button
// //               type="button"
// //               onClick={() => openEdit(r)}
// //               className="ui-trunc max-w-full cursor-pointer border-0 bg-transparent p-0 text-left text-sm font-medium text-ink hover:text-accent-700"
// //             >
// //               {displayName(r)}
// //             </button>
// //             <span className="ui-dt-desktop ui-trunc text-xs text-muted">
// //               {CATEGORY_LABEL[r.category]} · {r.places} pl.
// //               {r.checked_in_at ? " · présent" : ""}
// //             </span>
// //             <span className="ui-dt-mobile ui-trunc items-center gap-1.5 text-xs text-muted">
// //               <span>{r.places} pl.</span>
// //               {r.table_id && <span className="text-accent-700">· {tableById.get(r.table_id)?.name}</span>}
// //               {r.checked_in_at && <span className="text-ok-ink">· présent</span>}
// //             </span>
// //           </div>
// //         </div>
// //       ),
// //     },
// //     {
// //       key: "status",
// //       header: "Statut",
// //       width: "150px",
// //       hide: "md",
// //       sort: (r) => (r.kind === "paper" ? (r.delivered_at ? 1 : 0) : r.open_count > 0 ? 2 + r.open_count : r.sent_at ? 1 : 0),
// //       cell: statusCell,
// //     },
// //     {
// //       // Le code n'est pas affiché sur mobile
// //       key: "code",
// //       header: "Code",
// //       hide: "md",
// //       width: "100px",
// //       sort: (r) => r.code,
// //       cell: (r) => (
// //         <span className="max-md:hidden">
// //           <button type="button" onClick={() => actions.copyCode(r)} data-tip="Copier le code" className="cursor-pointer border-0 bg-transparent p-0">
// //             <CodeChip code={r.code} />
// //           </button>
// //         </span>
// //       ),
// //     },
// //     ...(tab === "all"
// //       ? [{ key: "kind", header: "Type", width: "120px", hide: "md" as const, sort: (r: Invitation) => r.kind, cell: (r: Invitation) => <KindBadge kind={r.kind} /> }]
// //       : []),
// //     {
// //       key: "table",
// //       header: "Table",
// //       hide: "md",
// //       width: "180px",
// //       sort: (r) => (r.table_id ? norm(tableById.get(r.table_id)?.name ?? "") : "~"),
// //       cell: (r) =>
// //         canEdit(r) ? (
// //           <Select
// //             variant="sm"
// //             aria-label={`Table de ${displayName(r)}`}
// //             value={r.table_id ?? ""}
// //             placeholder="Sans table"
// //             onChange={(v) => actions.setTable([r.id], v || null)}
// //             options={[{ value: "", label: "— Sans table —" }, ...tables.map((t) => ({ value: t.id, label: t.name }))]}
// //           />
// //         ) : (
// //           <span className="ui-trunc text-[13px] text-muted">{r.table_id ? tableById.get(r.table_id)?.name ?? "—" : "Sans table"}</span>
// //         ),
// //     },
// //     {
// //       key: "creator",
// //       header: "Créée par",
// //       width: "160px",
// //       hide: "lg",
// //       sort: (r) => norm(r.created_by ? profileById.get(r.created_by)?.full_name ?? "" : "~"),
// //       cell: (r) => {
// //         const p = r.created_by ? profileById.get(r.created_by) : null;
// //         if (!p) return <span className="text-xs text-faint">—</span>;
// //         // Créée par moi : rien à afficher
// //         if (p.id === me?.id) return null;
// //         const n = p.full_name || p.email;
// //         return (
// //           <span className="flex min-w-0 items-center gap-2">
// //             <Avatar initials={initials(n)} size="xs" tone="gray" />
// //             <span className="ui-trunc text-[13px]">{n}</span>
// //           </span>
// //         );
// //       },
// //     },
// //     {
// //       key: "actions",
// //       header: "",
// //       width: "170px",
// //       align: "right",
// //       mobile: "aside",
// //       cell: (r) => {
// //         const own = canEdit(r);
// //         return (
// //           <div className="flex items-center justify-end gap-2.5">
// //             {/* WhatsApp : numérique ET papier (une carte papier peut aussi être envoyée en numérique) */}
// //             {own && <WhatsAppButton size={30} onClick={() => actions.sendWhatsApp(r)} />}
// //             {own && r.kind === "paper" && <IconButton icon="print" label="Imprimer la carte" onClick={() => actions.print([r.id])} />}
// //             {own && (
// //               <span className="ui-dt-desktop inline-flex">
// //                 <IconButton icon="edit" label="Modifier" onClick={() => openEdit(r)} />
// //               </span>
// //             )}
// //             <DropdownMenu label={`Actions pour ${displayName(r)}`} trigger={(p) => <IconButton {...p} icon="more" label={`Plus d'actions : ${displayName(r)}`} />}>
// //               {(close) => (
// //                 <>
// //                   {own && (
// //                     <MenuItem onSelect={() => { close(); actions.sendWhatsApp(r); }}>
// //                       <span className="inline-flex items-center gap-2"><WhatsAppIcon size={14} /> Envoyer sur WhatsApp</span>
// //                     </MenuItem>
// //                   )}
// //                   {own && (
// //                     <MenuItem icon="edit" onSelect={() => { close(); openEdit(r); }}>
// //                       Modifier
// //                     </MenuItem>
// //                   )}
// //                   <MenuItem icon="link" onSelect={() => { close(); actions.copyLink(r); }}>
// //                     Copier le lien
// //                   </MenuItem>
// //                   <MenuItem icon="eye" onSelect={() => { close(); actions.preview(r); }}>
// //                     Voir l&apos;invitation
// //                   </MenuItem>
// //                   {own && (
// //                     <>
// //                       <MenuSeparator />
// //                       <MenuItem icon="trash" danger onSelect={() => { close(); remove([r]); }}>
// //                         Supprimer
// //                       </MenuItem>
// //                     </>
// //                   )}
// //                 </>
// //               )}
// //             </DropdownMenu>
// //           </div>
// //         );
// //       },
// //     },
// //   ];

// //   return (
// //     <Page>
// //       <PageHeader
// //         title="Invitations"
// //         subtitle={`${scope === "mine" ? "Mes invitations" : creator !== "all" ? "Filtrées par créateur" : "Toutes les invitations"} • ${scoped.length} invitation${scoped.length > 1 ? "s" : ""} • ${scopedPlaces} places`}
// //         actions={
// //           <>
// //             <Button variant="secondary" size="md" icon="download" onClick={() => exportCsv(rows)}>
// //               Exporter
// //             </Button>
// //             <Button size="md" icon="plus" onClick={openCreate}>
// //               Nouvelle invitation
// //             </Button>
// //           </>
// //         }
// //       />

// //       <StatLine
// //         className="max-sm:hidden"
// //         items={[
// //           { icon: "link", value: counts.digital, label: "Numériques" },
// //           { icon: "file", value: counts.paper, label: "Papier" },
// //           { value: scoped.filter((i) => i.sent_at || i.open_count > 0).length, label: "Envoyées", tone: "warn" },
// //           { value: scoped.filter((i) => i.open_count > 0).length, label: "Ouvertes", tone: "ok" },
// //           { value: scoped.filter((i) => !i.table_id).length, label: "Sans table", tone: "bad" },
// //         ]}
// //       />

// //       <Tabs
// //         label="Type d'invitation"
// //         value={tab}
// //         onChange={(v) => {
// //           setTab(v);
// //           setStatusF("all");
// //         }}
// //         items={[
// //           { value: "digital", label: "Numériques", icon: "link", count: counts.digital },
// //           { value: "paper", label: "Papier", icon: "file", count: counts.paper },
// //           { value: "all", label: "Toutes", icon: "list", count: counts.all },
// //           { value: "tables", label: "Par table", icon: "table", count: tables.length },
// //         ]}
// //       />

// //       {tab === "tables" ? (
// //         <ByTableView list={scoped} onEdit={openEdit} />
// //       ) : (
// //         <TableLoading isLoading={loading} hasRows={invitations.length > 0}>
// //           <DataTable
// //             key={tab}
// //             caption="Liste des invitations"
// //             rows={rows}
// //             columns={columns}
// //             getId={(r) => r.id}
// //             itemLabel={["invitation", "invitations"]}
// //             defaultSort={{ key: "name", dir: 1 }}
// //             perPageOptions={[10, 25, 50, 100]}
// //             defaultPerPage={25}
// //             summary={(list) => `${list.reduce((s, i) => s + i.places, 0)} places sur cette sélection`}
// //             toolbar={
// //               <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
// //                 <div className="flex min-w-0 items-center gap-2 sm:contents">
// //                   <InputGroup
// //                     icon="search"
// //                     placeholder="Nom, code, table…"
// //                     aria-label="Rechercher une invitation"
// //                     value={q}
// //                     onChange={(e) => setQ(e.target.value)}
// //                     wrapClassName="w-full min-w-0 sm:max-w-[320px]"
// //                   />
// //                   <span className="shrink-0 sm:hidden">
// //                     <Button variant="secondary" size="md" onClick={() => setShowFilters((v) => !v)}>
// //                       {showFilters ? "Masquer" : filtersOn ? "Filtres •" : "Filtres"}
// //                     </Button>
// //                   </span>
// //                 </div>
// //                 <div className={`${showFilters ? "" : "max-sm:hidden"} sm:ml-auto`}>
// //                   <Segmented
// //                     label="Voir"
// //                     value={scope}
// //                     onChange={changeScope}
// //                     items={[
// //                       { value: "mine", label: `Mes invitations (${counts.mine})`, icon: "user" },
// //                       { value: "all", label: "Toutes", icon: "users" },
// //                     ]}
// //                   />
// //                 </div>
// //               </div>
// //             }
// //             filters={
// //               <div className={showFilters ? "contents" : "max-sm:hidden sm:contents"}>
// //                 {scope === "all" && (
// //                   <Select variant="filter" prefix="Créée par : " aria-label="Créée par" value={creator} onChange={setCreator} options={creatorOptions} />
// //                 )}
// //                 <Select
// //                   variant="filter"
// //                   prefix="Table : "
// //                   aria-label="Table"
// //                   value={tableF}
// //                   onChange={setTableF}
// //                   options={[{ value: "all", label: "Toutes" }, { value: "none", label: "Sans table" }, ...tables.map((t) => ({ value: t.id, label: t.name }))]}
// //                 />
// //                 <Select variant="filter" prefix="Statut : " aria-label="Statut" value={statusF} onChange={(v) => setStatusF(v as Status)} options={statusOptions} />
// //                 <Select
// //                   variant="filter"
// //                   prefix="Catégorie : "
// //                   aria-label="Catégorie"
// //                   value={catF}
// //                   onChange={setCatF}
// //                   options={[
// //                     { value: "all", label: "Toutes" },
// //                     { value: "solo", label: "Solo" },
// //                     { value: "couple", label: "Couple" },
// //                   ]}
// //                 />
// //                 {filtersOn && (
// //                   <Button
// //                     variant="ghost"
// //                     size="sm"
// //                     icon="x"
// //                     onClick={() => {
// //                       setTableF("all");
// //                       setStatusF("all");
// //                       setCatF("all");
// //                       setCreator("all");
// //                       setQ("");
// //                     }}
// //                   >
// //                     Effacer les filtres
// //                   </Button>
// //                 )}
// //               </div>
// //             }
// //             bulkActions={(ids, clear) => {
// //               // Les actions de masse ne touchent que mes propres invitations
// //               const mine = editableOf(ids);
// //               if (mine.length === 0) {
// //                 return <span className="text-xs text-muted">Vous ne pouvez agir que sur vos propres invitations.</span>;
// //               }
// //               const mineIds = mine.map((r) => r.id);
// //               const withPaper = mine.filter((r) => r.kind === "paper");
// //               return (
// //                 <>
// //                   <button type="button" className="inline-flex items-center gap-1" onClick={() => setAssignIds(mineIds.map(String))}>
// //                     <Icon name="table" size={14} /> Table
// //                   </button>
// //                   <button
// //                     type="button"
// //                     className="inline-flex items-center gap-1"
// //                     onClick={async () => {
// //                       await actions.markSent(mineIds);
// //                       clear();
// //                     }}
// //                   >
// //                     <Icon name="check" size={14} /> Marquer envoyées
// //                   </button>
// //                   {withPaper.length > 0 && (
// //                     <button type="button" className="inline-flex items-center gap-1" onClick={() => actions.print(withPaper.map((r) => String(r.id)))}>
// //                       <Icon name="print" size={14} /> Imprimer
// //                     </button>
// //                   )}
// //                   <button type="button" className="inline-flex items-center gap-1" onClick={() => exportCsv(byId(ids))}>
// //                     <Icon name="download" size={14} /> CSV
// //                   </button>
// //                   <button type="button" className="inline-flex items-center gap-1" onClick={() => remove(mine, clear)}>
// //                     <Icon name="trash" size={14} /> Supprimer
// //                   </button>
// //                 </>
// //               );
// //             }}
// //             empty={
// //               <EmptyState
// //                 icon={scope === "mine" ? "user" : tab === "paper" ? "file" : "mail"}
// //                 title={
// //                   invitations.length === 0
// //                     ? "Aucune invitation pour l'instant"
// //                     : scope === "mine" && counts.mine === 0
// //                       ? "Vous n'avez encore créé aucune invitation"
// //                       : "Aucune invitation ne correspond"
// //                 }
// //                 action={
// //                   invitations.length === 0 || (scope === "mine" && counts.mine === 0) ? (
// //                     <Button size="md" icon="plus" onClick={openCreate}>
// //                       Nouvelle invitation
// //                     </Button>
// //                   ) : (
// //                     <Button variant="secondary" size="md" onClick={() => changeScope("all")}>
// //                       Voir toutes les invitations
// //                     </Button>
// //                   )
// //                 }
// //               >
// //                 {invitations.length === 0 ? "Créez la première : un code unique à 6 chiffres sera généré." : "Modifiez la recherche ou les filtres."}
// //               </EmptyState>
// //             }
// //           />
// //         </TableLoading>
// //       )}

// //       {tab !== "tables" && (
// //         <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
// //           <span className="flex items-center gap-1.5">
// //             <span className="size-2 rounded-full border border-line-strong" /> Non envoyé
// //           </span>
// //           <span className="flex items-center gap-1.5">
// //             <span className="size-2 rounded-full bg-warn" /> Envoyé
// //           </span>
// //           <span className="flex items-center gap-1.5">
// //             <span className="size-2 rounded-full bg-ok" /> Lien ouvert
// //           </span>
// //         </div>
// //       )}

// //       <InvitationForm open={formOpen} onClose={() => setFormOpen(false)} editing={editing} defaultKind={tab === "paper" ? "paper" : "digital"} />
// //       <AssignTableDialog ids={assignIds} onClose={() => setAssignIds(null)} />
// //       {dialog}
// //     </Page>
// //   );
// // }

// // /** Choisir une table pour plusieurs invitations à la fois */
// // function AssignTableDialog({ ids, onClose }: { ids: string[] | null; onClose: () => void }) {
// //   const { tables, invitations } = useStore();
// //   const actions = useInvitationActions();
// //   const [table, setTable] = useState("");
// //   const [busy, setBusy] = useState(false);
// //   useEffect(() => setTable(""), [ids]);
// //   const places = invitations.filter((i) => ids?.includes(i.id)).reduce((s, i) => s + i.places, 0);

// //   return (
// //     <Dialog open={!!ids} onClose={onClose} size="sm" aria-label="Assigner une table">
// //       <DialogHeader title="Assigner une table" description={`${ids?.length ?? 0} invitation(s) · ${places} place(s)`} onClose={onClose} />
// //       <DialogBody>
// //         <Field label="Table">
// //           <Select
// //             value={table}
// //             onChange={setTable}
// //             placeholder="Choisir une table"
// //             options={[{ value: "__none", label: "— Retirer la table —" }, ...tables.map((t) => ({ value: t.id, label: t.name, meta: `${t.capacity} places` }))]}
// //           />
// //         </Field>
// //       </DialogBody>
// //       <DialogFooter>
// //         <Button variant="secondary" size="md" onClick={onClose}>
// //           Annuler
// //         </Button>
// //         <Button
// //           size="md"
// //           icon="check"
// //           disabled={!table}
// //           loading={busy}
// //           onClick={async () => {
// //             if (!ids) return;
// //             setBusy(true);
// //             await actions.setTable(ids, table === "__none" ? null : table);
// //             setBusy(false);
// //             onClose();
// //           }}
// //         >
// //           Appliquer
// //         </Button>
// //       </DialogFooter>
// //     </Dialog>
// //   );
// // }


// // src/app/admin/invitations/page.tsx
// "use client";

// import { Suspense, useEffect, useMemo, useState } from "react";
// import { useSearchParams } from "next/navigation";
// import {
//   Avatar,
//   Badge,
//   Button,
//   DataTable,
//   Dialog,
//   DialogBody,
//   DialogFooter,
//   DialogHeader,
//   DropdownMenu,
//   EmptyState,
//   Field,
//   Icon,
//   IconButton,
//   InputGroup,
//   MenuItem,
//   MenuSeparator,
//   Segmented,
//   Select,
//   StatLine,
//   TableLoading,
//   Tabs,
//   initials,
//   norm,
//   useConfirm,
//   useNotify,
//   type Column,
// } from "@/components/my-ui";
// import { Gate, Page, PageHeader } from "@/components/admin/Gate";
// import { ByTableView } from "@/components/invitations/ByTableView";
// import { InvitationForm } from "@/components/invitations/InvitationForm";
// import { CATEGORY_LABEL, CodeChip, KindBadge, KindIcon, OpenDot, WhatsAppButton, WhatsAppIcon } from "@/components/invitations/bits";
// import { useInvitationActions } from "@/components/invitations/useInvitationActions";
// import { useStore } from "@/lib/store";
// import type { Invitation, InvitationKind } from "@/lib/types";
// import { displayName, downloadCsv, fmtDateTime, inviteUrl, timeAgo } from "@/lib/utils";

// type Tab = InvitationKind | "all" | "tables";
// type Scope = "all" | "mine";
// type Status = "all" | "unsent" | "sent" | "opened" | "delivered" | "undelivered" | "present";

// export default function InvitationsRoute() {
//   return (
//     <Gate need="manage">
//       <Suspense>
//         <InvitationsPage />
//       </Suspense>
//     </Gate>
//   );
// }

// function InvitationsPage() {
//   const params = useSearchParams();
//   const { invitations, tables, tableById, profiles, profileById, me, loading, deleteInvitations } = useStore();
//   const actions = useInvitationActions();
//   const toast = useNotify();
//   const { confirm, dialog } = useConfirm();

//   // Par défaut : « Mes invitations » (sauf si l'URL demande autre chose)
//   const [tab, setTab] = useState<Tab>((params.get("kind") as Tab) || "digital");
//   const [scope, setScope] = useState<Scope>(params.get("scope") === "all" || params.get("creator") ? "all" : "mine");
//   const [creator, setCreator] = useState<string>(params.get("creator") || "all");
//   const [tableF, setTableF] = useState<string>(params.get("table") || "all");
//   const [statusF, setStatusF] = useState<Status>("all");
//   const [catF, setCatF] = useState<string>("all");
//   const [q, setQ] = useState("");
//   const [formOpen, setFormOpen] = useState(false);
//   const [editing, setEditing] = useState<Invitation | null>(null);
//   const [assignIds, setAssignIds] = useState<string[] | null>(null);
//   // Mobile : filtres masqués par défaut, affichés avec le bouton « Filtres »
//   const [showFilters, setShowFilters] = useState(false);

//   const changeScope = (v: Scope) => {
//     setScope(v);
//     setCreator("all");
//   };

//   // Seul le créateur (ou un admin) peut modifier / supprimer / envoyer une invitation
//   const isAdmin = me?.role === "admin";
//   const canEdit = (i: Invitation) => isAdmin || (!!me && i.created_by === me.id);

//   // Périmètre : toutes / les miennes / celles d'une personne
//   const scoped = useMemo(() => {
//     if (scope === "mine") return invitations.filter((i) => i.created_by === me?.id);
//     if (creator === "none") return invitations.filter((i) => !i.created_by);
//     if (creator !== "all") return invitations.filter((i) => i.created_by === creator);
//     return invitations;
//   }, [invitations, scope, creator, me]);

//   const counts = useMemo(
//     () => ({
//       digital: scoped.filter((i) => i.kind === "digital").length,
//       paper: scoped.filter((i) => i.kind === "paper").length,
//       all: scoped.length,
//       mine: invitations.filter((i) => i.created_by === me?.id).length,
//     }),
//     [scoped, invitations, me],
//   );

//   const rows = useMemo(() => {
//     const needle = norm(q.trim());
//     return scoped.filter((i) => {
//       if (tab !== "all" && i.kind !== tab) return false;
//       if (tableF === "none" && i.table_id) return false;
//       if (tableF !== "all" && tableF !== "none" && i.table_id !== tableF) return false;
//       if (catF !== "all" && i.category !== catF) return false;
//       if (statusF === "unsent" && !(i.kind === "digital" && !i.sent_at && i.open_count === 0)) return false;
//       // « Envoyé » vaut aussi pour une carte papier envoyée en numérique via WhatsApp
//       if (statusF === "sent" && !(!!i.sent_at && i.open_count === 0)) return false;
//       if (statusF === "opened" && !(i.open_count > 0)) return false;
//       if (statusF === "delivered" && !(i.kind === "paper" && !!i.delivered_at)) return false;
//       if (statusF === "undelivered" && !(i.kind === "paper" && !i.delivered_at)) return false;
//       if (statusF === "present" && !i.checked_in_at) return false;
//       if (needle) {
//         const hay = norm(`${displayName(i)} ${i.code} ${i.table_id ? tableById.get(i.table_id)?.name ?? "" : ""}`);
//         if (!hay.includes(needle)) return false;
//       }
//       return true;
//     });
//   }, [scoped, tab, tableF, catF, statusF, q, tableById]);

//   const scopedPlaces = scoped.reduce((s, i) => s + i.places, 0);

//   const statusOptions = [
//     { value: "all", label: "Tous" },
//     ...(tab !== "paper" ? [{ value: "unsent", label: "Non envoyé", dot: "var(--line-strong)" }] : []),
//     { value: "sent", label: "Envoyé, non ouvert", dot: "var(--warn)" },
//     { value: "opened", label: "Ouvert", dot: "var(--ok)" },
//     ...(tab !== "digital"
//       ? [
//           { value: "delivered", label: "Carte remise", dot: "var(--ok)" },
//           { value: "undelivered", label: "Carte à remettre", dot: "var(--warn)" },
//         ]
//       : []),
//     { value: "present", label: "Présent le jour J" },
//   ];

//   const creatorOptions = [
//     { value: "all", label: "Tout le monde" },
//     ...profiles.map((p) => ({
//       value: p.id,
//       label: p.id === me?.id ? `${p.full_name || p.email} (moi)` : p.full_name || p.email,
//       avatar: initials(p.full_name || p.email),
//       meta: String(invitations.filter((i) => i.created_by === p.id).length),
//     })),
//     { value: "none", label: "Sans créateur" },
//   ];

//   const filtersOn = tableF !== "all" || statusF !== "all" || catF !== "all" || creator !== "all" || q !== "";

//   const openCreate = () => {
//     setEditing(null);
//     setFormOpen(true);
//   };
//   const openEdit = (inv: Invitation) => {
//     if (!canEdit(inv)) {
//       actions.preview(inv);
//       return;
//     }
//     setEditing(inv);
//     setFormOpen(true);
//   };

//   async function remove(list: Invitation[], clear?: () => void) {
//     const own = list.filter(canEdit);
//     if (own.length === 0) {
//       toast.error("Suppression impossible", { description: "Vous ne pouvez supprimer que vos propres invitations." });
//       return;
//     }
//     const ok = await confirm({
//       title: own.length > 1 ? `Supprimer ${own.length} invitations ?` : `Supprimer « ${displayName(own[0])} » ?`,
//       description: "Les codes associés ne fonctionneront plus. Action définitive.",
//       confirmLabel: "Supprimer",
//       tone: "danger",
//     });
//     if (!ok) return;
//     try {
//       await deleteInvitations(own.map((r) => r.id));
//       clear?.();
//       toast.success(own.length > 1 ? `${own.length} invitations supprimées` : "Invitation supprimée");
//     } catch (e) {
//       toast.error("Suppression impossible", { description: (e as Error).message });
//     }
//   }

//   function exportCsv(list: Invitation[]) {
//     downloadCsv(`invitations-${new Date().toISOString().slice(0, 10)}.csv`, [
//       ["Nom", "Catégorie", "Type", "Code", "Places", "Table", "Téléphone", "Lien", "Créée par", "Envoyé", "Ouvertures", "Dernière ouverture", "Remise", "Présent", "Notes"],
//       ...list.map((i) => [
//         displayName(i),
//         CATEGORY_LABEL[i.category],
//         i.kind === "digital" ? "Numérique" : "Papier",
//         i.code,
//         i.places,
//         i.table_id ? tableById.get(i.table_id)?.name ?? "" : "",
//         i.phone ?? "",
//         inviteUrl(i),
//         i.created_by ? profileById.get(i.created_by)?.full_name ?? "" : "",
//         fmtDateTime(i.sent_at),
//         i.open_count,
//         fmtDateTime(i.last_opened_at),
//         fmtDateTime(i.delivered_at),
//         fmtDateTime(i.checked_in_at),
//         i.notes ?? "",
//       ]),
//     ]);
//   }

//   const byId = (ids: Array<string | number>) => invitations.filter((i) => ids.includes(i.id));
//   /** Dans une sélection, seulement celles que je peux modifier */
//   const editableOf = (ids: Array<string | number>) => byId(ids).filter(canEdit);

//   const statusCell = (inv: Invitation) => {
//     if (inv.kind === "paper")
//       return (
//         <span className="flex min-w-0 flex-col items-start gap-0.5">
//           {inv.delivered_at ? (
//             <Badge tone="ok" size="sm" dot>
//               Remise
//             </Badge>
//           ) : (
//             <Badge tone="warn" size="sm" dot>
//               À remettre
//             </Badge>
//           )}
//           {inv.open_count > 0 ? (
//             <span className="ui-trunc text-xs text-ok-ink" data-tip={`Dernière ouverture : ${fmtDateTime(inv.last_opened_at)}`}>
//               Lien ouvert{inv.open_count > 1 ? ` · ${inv.open_count}×` : ""}
//             </span>
//           ) : inv.sent_at ? (
//             <span className="ui-trunc text-xs text-muted">WhatsApp · {timeAgo(inv.sent_at)}</span>
//           ) : null}
//         </span>
//       );
//     if (inv.open_count > 0)
//       return (
//         <span className="flex min-w-0 flex-col" data-tip={`Dernière ouverture : ${fmtDateTime(inv.last_opened_at)}`}>
//           <span className="text-[13px] font-medium text-ok-ink">Ouvert{inv.open_count > 1 ? ` · ${inv.open_count}×` : ""}</span>
//           <span className="ui-trunc text-xs text-muted">{timeAgo(inv.last_opened_at)}</span>
//         </span>
//       );
//     if (inv.sent_at)
//       return (
//         <span className="flex min-w-0 flex-col">
//           <span className="text-[13px] font-medium text-warn-ink">Envoyé</span>
//           <span className="ui-trunc text-xs text-muted">{timeAgo(inv.sent_at)}</span>
//         </span>
//       );
//     return <span className="text-[13px] text-muted">Non envoyé</span>;
//   };

//   // NB : on masque les colonnes secondaires avec `hide` (appliqué à l'en-tête ET aux cellules).
//   // Largeurs : la colonne « Invité » avait une largeur libre et absorbait tout l'espace ;
//   // elle est maintenant bornée et les autres colonnes ont une largeur fixe.
//   const columns: Column<Invitation>[] = [
//     {
//       key: "name",
//       header: "Invité",
//       mobile: "title",
//       width: "240px",
//       sort: (r) => norm(displayName(r)),
//       cell: (r) => (
//         <div className="flex min-w-0 max-w-full items-center gap-2.5">
//           {r.kind === "digital" ? <OpenDot inv={r} /> : <KindIcon kind="paper" size={13} />}
//           <div className="flex min-w-0 flex-col">
//             <button
//               type="button"
//               onClick={() => openEdit(r)}
//               className="ui-trunc max-w-full cursor-pointer border-0 bg-transparent p-0 text-left text-sm font-medium text-ink hover:text-accent-700"
//             >
//               {displayName(r)}
//             </button>
//             <span className="ui-dt-desktop ui-trunc text-xs text-muted">
//               {CATEGORY_LABEL[r.category]} · {r.places} pl.
//               {r.checked_in_at ? " · présent" : ""}
//             </span>
//             <span className="ui-dt-mobile ui-trunc items-center gap-1.5 text-xs text-muted">
//               <span>{r.places} pl.</span>
//               {r.table_id && <span className="text-accent-700">· {tableById.get(r.table_id)?.name}</span>}
//               {r.checked_in_at && <span className="text-ok-ink">· présent</span>}
//             </span>
//           </div>
//         </div>
//       ),
//     },
//     {
//       key: "status",
//       header: "Statut",
//       width: "150px",
//       hide: "md",
//       sort: (r) => (r.kind === "paper" ? (r.delivered_at ? 1 : 0) : r.open_count > 0 ? 2 + r.open_count : r.sent_at ? 1 : 0),
//       cell: statusCell,
//     },
//     {
//       // Le code est masqué sur mobile uniquement
//       key: "code",
//       header: "Code",
//       hide: "md",
//       width: "100px",
//       sort: (r) => r.code,
//       cell: (r) => (
//         <span className="max-md:hidden">
//           <button type="button" onClick={() => actions.copyCode(r)} data-tip="Copier le code" className="cursor-pointer border-0 bg-transparent p-0">
//             <CodeChip code={r.code} />
//           </button>
//         </span>
//       ),
//     },
//     ...(tab === "all"
//       ? [{ key: "kind", header: "Type", width: "120px", hide: "md" as const, sort: (r: Invitation) => r.kind, cell: (r: Invitation) => <KindBadge kind={r.kind} /> }]
//       : []),
//     {
//       key: "table",
//       header: "Table",
//       hide: "md",
//       width: "180px",
//       sort: (r) => (r.table_id ? norm(tableById.get(r.table_id)?.name ?? "") : "~"),
//       cell: (r) =>
//         canEdit(r) ? (
//           <Select
//             variant="sm"
//             aria-label={`Table de ${displayName(r)}`}
//             value={r.table_id ?? ""}
//             placeholder="Sans table"
//             onChange={(v) => actions.setTable([r.id], v || null)}
//             options={[{ value: "", label: "— Sans table —" }, ...tables.map((t) => ({ value: t.id, label: t.name }))]}
//           />
//         ) : (
//           <span className="ui-trunc text-[13px] text-muted">{r.table_id ? tableById.get(r.table_id)?.name ?? "—" : "Sans table"}</span>
//         ),
//     },
//     {
//       key: "creator",
//       header: "Créée par",
//       width: "160px",
//       hide: "lg",
//       sort: (r) => norm(r.created_by ? profileById.get(r.created_by)?.full_name ?? "" : "~"),
//       cell: (r) => {
//         const p = r.created_by ? profileById.get(r.created_by) : null;
//         if (!p) return <span className="text-xs text-faint max-md:hidden">—</span>;
//         const n = p.full_name || p.email;
//         return (
//           <span className="flex min-w-0 items-center gap-2 max-md:hidden">
//             <Avatar initials={initials(n)} size="xs" tone={p.id === me?.id ? "accent" : "gray"} />
//             <span className="ui-trunc text-[13px]">{p.id === me?.id ? "Moi" : n}</span>
//           </span>
//         );
//       },
//     },
//     {
//       key: "actions",
//       header: "",
//       width: "170px",
//       align: "right",
//       mobile: "aside",
//       cell: (r) => {
//         const own = canEdit(r);
//         return (
//           <div className="flex items-center justify-end gap-2.5">
//             {/* WhatsApp : numérique ET papier (une carte papier peut aussi être envoyée en numérique) */}
//             {own && <WhatsAppButton size={30} onClick={() => actions.sendWhatsApp(r)} />}
//             {own && r.kind === "paper" && <IconButton icon="print" label="Imprimer la carte" onClick={() => actions.print([r.id])} />}
//             {own && (
//               <span className="ui-dt-desktop inline-flex">
//                 <IconButton icon="edit" label="Modifier" onClick={() => openEdit(r)} />
//               </span>
//             )}
//             <DropdownMenu label={`Actions pour ${displayName(r)}`} trigger={(p) => <IconButton {...p} icon="more" label={`Plus d'actions : ${displayName(r)}`} />}>
//               {(close) => (
//                 <>
//                   {own && (
//                     <MenuItem onSelect={() => { close(); actions.sendWhatsApp(r); }}>
//                       <span className="inline-flex items-center gap-2"><WhatsAppIcon size={14} /> Envoyer sur WhatsApp</span>
//                     </MenuItem>
//                   )}
//                   {own && (
//                     <MenuItem icon="edit" onSelect={() => { close(); openEdit(r); }}>
//                       Modifier
//                     </MenuItem>
//                   )}
//                   <MenuItem icon="link" onSelect={() => { close(); actions.copyLink(r); }}>
//                     Copier le lien
//                   </MenuItem>
//                   <MenuItem icon="eye" onSelect={() => { close(); actions.preview(r); }}>
//                     Voir l&apos;invitation
//                   </MenuItem>
//                   {own && (
//                     <>
//                       <MenuSeparator />
//                       <MenuItem icon="trash" danger onSelect={() => { close(); remove([r]); }}>
//                         Supprimer
//                       </MenuItem>
//                     </>
//                   )}
//                 </>
//               )}
//             </DropdownMenu>
//           </div>
//         );
//       },
//     },
//   ];

//   return (
//     <Page>
//       <PageHeader
//         title="Invitations"
//         subtitle={`${scope === "mine" ? "Mes invitations" : creator !== "all" ? "Filtrées par créateur" : "Toutes les invitations"} • ${scoped.length} invitation${scoped.length > 1 ? "s" : ""} • ${scopedPlaces} places`}
//         actions={
//           <>
//             <Button variant="secondary" size="md" icon="download" onClick={() => exportCsv(rows)}>
//               Exporter
//             </Button>
//             <Button size="md" icon="plus" onClick={openCreate}>
//               Nouvelle invitation
//             </Button>
//           </>
//         }
//       />

//       <StatLine
//         className="max-sm:hidden"
//         items={[
//           { icon: "link", value: counts.digital, label: "Numériques" },
//           { icon: "file", value: counts.paper, label: "Papier" },
//           { value: scoped.filter((i) => i.sent_at || i.open_count > 0).length, label: "Envoyées", tone: "warn" },
//           { value: scoped.filter((i) => i.open_count > 0).length, label: "Ouvertes", tone: "ok" },
//           { value: scoped.filter((i) => !i.table_id).length, label: "Sans table", tone: "bad" },
//         ]}
//       />

//       <Tabs
//         label="Type d'invitation"
//         value={tab}
//         onChange={(v) => {
//           setTab(v);
//           setStatusF("all");
//         }}
//         items={[
//           { value: "digital", label: "Numériques", icon: "link", count: counts.digital },
//           { value: "paper", label: "Papier", icon: "file", count: counts.paper },
//           { value: "all", label: "Toutes", icon: "list", count: counts.all },
//           { value: "tables", label: "Par table", icon: "table", count: tables.length },
//         ]}
//       />

//       {tab === "tables" ? (
//         <ByTableView list={scoped} onEdit={openEdit} />
//       ) : (
//         <TableLoading isLoading={loading} hasRows={invitations.length > 0}>
//           <DataTable
//             key={tab}
//             caption="Liste des invitations"
//             rows={rows}
//             columns={columns}
//             getId={(r) => r.id}
//             itemLabel={["invitation", "invitations"]}
//             defaultSort={{ key: "name", dir: 1 }}
//             perPageOptions={[10, 25, 50, 100]}
//             defaultPerPage={25}
//             summary={(list) => `${list.reduce((s, i) => s + i.places, 0)} places sur cette sélection`}
//             toolbar={
//               <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
//                 <div className="flex min-w-0 items-center gap-2 sm:contents">
//                   <InputGroup
//                     icon="search"
//                     placeholder="Nom, code, table…"
//                     aria-label="Rechercher une invitation"
//                     value={q}
//                     onChange={(e) => setQ(e.target.value)}
//                     wrapClassName="w-full min-w-0 sm:max-w-[320px]"
//                   />
//                   <span className="shrink-0 sm:hidden">
//                     <Button variant="secondary" size="md" onClick={() => setShowFilters((v) => !v)}>
//                       {showFilters ? "Masquer" : filtersOn ? "Filtres •" : "Filtres"}
//                     </Button>
//                   </span>
//                 </div>
//                 <div className={`${showFilters ? "" : "max-sm:hidden"} sm:ml-auto`}>
//                   <Segmented
//                     label="Voir"
//                     value={scope}
//                     onChange={changeScope}
//                     items={[
//                       { value: "mine", label: `Mes invitations (${counts.mine})`, icon: "user" },
//                       { value: "all", label: "Toutes", icon: "users" },
//                     ]}
//                   />
//                 </div>
//               </div>
//             }
//             filters={
//               <div className={showFilters ? "contents" : "max-sm:hidden sm:contents"}>
//                 {scope === "all" && (
//                   <Select variant="filter" prefix="Créée par : " aria-label="Créée par" value={creator} onChange={setCreator} options={creatorOptions} />
//                 )}
//                 <Select
//                   variant="filter"
//                   prefix="Table : "
//                   aria-label="Table"
//                   value={tableF}
//                   onChange={setTableF}
//                   options={[{ value: "all", label: "Toutes" }, { value: "none", label: "Sans table" }, ...tables.map((t) => ({ value: t.id, label: t.name }))]}
//                 />
//                 <Select variant="filter" prefix="Statut : " aria-label="Statut" value={statusF} onChange={(v) => setStatusF(v as Status)} options={statusOptions} />
//                 <Select
//                   variant="filter"
//                   prefix="Catégorie : "
//                   aria-label="Catégorie"
//                   value={catF}
//                   onChange={setCatF}
//                   options={[
//                     { value: "all", label: "Toutes" },
//                     { value: "solo", label: "Solo" },
//                     { value: "couple", label: "Couple" },
//                   ]}
//                 />
//                 {filtersOn && (
//                   <Button
//                     variant="ghost"
//                     size="sm"
//                     icon="x"
//                     onClick={() => {
//                       setTableF("all");
//                       setStatusF("all");
//                       setCatF("all");
//                       setCreator("all");
//                       setQ("");
//                     }}
//                   >
//                     Effacer les filtres
//                   </Button>
//                 )}
//               </div>
//             }
//             bulkActions={(ids, clear) => {
//               // Les actions de masse ne touchent que mes propres invitations
//               const mine = editableOf(ids);
//               if (mine.length === 0) {
//                 return <span className="text-xs text-muted">Vous ne pouvez agir que sur vos propres invitations.</span>;
//               }
//               const mineIds = mine.map((r) => r.id);
//               const withPaper = mine.filter((r) => r.kind === "paper");
//               return (
//                 <>
//                   <button type="button" className="inline-flex items-center gap-1" onClick={() => setAssignIds(mineIds.map(String))}>
//                     <Icon name="table" size={14} /> Table
//                   </button>
//                   <button
//                     type="button"
//                     className="inline-flex items-center gap-1"
//                     onClick={async () => {
//                       await actions.markSent(mineIds);
//                       clear();
//                     }}
//                   >
//                     <Icon name="check" size={14} /> Marquer envoyées
//                   </button>
//                   {withPaper.length > 0 && (
//                     <button type="button" className="inline-flex items-center gap-1" onClick={() => actions.print(withPaper.map((r) => String(r.id)))}>
//                       <Icon name="print" size={14} /> Imprimer
//                     </button>
//                   )}
//                   <button type="button" className="inline-flex items-center gap-1" onClick={() => exportCsv(byId(ids))}>
//                     <Icon name="download" size={14} /> CSV
//                   </button>
//                   <button type="button" className="inline-flex items-center gap-1" onClick={() => remove(mine, clear)}>
//                     <Icon name="trash" size={14} /> Supprimer
//                   </button>
//                 </>
//               );
//             }}
//             empty={
//               <EmptyState
//                 icon={scope === "mine" ? "user" : tab === "paper" ? "file" : "mail"}
//                 title={
//                   invitations.length === 0
//                     ? "Aucune invitation pour l'instant"
//                     : scope === "mine" && counts.mine === 0
//                       ? "Vous n'avez encore créé aucune invitation"
//                       : "Aucune invitation ne correspond"
//                 }
//                 action={
//                   invitations.length === 0 || (scope === "mine" && counts.mine === 0) ? (
//                     <Button size="md" icon="plus" onClick={openCreate}>
//                       Nouvelle invitation
//                     </Button>
//                   ) : (
//                     <Button variant="secondary" size="md" onClick={() => changeScope("all")}>
//                       Voir toutes les invitations
//                     </Button>
//                   )
//                 }
//               >
//                 {invitations.length === 0 ? "Créez la première : un code unique à 6 chiffres sera généré." : "Modifiez la recherche ou les filtres."}
//               </EmptyState>
//             }
//           />
//         </TableLoading>
//       )}

//       {tab !== "tables" && (
//         <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
//           <span className="flex items-center gap-1.5">
//             <span className="size-2 rounded-full border border-line-strong" /> Non envoyé
//           </span>
//           <span className="flex items-center gap-1.5">
//             <span className="size-2 rounded-full bg-warn" /> Envoyé
//           </span>
//           <span className="flex items-center gap-1.5">
//             <span className="size-2 rounded-full bg-ok" /> Lien ouvert
//           </span>
//         </div>
//       )}

//       <InvitationForm open={formOpen} onClose={() => setFormOpen(false)} editing={editing} defaultKind={tab === "paper" ? "paper" : "digital"} />
//       <AssignTableDialog ids={assignIds} onClose={() => setAssignIds(null)} />
//       {dialog}
//     </Page>
//   );
// }

// /** Choisir une table pour plusieurs invitations à la fois */
// function AssignTableDialog({ ids, onClose }: { ids: string[] | null; onClose: () => void }) {
//   const { tables, invitations } = useStore();
//   const actions = useInvitationActions();
//   const [table, setTable] = useState("");
//   const [busy, setBusy] = useState(false);
//   useEffect(() => setTable(""), [ids]);
//   const places = invitations.filter((i) => ids?.includes(i.id)).reduce((s, i) => s + i.places, 0);

//   return (
//     <Dialog open={!!ids} onClose={onClose} size="sm" aria-label="Assigner une table">
//       <DialogHeader title="Assigner une table" description={`${ids?.length ?? 0} invitation(s) · ${places} place(s)`} onClose={onClose} />
//       <DialogBody>
//         <Field label="Table">
//           <Select
//             value={table}
//             onChange={setTable}
//             placeholder="Choisir une table"
//             options={[{ value: "__none", label: "— Retirer la table —" }, ...tables.map((t) => ({ value: t.id, label: t.name, meta: `${t.capacity} places` }))]}
//           />
//         </Field>
//       </DialogBody>
//       <DialogFooter>
//         <Button variant="secondary" size="md" onClick={onClose}>
//           Annuler
//         </Button>
//         <Button
//           size="md"
//           icon="check"
//           disabled={!table}
//           loading={busy}
//           onClick={async () => {
//             if (!ids) return;
//             setBusy(true);
//             await actions.setTable(ids, table === "__none" ? null : table);
//             setBusy(false);
//             onClose();
//           }}
//         >
//           Appliquer
//         </Button>
//       </DialogFooter>
//     </Dialog>
//   );
// }
// src/app/admin/invitations/page.tsx
"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Avatar,
  Badge,
  Button,
  DataTable,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  DropdownMenu,
  EmptyState,
  Field,
  Icon,
  IconButton,
  InputGroup,
  MenuItem,
  MenuSeparator,
  Segmented,
  Select,
  StatLine,
  TableLoading,
  Tabs,
  initials,
  norm,
  useConfirm,
  useNotify,
  type Column,
} from "@/components/my-ui";
import { Gate, Page, PageHeader } from "@/components/admin/Gate";
import { ByTableView } from "@/components/invitations/ByTableView";
import { InvitationForm } from "@/components/invitations/InvitationForm";
import { CATEGORY_LABEL, CodeChip, KindBadge, KindIcon, OpenDot, WhatsAppButton, WhatsAppIcon } from "@/components/invitations/bits";
import { useInvitationActions } from "@/components/invitations/useInvitationActions";
import { useStore } from "@/lib/store";
import type { Invitation, InvitationKind } from "@/lib/types";
import { displayName, downloadCsv, fmtDateTime, inviteUrl, timeAgo } from "@/lib/utils";

type Tab = InvitationKind | "all" | "tables";
type Scope = "all" | "mine";
type Status = "all" | "unsent" | "sent" | "opened" | "delivered" | "undelivered" | "present";

export default function InvitationsRoute() {
  return (
    <Gate need="manage">
      <Suspense>
        <InvitationsPage />
      </Suspense>
    </Gate>
  );
}

function InvitationsPage() {
  const params = useSearchParams();
  const { invitations, tables, tableById, profiles, profileById, me, loading, deleteInvitations } = useStore();
  const actions = useInvitationActions();
  const toast = useNotify();
  const { confirm, dialog } = useConfirm();

  // Par défaut : « Mes invitations » (sauf si l'URL demande autre chose)
  const [tab, setTab] = useState<Tab>((params.get("kind") as Tab) || "digital");
  const [scope, setScope] = useState<Scope>(params.get("scope") === "all" || params.get("creator") ? "all" : "mine");
  const [creator, setCreator] = useState<string>(params.get("creator") || "all");
  const [tableF, setTableF] = useState<string>(params.get("table") || "all");
  const [statusF, setStatusF] = useState<Status>("all");
  const [catF, setCatF] = useState<string>("all");
  const [q, setQ] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Invitation | null>(null);
  const [assignIds, setAssignIds] = useState<string[] | null>(null);
  // Mobile : filtres masqués par défaut, affichés avec le bouton « Filtres »
  const [showFilters, setShowFilters] = useState(false);
  // Détection mobile (< 768px) : Code et « Créée par » sont retirés des colonnes sur mobile
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const changeScope = (v: Scope) => {
    setScope(v);
    setCreator("all");
  };

  // Seul le créateur (ou un admin) peut modifier / supprimer / envoyer une invitation
  const isAdmin = me?.role === "admin";
  const canEdit = (i: Invitation) => isAdmin || (!!me && i.created_by === me.id);

  // Périmètre : toutes / les miennes / celles d'une personne
  const scoped = useMemo(() => {
    if (scope === "mine") return invitations.filter((i) => i.created_by === me?.id);
    if (creator === "none") return invitations.filter((i) => !i.created_by);
    if (creator !== "all") return invitations.filter((i) => i.created_by === creator);
    return invitations;
  }, [invitations, scope, creator, me]);

  const counts = useMemo(
    () => ({
      digital: scoped.filter((i) => i.kind === "digital").length,
      paper: scoped.filter((i) => i.kind === "paper").length,
      all: scoped.length,
      mine: invitations.filter((i) => i.created_by === me?.id).length,
    }),
    [scoped, invitations, me],
  );

  const rows = useMemo(() => {
    const needle = norm(q.trim());
    return scoped.filter((i) => {
      if (tab !== "all" && i.kind !== tab) return false;
      if (tableF === "none" && i.table_id) return false;
      if (tableF !== "all" && tableF !== "none" && i.table_id !== tableF) return false;
      if (catF !== "all" && i.category !== catF) return false;
      if (statusF === "unsent" && !(i.kind === "digital" && !i.sent_at && i.open_count === 0)) return false;
      // « Envoyé » vaut aussi pour une carte papier envoyée en numérique via WhatsApp
      if (statusF === "sent" && !(!!i.sent_at && i.open_count === 0)) return false;
      if (statusF === "opened" && !(i.open_count > 0)) return false;
      if (statusF === "delivered" && !(i.kind === "paper" && !!i.delivered_at)) return false;
      if (statusF === "undelivered" && !(i.kind === "paper" && !i.delivered_at)) return false;
      if (statusF === "present" && !i.checked_in_at) return false;
      if (needle) {
        const hay = norm(`${displayName(i)} ${i.code} ${i.table_id ? tableById.get(i.table_id)?.name ?? "" : ""}`);
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [scoped, tab, tableF, catF, statusF, q, tableById]);

  const scopedPlaces = scoped.reduce((s, i) => s + i.places, 0);

  const statusOptions = [
    { value: "all", label: "Tous" },
    ...(tab !== "paper" ? [{ value: "unsent", label: "Non envoyé", dot: "var(--line-strong)" }] : []),
    { value: "sent", label: "Envoyé, non ouvert", dot: "var(--warn)" },
    { value: "opened", label: "Ouvert", dot: "var(--ok)" },
    ...(tab !== "digital"
      ? [
          { value: "delivered", label: "Carte remise", dot: "var(--ok)" },
          { value: "undelivered", label: "Carte à remettre", dot: "var(--warn)" },
        ]
      : []),
    { value: "present", label: "Présent le jour J" },
  ];

  const creatorOptions = [
    { value: "all", label: "Tout le monde" },
    ...profiles.map((p) => ({
      value: p.id,
      label: p.id === me?.id ? `${p.full_name || p.email} (moi)` : p.full_name || p.email,
      avatar: initials(p.full_name || p.email),
      meta: String(invitations.filter((i) => i.created_by === p.id).length),
    })),
    { value: "none", label: "Sans créateur" },
  ];

  const filtersOn = tableF !== "all" || statusF !== "all" || catF !== "all" || creator !== "all" || q !== "";

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (inv: Invitation) => {
    if (!canEdit(inv)) {
      actions.preview(inv);
      return;
    }
    setEditing(inv);
    setFormOpen(true);
  };

  async function remove(list: Invitation[], clear?: () => void) {
    const own = list.filter(canEdit);
    if (own.length === 0) {
      toast.error("Suppression impossible", { description: "Vous ne pouvez supprimer que vos propres invitations." });
      return;
    }
    const ok = await confirm({
      title: own.length > 1 ? `Supprimer ${own.length} invitations ?` : `Supprimer « ${displayName(own[0])} » ?`,
      description: "Les codes associés ne fonctionneront plus. Action définitive.",
      confirmLabel: "Supprimer",
      tone: "danger",
    });
    if (!ok) return;
    try {
      await deleteInvitations(own.map((r) => r.id));
      clear?.();
      toast.success(own.length > 1 ? `${own.length} invitations supprimées` : "Invitation supprimée");
    } catch (e) {
      toast.error("Suppression impossible", { description: (e as Error).message });
    }
  }

  function exportCsv(list: Invitation[]) {
    downloadCsv(`invitations-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["Nom", "Catégorie", "Type", "Code", "Places", "Table", "Téléphone", "Lien", "Créée par", "Envoyé", "Ouvertures", "Dernière ouverture", "Remise", "Présent", "Notes"],
      ...list.map((i) => [
        displayName(i),
        CATEGORY_LABEL[i.category],
        i.kind === "digital" ? "Numérique" : "Papier",
        i.code,
        i.places,
        i.table_id ? tableById.get(i.table_id)?.name ?? "" : "",
        i.phone ?? "",
        inviteUrl(i),
        i.created_by ? profileById.get(i.created_by)?.full_name ?? "" : "",
        fmtDateTime(i.sent_at),
        i.open_count,
        fmtDateTime(i.last_opened_at),
        fmtDateTime(i.delivered_at),
        fmtDateTime(i.checked_in_at),
        i.notes ?? "",
      ]),
    ]);
  }

  const byId = (ids: Array<string | number>) => invitations.filter((i) => ids.includes(i.id));
  /** Dans une sélection, seulement celles que je peux modifier */
  const editableOf = (ids: Array<string | number>) => byId(ids).filter(canEdit);

  const statusCell = (inv: Invitation) => {
    if (inv.kind === "paper")
      return (
        <span className="flex min-w-0 flex-col items-start gap-0.5">
          {inv.delivered_at ? (
            <Badge tone="ok" size="sm" dot>
              Remise
            </Badge>
          ) : (
            <Badge tone="warn" size="sm" dot>
              À remettre
            </Badge>
          )}
          {inv.open_count > 0 ? (
            <span className="ui-trunc text-xs text-ok-ink" data-tip={`Dernière ouverture : ${fmtDateTime(inv.last_opened_at)}`}>
              Lien ouvert{inv.open_count > 1 ? ` · ${inv.open_count}×` : ""}
            </span>
          ) : inv.sent_at ? (
            <span className="ui-trunc text-xs text-muted">WhatsApp · {timeAgo(inv.sent_at)}</span>
          ) : null}
        </span>
      );
    if (inv.open_count > 0)
      return (
        <span className="flex min-w-0 flex-col" data-tip={`Dernière ouverture : ${fmtDateTime(inv.last_opened_at)}`}>
          <span className="text-[13px] font-medium text-ok-ink">Ouvert{inv.open_count > 1 ? ` · ${inv.open_count}×` : ""}</span>
          <span className="ui-trunc text-xs text-muted">{timeAgo(inv.last_opened_at)}</span>
        </span>
      );
    if (inv.sent_at)
      return (
        <span className="flex min-w-0 flex-col">
          <span className="text-[13px] font-medium text-warn-ink">Envoyé</span>
          <span className="ui-trunc text-xs text-muted">{timeAgo(inv.sent_at)}</span>
        </span>
      );
    return <span className="text-[13px] text-muted">Non envoyé</span>;
  };

  // NB : on masque les colonnes secondaires avec `hide` (appliqué à l'en-tête ET aux cellules).
  // Largeurs : la colonne « Invité » avait une largeur libre et absorbait tout l'espace ;
  // elle est maintenant bornée et les autres colonnes ont une largeur fixe.
  const codeCol: Column<Invitation> = {
    // Le code est masqué sur mobile uniquement
    key: "code",
    header: "Code",
    hide: "md",
    width: "100px",
    sort: (r) => r.code,
    cell: (r) => (
      <span>
        <button type="button" onClick={() => actions.copyCode(r)} data-tip="Copier le code" className="cursor-pointer border-0 bg-transparent p-0">
          <CodeChip code={r.code} />
        </button>
      </span>
    ),
  };

  const creatorCol: Column<Invitation> = {
    key: "creator",
    header: "Créée par",
    width: "160px",
    hide: "lg",
    sort: (r) => norm(r.created_by ? profileById.get(r.created_by)?.full_name ?? "" : "~"),
    cell: (r) => {
      const p = r.created_by ? profileById.get(r.created_by) : null;
      if (!p) return <span className="text-xs text-faint">—</span>;
      const n = p.full_name || p.email;
      return (
        <span className="flex min-w-0 items-center gap-2">
          <Avatar initials={initials(n)} size="xs" tone={p.id === me?.id ? "accent" : "gray"} />
          <span className="ui-trunc text-[13px]">{p.id === me?.id ? "Moi" : n}</span>
        </span>
      );
    },
  };

  const columns: Column<Invitation>[] = [
    {
      key: "name",
      header: "Invité",
      mobile: "title",
      width: "240px",
      sort: (r) => norm(displayName(r)),
      cell: (r) => (
        <div className="flex min-w-0 max-w-full items-center gap-2.5">
          {r.kind === "digital" ? <OpenDot inv={r} /> : <KindIcon kind="paper" size={13} />}
          <div className="flex min-w-0 flex-col">
            <button
              type="button"
              onClick={() => openEdit(r)}
              className="ui-trunc max-w-full cursor-pointer border-0 bg-transparent p-0 text-left text-sm font-medium text-ink hover:text-accent-700"
            >
              {displayName(r)}
            </button>
            <span className="ui-dt-desktop ui-trunc text-xs text-muted">
              {CATEGORY_LABEL[r.category]} · {r.places} pl.
              {r.checked_in_at ? " · présent" : ""}
            </span>
            <span className="ui-dt-mobile ui-trunc items-center gap-1.5 text-xs text-muted">
              <span>{r.places} pl.</span>
              {r.table_id && <span className="text-accent-700">· {tableById.get(r.table_id)?.name}</span>}
              {r.checked_in_at && <span className="text-ok-ink">· présent</span>}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Statut",
      width: "150px",
      hide: "md",
      sort: (r) => (r.kind === "paper" ? (r.delivered_at ? 1 : 0) : r.open_count > 0 ? 2 + r.open_count : r.sent_at ? 1 : 0),
      cell: statusCell,
    },
    ...(isMobile ? [] : [codeCol]),
    ...(tab === "all"
      ? [{ key: "kind", header: "Type", width: "120px", hide: "md" as const, sort: (r: Invitation) => r.kind, cell: (r: Invitation) => <KindBadge kind={r.kind} /> }]
      : []),
    {
      key: "table",
      header: "Table",
      hide: "md",
      width: "180px",
      sort: (r) => (r.table_id ? norm(tableById.get(r.table_id)?.name ?? "") : "~"),
      cell: (r) =>
        canEdit(r) ? (
          <Select
            variant="sm"
            aria-label={`Table de ${displayName(r)}`}
            value={r.table_id ?? ""}
            placeholder="Sans table"
            onChange={(v) => actions.setTable([r.id], v || null)}
            options={[{ value: "", label: "— Sans table —" }, ...tables.map((t) => ({ value: t.id, label: t.name }))]}
          />
        ) : (
          <span className="ui-trunc text-[13px] text-muted">{r.table_id ? tableById.get(r.table_id)?.name ?? "—" : "Sans table"}</span>
        ),
    },
    ...(isMobile ? [] : [creatorCol]),
    {
      key: "actions",
      header: "",
      width: "170px",
      align: "right",
      mobile: "aside",
      cell: (r) => {
        const own = canEdit(r);
        return (
          <div className="flex items-center justify-end gap-2.5">
            {/* WhatsApp : numérique ET papier (une carte papier peut aussi être envoyée en numérique) */}
            {own && <WhatsAppButton size={30} onClick={() => actions.sendWhatsApp(r)} />}
            {own && r.kind === "paper" && <IconButton icon="print" label="Imprimer la carte" onClick={() => actions.print([r.id])} />}
            {own && (
              <span className="ui-dt-desktop inline-flex">
                <IconButton icon="edit" label="Modifier" onClick={() => openEdit(r)} />
              </span>
            )}
            <DropdownMenu label={`Actions pour ${displayName(r)}`} trigger={(p) => <IconButton {...p} icon="more" label={`Plus d'actions : ${displayName(r)}`} />}>
              {(close) => (
                <>
                  {own && (
                    <MenuItem onSelect={() => { close(); actions.sendWhatsApp(r); }}>
                      <span className="inline-flex items-center gap-2"><WhatsAppIcon size={14} /> Envoyer sur WhatsApp</span>
                    </MenuItem>
                  )}
                  {own && (
                    <MenuItem icon="edit" onSelect={() => { close(); openEdit(r); }}>
                      Modifier
                    </MenuItem>
                  )}
                  <MenuItem icon="link" onSelect={() => { close(); actions.copyLink(r); }}>
                    Copier le lien
                  </MenuItem>
                  <MenuItem icon="eye" onSelect={() => { close(); actions.preview(r); }}>
                    Voir l&apos;invitation
                  </MenuItem>
                  {own && (
                    <>
                      <MenuSeparator />
                      <MenuItem icon="trash" danger onSelect={() => { close(); remove([r]); }}>
                        Supprimer
                      </MenuItem>
                    </>
                  )}
                </>
              )}
            </DropdownMenu>
          </div>
        );
      },
    },
  ];

  return (
    <Page>
      <PageHeader
        title="Invitations"
        subtitle={`${scope === "mine" ? "Mes invitations" : creator !== "all" ? "Filtrées par créateur" : "Toutes les invitations"} • ${scoped.length} invitation${scoped.length > 1 ? "s" : ""} • ${scopedPlaces} places`}
        actions={
          <>
            <Button variant="secondary" size="md" icon="download" onClick={() => exportCsv(rows)}>
              Exporter
            </Button>
            <Button size="md" icon="plus" onClick={openCreate}>
              Nouvelle invitation
            </Button>
          </>
        }
      />

      <StatLine
        className="max-sm:hidden"
        items={[
          { icon: "link", value: counts.digital, label: "Numériques" },
          { icon: "file", value: counts.paper, label: "Papier" },
          { value: scoped.filter((i) => i.sent_at || i.open_count > 0).length, label: "Envoyées", tone: "warn" },
          { value: scoped.filter((i) => i.open_count > 0).length, label: "Ouvertes", tone: "ok" },
          { value: scoped.filter((i) => !i.table_id).length, label: "Sans table", tone: "bad" },
        ]}
      />

      <Tabs
        label="Type d'invitation"
        value={tab}
        onChange={(v) => {
          setTab(v);
          setStatusF("all");
        }}
        items={[
          { value: "digital", label: "Numériques", icon: "link", count: counts.digital },
          { value: "paper", label: "Papier", icon: "file", count: counts.paper },
          { value: "all", label: "Toutes", icon: "list", count: counts.all },
          { value: "tables", label: "Par table", icon: "table", count: tables.length },
        ]}
      />

      {tab === "tables" ? (
        <ByTableView list={scoped} onEdit={openEdit} />
      ) : (
        <TableLoading isLoading={loading} hasRows={invitations.length > 0}>
          <DataTable
            key={tab}
            caption="Liste des invitations"
            rows={rows}
            columns={columns}
            getId={(r) => r.id}
            itemLabel={["invitation", "invitations"]}
            defaultSort={{ key: "name", dir: 1 }}
            perPageOptions={[10, 25, 50, 100]}
            defaultPerPage={25}
            summary={(list) => `${list.reduce((s, i) => s + i.places, 0)} places sur cette sélection`}
            toolbar={
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="flex min-w-0 items-center gap-2 sm:contents">
                  <InputGroup
                    icon="search"
                    placeholder="Nom, code, table…"
                    aria-label="Rechercher une invitation"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    wrapClassName="w-full min-w-0 sm:max-w-[320px]"
                  />
                  <span className="shrink-0 sm:hidden">
                    <Button variant="secondary" size="md" onClick={() => setShowFilters((v) => !v)}>
                      {showFilters ? "Masquer" : filtersOn ? "Filtres •" : "Filtres"}
                    </Button>
                  </span>
                </div>
                <div className={`${showFilters ? "" : "max-sm:hidden"} sm:ml-auto`}>
                  <Segmented
                    label="Voir"
                    value={scope}
                    onChange={changeScope}
                    items={[
                      { value: "mine", label: `Mes invitations (${counts.mine})`, icon: "user" },
                      { value: "all", label: "Toutes", icon: "users" },
                    ]}
                  />
                </div>
              </div>
            }
            filters={
              <div className={showFilters ? "contents" : "max-sm:hidden sm:contents"}>
                {scope === "all" && (
                  <Select variant="filter" prefix="Créée par : " aria-label="Créée par" value={creator} onChange={setCreator} options={creatorOptions} />
                )}
                <Select
                  variant="filter"
                  prefix="Table : "
                  aria-label="Table"
                  value={tableF}
                  onChange={setTableF}
                  options={[{ value: "all", label: "Toutes" }, { value: "none", label: "Sans table" }, ...tables.map((t) => ({ value: t.id, label: t.name }))]}
                />
                <Select variant="filter" prefix="Statut : " aria-label="Statut" value={statusF} onChange={(v) => setStatusF(v as Status)} options={statusOptions} />
                <Select
                  variant="filter"
                  prefix="Catégorie : "
                  aria-label="Catégorie"
                  value={catF}
                  onChange={setCatF}
                  options={[
                    { value: "all", label: "Toutes" },
                    { value: "solo", label: "Solo" },
                    { value: "couple", label: "Couple" },
                  ]}
                />
                {filtersOn && (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon="x"
                    onClick={() => {
                      setTableF("all");
                      setStatusF("all");
                      setCatF("all");
                      setCreator("all");
                      setQ("");
                    }}
                  >
                    Effacer les filtres
                  </Button>
                )}
              </div>
            }
            bulkActions={(ids, clear) => {
              // Les actions de masse ne touchent que mes propres invitations
              const mine = editableOf(ids);
              if (mine.length === 0) {
                return <span className="text-xs text-muted">Vous ne pouvez agir que sur vos propres invitations.</span>;
              }
              const mineIds = mine.map((r) => r.id);
              const withPaper = mine.filter((r) => r.kind === "paper");
              return (
                <>
                  <button type="button" className="inline-flex items-center gap-1" onClick={() => setAssignIds(mineIds.map(String))}>
                    <Icon name="table" size={14} /> Table
                  </button>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1"
                    onClick={async () => {
                      await actions.markSent(mineIds);
                      clear();
                    }}
                  >
                    <Icon name="check" size={14} /> Marquer envoyées
                  </button>
                  {withPaper.length > 0 && (
                    <button type="button" className="inline-flex items-center gap-1" onClick={() => actions.print(withPaper.map((r) => String(r.id)))}>
                      <Icon name="print" size={14} /> Imprimer
                    </button>
                  )}
                  <button type="button" className="inline-flex items-center gap-1" onClick={() => exportCsv(byId(ids))}>
                    <Icon name="download" size={14} /> CSV
                  </button>
                  <button type="button" className="inline-flex items-center gap-1" onClick={() => remove(mine, clear)}>
                    <Icon name="trash" size={14} /> Supprimer
                  </button>
                </>
              );
            }}
            empty={
              <EmptyState
                icon={scope === "mine" ? "user" : tab === "paper" ? "file" : "mail"}
                title={
                  invitations.length === 0
                    ? "Aucune invitation pour l'instant"
                    : scope === "mine" && counts.mine === 0
                      ? "Vous n'avez encore créé aucune invitation"
                      : "Aucune invitation ne correspond"
                }
                action={
                  invitations.length === 0 || (scope === "mine" && counts.mine === 0) ? (
                    <Button size="md" icon="plus" onClick={openCreate}>
                      Nouvelle invitation
                    </Button>
                  ) : (
                    <Button variant="secondary" size="md" onClick={() => changeScope("all")}>
                      Voir toutes les invitations
                    </Button>
                  )
                }
              >
                {invitations.length === 0 ? "Créez la première : un code unique à 6 chiffres sera généré." : "Modifiez la recherche ou les filtres."}
              </EmptyState>
            }
          />
        </TableLoading>
      )}

      {tab !== "tables" && (
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full border border-line-strong" /> Non envoyé
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-warn" /> Envoyé
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-ok" /> Lien ouvert
          </span>
        </div>
      )}

      <InvitationForm open={formOpen} onClose={() => setFormOpen(false)} editing={editing} defaultKind={tab === "paper" ? "paper" : "digital"} />
      <AssignTableDialog ids={assignIds} onClose={() => setAssignIds(null)} />
      {dialog}
    </Page>
  );
}

/** Choisir une table pour plusieurs invitations à la fois */
function AssignTableDialog({ ids, onClose }: { ids: string[] | null; onClose: () => void }) {
  const { tables, invitations } = useStore();
  const actions = useInvitationActions();
  const [table, setTable] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => setTable(""), [ids]);
  const places = invitations.filter((i) => ids?.includes(i.id)).reduce((s, i) => s + i.places, 0);

  return (
    <Dialog open={!!ids} onClose={onClose} size="sm" aria-label="Assigner une table">
      <DialogHeader title="Assigner une table" description={`${ids?.length ?? 0} invitation(s) · ${places} place(s)`} onClose={onClose} />
      <DialogBody>
        <Field label="Table">
          <Select
            value={table}
            onChange={setTable}
            placeholder="Choisir une table"
            options={[{ value: "__none", label: "— Retirer la table —" }, ...tables.map((t) => ({ value: t.id, label: t.name, meta: `${t.capacity} places` }))]}
          />
        </Field>
      </DialogBody>
      <DialogFooter>
        <Button variant="secondary" size="md" onClick={onClose}>
          Annuler
        </Button>
        <Button
          size="md"
          icon="check"
          disabled={!table}
          loading={busy}
          onClick={async () => {
            if (!ids) return;
            setBusy(true);
            await actions.setTable(ids, table === "__none" ? null : table);
            setBusy(false);
            onClose();
          }}
        >
          Appliquer
        </Button>
      </DialogFooter>
    </Dialog>
  );
}