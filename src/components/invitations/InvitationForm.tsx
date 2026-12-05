// // // src/components/invitations/InvitationForm.tsx
// // "use client";

// // import { useEffect, useState } from "react";
// // import Link from "next/link";
// // import {
// //   Button,
// //   ChoiceCards,
// //   Combobox,
// //   CopyField,
// //   Dialog,
// //   DialogBody,
// //   DialogFooter,
// //   DialogHeader,
// //   Field,
// //   Icon,
// //   Input,
// //   Segmented,
// //   Textarea,
// //   useNotify,
// // } from "@/components/my-ui";
// // import { useStore, type InvitationInput } from "@/lib/store";
// // import type { Invitation, InvitationCategory, InvitationKind } from "@/lib/types";
// // import { inviteUrl, whatsappUrl } from "@/lib/utils";
// // import { tableLoad } from "./bits";

// // type Form = {
// //   kind: InvitationKind;
// //   category: InvitationCategory;
// //   name: string;
// //   partner_name: string;
// //   places: string;
// //   table_id: string;
// // };

// // // Solo = 1 place, couple = 2 places, famille = nombre libre (2 minimum)
// // const PLACES: Record<InvitationCategory, number> = { solo: 1, couple: 2, famille: 4 };

// // const empty = (kind: InvitationKind): Form => ({
// //   kind,
// //   category: "solo",
// //   name: "",
// //   partner_name: "",
// //   places: "1",
// //   table_id: "",
// // });

// // /** Création / modification d'une invitation — numérique et papier sur le même écran. */
// // export function InvitationForm({
// //   open,
// //   onClose,
// //   editing,
// //   defaultKind = "digital",
// // }: {
// //   open: boolean;
// //   onClose: () => void;
// //   editing?: Invitation | null;
// //   defaultKind?: InvitationKind;
// // }) {
// //   const { tables, invitations, settings, tableById, profileById, createInvitation, updateInvitation } = useStore();
// //   const toast = useNotify();
// //   const [f, setF] = useState<Form>(empty(defaultKind));
// //   const [bulk, setBulk] = useState(false);
// //   const [bulkText, setBulkText] = useState("");
// //   const [saving, setSaving] = useState<false | "save" | "send">(false);
// //   const [err, setErr] = useState<string | undefined>();

// //   useEffect(() => {
// //     if (!open) return;
// //     setBulk(false);
// //     setBulkText("");
// //     setErr(undefined);
// //     setF(
// //       editing
// //         ? {
// //             kind: editing.kind,
// //             category: editing.category,
// //             name: editing.name,
// //             partner_name: editing.partner_name ?? "",
// //             places: String(editing.places),
// //             table_id: editing.table_id ?? "",
// //           }
// //         : empty(defaultKind),
// //     );
// //   }, [open, editing, defaultKind]);

// //   const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
// //   const setCategory = (c: InvitationCategory) =>
// //     setF((p) => ({ ...p, category: c, places: String(c === "famille" ? Math.max(2, Number(p.places) || PLACES.famille) : PLACES[c]) }));

// //   const payload = (name: string): InvitationInput => ({
// //     kind: f.kind,
// //     category: f.category,
// //     name: name.trim(),
// //     partner_name: f.category === "couple" && f.partner_name.trim() ? f.partner_name.trim() : null,
// //     places: f.category === "famille" ? Math.max(2, Number(f.places) || 2) : PLACES[f.category],
// //     table_id: f.table_id || null,
// //   });

// //   async function save(andSend = false) {
// //     if (!bulk && !f.name.trim()) return setErr("Le nom est obligatoire.");
// //     setErr(undefined);
// //     // Fenêtre ouverte tout de suite, sinon le navigateur la bloque après l'attente réseau
// //     const win = andSend ? window.open("about:blank", "_blank") : null;
// //     setSaving(andSend ? "send" : "save");
// //     try {
// //       if (editing) {
// //         await updateInvitation(editing.id, payload(f.name));
// //         toast.success("Invitation mise à jour");
// //       } else if (bulk) {
// //         const lines = bulkText
// //           .split("\n")
// //           .map((l) => l.trim())
// //           .filter(Boolean);
// //         if (!lines.length) throw new Error("Ajoutez au moins un nom.");
// //         for (const line of lines) {
// //           await createInvitation(payload(line));
// //         }
// //         toast.success(`${lines.length} invitation(s) créée(s)`);
// //       } else {
// //         const row = await createInvitation(payload(f.name));
// //         if (andSend) {
// //           const url = whatsappUrl(row, settings, row.table_id ? tableById.get(row.table_id) : null);
// //           if (win) win.location.href = url;
// //           else window.location.href = url;
// //           await updateInvitation(row.id, { sent_at: new Date().toISOString() });
// //         }
// //         toast.success("Invitation créée", { description: `Code ${row.code}` });
// //       }
// //       onClose();
// //     } catch (e) {
// //       win?.close();
// //       toast.error("Enregistrement impossible", { description: (e as Error).message });
// //     } finally {
// //       setSaving(false);
// //     }
// //   }

// //   const nameLabel = f.category === "couple" ? "Invité(e) principal(e)" : f.category === "famille" ? "Nom de la famille" : "Nom de l'invité(e)";
// //   const namePh = f.category === "couple" ? "Ex. Jean Mbuyi ou Couple Mbuyi" : f.category === "famille" ? "Ex. Famille Kabongo" : "Ex. Sarah Ilunga";
// //   const creator = editing?.created_by ? profileById.get(editing.created_by) : null;

// //   const tableOptions = [
// //     { value: "", label: "— Sans table —" },
// //     ...tables.map((t) => {
// //       const load = tableLoad(t.id, invitations);
// //       const owner = t.owner_id ? profileById.get(t.owner_id) : null;
// //       return {
// //         value: t.id,
// //         label: t.name,
// //         sub: `${load}/${t.capacity} places${t.description ? ` · ${t.description}` : ""}${owner ? ` · ${owner.full_name || owner.email}` : ""}`,
// //         keywords: `${t.description ?? ""} ${owner?.full_name ?? ""}`,
// //       };
// //     }),
// //   ];

// //   return (
// //     <Dialog open={open} onClose={onClose} size="lg" aria-label={editing ? "Modifier l'invitation" : "Nouvelle invitation"}>
// //       <DialogHeader
// //         title={editing ? "Modifier l'invitation" : "Nouvelle invitation"}
// //         description={
// //           editing ? (
// //             <>
// //               Code <b className="font-mono tracking-widest text-ink">{editing.code}</b> — il ne change jamais.
// //               {creator && <> Créée par {creator.full_name || creator.email}.</>}
// //             </>
// //           ) : (
// //             "Un code unique à 6 chiffres est généré automatiquement."
// //           )
// //         }
// //         onClose={onClose}
// //       />
// //       <DialogBody className="max-h-[62vh] overflow-y-auto">
// //         <div className="flex flex-col gap-1.5">
// //           <Segmented
// //             label="Type d'invitation"
// //             value={f.kind}
// //             onChange={(v) => set("kind", v)}
// //             items={[
// //               { value: "digital", label: "Lien numérique", icon: "link" },
// //               { value: "paper", label: "Invitation papier", icon: "file" },
// //             ]}
// //           />
// //           <span className="text-xs text-muted">
// //             {f.kind === "digital"
// //               ? "Envoyée par WhatsApp. Vous voyez quand le lien est ouvert."
// //               : "Carte imprimée remise en main propre. Le code et le QR servent à l'accueil."}
// //           </span>
// //         </div>

// //         <ChoiceCards
// //           label="Catégorie"
// //           minWidth={150}
// //           value={f.category}
// //           onChange={(v) => setCategory(v as InvitationCategory)}
// //           items={[
// //             { value: "solo", title: "Solo", description: "1 personne", icon: "user" },
// //             { value: "couple", title: "Couple", description: "2 personnes", icon: "users" },
// //             { value: "famille", title: "Famille", description: "Plusieurs places", icon: "home" },
// //           ]}
// //         />

// //         {!editing && (
// //           <button
// //             type="button"
// //             onClick={() => setBulk((b) => !b)}
// //             className="inline-flex cursor-pointer items-center gap-1.5 self-start border-0 bg-transparent p-0 text-[13px] font-semibold text-accent-700 hover:underline"
// //           >
// //             <Icon name={bulk ? "user" : "list"} size={14} />
// //             {bulk ? "Revenir à une seule invitation" : "Ajouter plusieurs invitations d'un coup"}
// //           </button>
// //         )}

// //         {bulk ? (
// //           <Field label="Un nom par ligne" hint="Même type, catégorie et table pour tous.">
// //             <Textarea
// //               rows={7}
// //               value={bulkText}
// //               onChange={(e) => setBulkText(e.target.value)}
// //               placeholder={"Famille Kabongo\nCouple Mbuyi\nSarah Ilunga"}
// //               className="font-mono text-xs"
// //               data-autofocus
// //             />
// //           </Field>
// //         ) : (
// //           <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
// //             <Field label={<>{nameLabel} <span className="text-bad-ink">*</span></>} error={err} className={f.category === "couple" ? "" : "sm:col-span-2"}>
// //               <Input value={f.name} onChange={(e) => set("name", e.target.value)} placeholder={namePh} data-autofocus />
// //             </Field>
// //             {f.category === "couple" && (
// //               <Field label="Conjoint(e)" hint="Facultatif — affiché « Jean & Marie »">
// //                 <Input value={f.partner_name} onChange={(e) => set("partner_name", e.target.value)} placeholder="Ex. Marie" />
// //               </Field>
// //             )}
// //           </div>
// //         )}

// //         <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
// //           {f.category === "famille" && (
// //             <Field label="Nombre de personnes" hint="Plusieurs places à la même table.">
// //               <Input type="number" min={2} inputMode="numeric" value={f.places} onChange={(e) => set("places", e.target.value)} />
// //             </Field>
// //           )}
// //           <Field
// //             label="Table"
// //             className={f.category === "famille" ? "" : "sm:col-span-2"}
// //             labelAside={
// //               <Link href="/admin/tables" className="text-[13px] font-semibold text-accent-700 no-underline hover:underline">
// //                 Gérer les tables
// //               </Link>
// //             }
// //           >
// //             <Combobox value={f.table_id} onChange={(v) => set("table_id", v)} options={tableOptions} placeholder="— Sans table —" searchPlaceholder="Rechercher une table…" emptyText="Aucune table trouvée." />
// //           </Field>
// //         </div>

// //         {editing && (
// //           <Field label="Lien de l'invitation" hint={`Le nom dans le lien peut changer : le code ${editing.code} reste toujours valable.`}>
// //             <CopyField value={inviteUrl({ ...editing, name: f.name || editing.name, partner_name: f.category === "couple" ? f.partner_name : null })} />
// //           </Field>
// //         )}
// //       </DialogBody>
// //       <DialogFooter>
// //         <Button variant="secondary" size="md" onClick={onClose} disabled={!!saving}>
// //           Annuler
// //         </Button>
// //         {!editing && !bulk && f.kind === "digital" && (
// //           <Button variant="tint" size="md" icon="send" loading={saving === "send"} disabled={!!saving} onClick={() => save(true)}>
// //             Créer et envoyer sur WhatsApp
// //           </Button>
// //         )}
// //         <Button size="md" icon={editing ? "check" : "plus"} loading={saving === "save"} disabled={!!saving} onClick={() => save(false)}>
// //           {editing ? "Enregistrer" : bulk ? "Tout créer" : "Créer l'invitation"}
// //         </Button>
// //       </DialogFooter>
// //     </Dialog>
// //   );
// // }

// // src/components/invitations/InvitationForm.tsx
// "use client";

// import { useEffect, useState } from "react";
// import Link from "next/link";
// import {
//   Button,
//   ChoiceCards,
//   Combobox,
//   CopyField,
//   Dialog,
//   DialogBody,
//   DialogFooter,
//   DialogHeader,
//   Field,
//   Icon,
//   Input,
//   Segmented,
//   Textarea,
//   useNotify,
// } from "@/components/my-ui";
// import { useStore, type InvitationInput } from "@/lib/store";
// import type { Invitation, InvitationCategory, InvitationKind } from "@/lib/types";
// import { inviteUrl, whatsappUrl } from "@/lib/utils";
// import { tableLoad } from "./bits";

// type Form = {
//   kind: InvitationKind;
//   category: InvitationCategory;
//   name: string;
//   table_id: string;
// };

// // Solo = 1 place, couple = 2 places (plus de type « famille », plus de champ conjoint)
// const PLACES: Record<"solo" | "couple", number> = { solo: 1, couple: 2 };

// const empty = (kind: InvitationKind): Form => ({
//   kind,
//   category: "solo",
//   name: "",
//   table_id: "",
// });

// /** Anciennes invitations « famille » : on les range dans « couple » pour qu'elles restent modifiables. */
// const safeCategory = (c: string): "solo" | "couple" => (c === "solo" ? "solo" : "couple");

// /** Création / modification d'une invitation — numérique et papier sur le même écran. */
// export function InvitationForm({
//   open,
//   onClose,
//   editing,
//   defaultKind = "digital",
// }: {
//   open: boolean;
//   onClose: () => void;
//   editing?: Invitation | null;
//   defaultKind?: InvitationKind;
// }) {
//   const { tables, invitations, settings, tableById, profileById, createInvitation, updateInvitation } = useStore();
//   const toast = useNotify();
//   const [f, setF] = useState<Form>(empty(defaultKind));
//   const [bulk, setBulk] = useState(false);
//   const [bulkText, setBulkText] = useState("");
//   const [saving, setSaving] = useState<false | "save" | "send">(false);
//   const [err, setErr] = useState<string | undefined>();

//   useEffect(() => {
//     if (!open) return;
//     setBulk(false);
//     setBulkText("");
//     setErr(undefined);
//     setF(
//       editing
//         ? {
//             kind: editing.kind,
//             category: safeCategory(editing.category),
//             name: editing.name,
//             table_id: editing.table_id ?? "",
//           }
//         : empty(defaultKind),
//     );
//   }, [open, editing, defaultKind]);

//   const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));

//   const payload = (name: string): InvitationInput => {
//     const category = safeCategory(f.category);
//     return {
//       // Le type n'est fixé qu'à la création : le serveur ignore `kind` à la modification
//       kind: editing ? editing.kind : f.kind,
//       category,
//       name: name.trim(),
//       partner_name: null, // un couple = une seule invitation, un seul nom
//       places: PLACES[category],
//       table_id: f.table_id || null,
//     };
//   };

//   async function save(andSend = false) {
//     if (!bulk && !f.name.trim()) return setErr("Le nom est obligatoire.");
//     setErr(undefined);
//     // Fenêtre ouverte tout de suite, sinon le navigateur la bloque après l'attente réseau
//     const win = andSend ? window.open("about:blank", "_blank") : null;
//     setSaving(andSend ? "send" : "save");
//     try {
//       if (editing) {
//         await updateInvitation(editing.id, payload(f.name));
//         toast.success("Invitation mise à jour");
//       } else if (bulk) {
//         const lines = bulkText
//           .split("\n")
//           .map((l) => l.trim())
//           .filter(Boolean);
//         if (!lines.length) throw new Error("Ajoutez au moins un nom.");
//         for (const line of lines) {
//           await createInvitation(payload(line));
//         }
//         toast.success(`${lines.length} invitation(s) créée(s)`);
//       } else {
//         const row = await createInvitation(payload(f.name));
//         if (andSend) {
//           const url = whatsappUrl(row, settings, row.table_id ? tableById.get(row.table_id) : null);
//           if (win) win.location.href = url;
//           else window.location.href = url;
//           await updateInvitation(row.id, { sent_at: new Date().toISOString() });
//         }
//         toast.success("Invitation créée", { description: `Code ${row.code}` });
//       }
//       onClose();
//     } catch (e) {
//       win?.close();
//       toast.error("Enregistrement impossible", { description: (e as Error).message });
//     } finally {
//       setSaving(false);
//     }
//   }

//   const nameLabel = f.category === "couple" ? "Nom du couple" : "Nom de l'invité(e)";
//   const namePh = f.category === "couple" ? "Ex. Jean & Marie Mbuyi" : "Ex. Sarah Ilunga";
//   const creator = editing?.created_by ? profileById.get(editing.created_by) : null;

//   const tableOptions = [
//     { value: "", label: "— Sans table —" },
//     ...tables.map((t) => {
//       const load = tableLoad(t.id, invitations);
//       const owner = t.owner_id ? profileById.get(t.owner_id) : null;
//       return {
//         value: t.id,
//         label: t.name,
//         sub: `${load}/${t.capacity} places${t.description ? ` · ${t.description}` : ""}${owner ? ` · ${owner.full_name || owner.email}` : ""}`,
//         keywords: `${t.description ?? ""} ${owner?.full_name ?? ""}`,
//       };
//     }),
//   ];

//   return (
//     <Dialog open={open} onClose={onClose} size="lg" aria-label={editing ? "Modifier l'invitation" : "Nouvelle invitation"}>
//       <DialogHeader
//         title={editing ? "Modifier l'invitation" : "Nouvelle invitation"}
//         description={
//           editing ? (
//             <>
//               Code <b className="font-mono tracking-widest text-ink">{editing.code}</b> — il ne change jamais.
//               {creator && <> Créée par {creator.full_name || creator.email}.</>}
//             </>
//           ) : (
//             "Un code unique à 6 chiffres est généré automatiquement."
//           )
//         }
//         onClose={onClose}
//       />
//       <DialogBody className="max-h-[62vh] overflow-y-auto">
//         <div className="flex flex-col gap-1.5">
//           {editing ? (
//             // Type verrouillé après création
//             <div className="flex flex-col gap-1.5">
//               <span className="text-[13px] font-semibold text-ink">Type d&apos;invitation</span>
//               <span className="inline-flex items-center gap-2 self-start rounded-md border border-line bg-subtle px-3 py-1.5 text-sm text-ink">
//                 <Icon name={editing.kind === "digital" ? "link" : "file"} size={14} />
//                 {editing.kind === "digital" ? "Lien numérique" : "Invitation papier"}
//               </span>
//               <span className="text-xs text-muted">
//                 Le type ne peut plus être changé après la création.
//                 {editing.kind === "paper" && " Vous pouvez quand même envoyer cette carte par WhatsApp depuis la liste."}
//               </span>
//             </div>
//           ) : (
//             <>
//               <Segmented
//                 label="Type d'invitation"
//                 value={f.kind}
//                 onChange={(v) => set("kind", v)}
//                 items={[
//                   { value: "digital", label: "Lien numérique", icon: "link" },
//                   { value: "paper", label: "Invitation papier", icon: "file" },
//                 ]}
//               />
//               <span className="text-xs text-muted">
//                 {f.kind === "digital"
//                   ? "Envoyée par WhatsApp. Vous voyez quand le lien est ouvert."
//                   : "Carte imprimée remise en main propre. Vous pourrez aussi l'envoyer par WhatsApp après création."}
//               </span>
//             </>
//           )}
//         </div>

//         <ChoiceCards
//           label="Catégorie"
//           minWidth={150}
//           value={f.category}
//           onChange={(v) => set("category", v as InvitationCategory)}
//           items={[
//             { value: "solo", title: "Solo", description: "1 personne", icon: "user" },
//             { value: "couple", title: "Couple", description: "2 personnes", icon: "users" },
//           ]}
//         />

//         {!editing && (
//           <button
//             type="button"
//             onClick={() => setBulk((b) => !b)}
//             className="inline-flex cursor-pointer items-center gap-1.5 self-start border-0 bg-transparent p-0 text-[13px] font-semibold text-accent-700 hover:underline"
//           >
//             <Icon name={bulk ? "user" : "list"} size={14} />
//             {bulk ? "Revenir à une seule invitation" : "Ajouter plusieurs invitations d'un coup"}
//           </button>
//         )}

//         {bulk ? (
//           <Field label="Un nom par ligne" hint="Même type, catégorie et table pour tous.">
//             <Textarea
//               rows={7}
//               value={bulkText}
//               onChange={(e) => setBulkText(e.target.value)}
//               placeholder={"Jean & Marie Mbuyi\nSarah Ilunga\nPaul Kabongo"}
//               className="font-mono text-xs"
//               data-autofocus
//             />
//           </Field>
//         ) : (
//           <Field label={<>{nameLabel} <span className="text-bad-ink">*</span></>} error={err}>
//             <Input value={f.name} onChange={(e) => set("name", e.target.value)} placeholder={namePh} data-autofocus />
//           </Field>
//         )}

//         <Field
//           label="Table"
//           labelAside={
//             <Link href="/admin/tables" className="text-[13px] font-semibold text-accent-700 no-underline hover:underline">
//               Gérer les tables
//             </Link>
//           }
//         >
//           <Combobox value={f.table_id} onChange={(v) => set("table_id", v)} options={tableOptions} placeholder="— Sans table —" searchPlaceholder="Rechercher une table…" emptyText="Aucune table trouvée." />
//         </Field>

//         {editing && (
//           <Field label="Lien de l'invitation" hint={`Le nom dans le lien peut changer : le code ${editing.code} reste toujours valable.`}>
//             <CopyField value={inviteUrl({ ...editing, name: f.name || editing.name, partner_name: null })} />
//           </Field>
//         )}
//       </DialogBody>
//       <DialogFooter>
//         <Button variant="secondary" size="md" onClick={onClose} disabled={!!saving}>
//           Annuler
//         </Button>
//         {!editing && !bulk && f.kind === "digital" && (
//           <Button variant="tint" size="md" icon="send" loading={saving === "send"} disabled={!!saving} onClick={() => save(true)}>
//             Créer et envoyer sur WhatsApp
//           </Button>
//         )}
//         <Button size="md" icon={editing ? "check" : "plus"} loading={saving === "save"} disabled={!!saving} onClick={() => save(false)}>
//           {editing ? "Enregistrer" : bulk ? "Tout créer" : "Créer l'invitation"}
//         </Button>
//       </DialogFooter>
//     </Dialog>
//   );
// }

// src/components/invitations/InvitationForm.tsx
"use client";

import { useEffect, useState } from "react";
import {
  Button,
  Combobox,
  CopyField,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  Field,
  Icon,
  Input,
  Segmented,
  Textarea,
  useNotify,
} from "@/components/my-ui";
import { useStore, type InvitationInput } from "@/lib/store";
import type { Invitation, InvitationCategory, InvitationKind } from "@/lib/types";
import { inviteUrl, whatsappUrl } from "@/lib/utils";
import { tableLoad } from "./bits";

type Form = {
  kind: InvitationKind;
  category: InvitationCategory;
  name: string;
  table_id: string;
};

// Singleton = 1 place, couple = 2 places (plus de type « famille », plus de champ conjoint)
const PLACES: Record<"solo" | "couple", number> = { solo: 1, couple: 2 };

// Couple sélectionné par défaut
const empty = (kind: InvitationKind): Form => ({
  kind,
  category: "couple",
  name: "",
  table_id: "",
});

/** Anciennes invitations « famille » : on les range dans « couple » pour qu'elles restent modifiables. */
const safeCategory = (c: string): "solo" | "couple" => (c === "solo" ? "solo" : "couple");

const CATEGORIES: { value: "solo" | "couple"; title: string; icon: "user" | "users" }[] = [
  { value: "couple", title: "Couple", icon: "users" },
  { value: "solo", title: "Singleton", icon: "user" },
];

/** Création / modification d'une invitation — numérique et papier sur le même écran. */
export function InvitationForm({
  open,
  onClose,
  editing,
  defaultKind = "digital",
}: {
  open: boolean;
  onClose: () => void;
  editing?: Invitation | null;
  defaultKind?: InvitationKind;
}) {
  const { tables, invitations, settings, tableById, profileById, createInvitation, updateInvitation } = useStore();
  const toast = useNotify();
  const [f, setF] = useState<Form>(empty(defaultKind));
  const [bulk, setBulk] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [saving, setSaving] = useState<false | "save" | "send">(false);
  const [err, setErr] = useState<string | undefined>();

  useEffect(() => {
    if (!open) return;
    setBulk(false);
    setBulkText("");
    setErr(undefined);
    setF(
      editing
        ? {
            kind: editing.kind,
            category: safeCategory(editing.category),
            name: editing.name,
            table_id: editing.table_id ?? "",
          }
        : empty(defaultKind),
    );
  }, [open, editing, defaultKind]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));

  const payload = (name: string): InvitationInput => {
    const category = safeCategory(f.category);
    return {
      // Le type n'est fixé qu'à la création : le serveur ignore `kind` à la modification
      kind: editing ? editing.kind : f.kind,
      category,
      name: name.trim(),
      partner_name: null, // un couple = une seule invitation, un seul nom
      places: PLACES[category],
      table_id: f.table_id || null,
    };
  };

  async function save(andSend = false) {
    if (!bulk && !f.name.trim()) return setErr("Le nom est obligatoire.");
    setErr(undefined);
    // Fenêtre ouverte tout de suite, sinon le navigateur la bloque après l'attente réseau
    const win = andSend ? window.open("about:blank", "_blank") : null;
    setSaving(andSend ? "send" : "save");
    try {
      if (editing) {
        await updateInvitation(editing.id, payload(f.name));
        toast.success("Invitation mise à jour");
      } else if (bulk) {
        const lines = bulkText
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean);
        if (!lines.length) throw new Error("Ajoutez au moins un nom.");
        for (const line of lines) {
          await createInvitation(payload(line));
        }
        toast.success(`${lines.length} invitation(s) créée(s)`);
      } else {
        const row = await createInvitation(payload(f.name));
        if (andSend) {
          const url = whatsappUrl(row, settings, row.table_id ? tableById.get(row.table_id) : null);
          if (win) win.location.href = url;
          else window.location.href = url;
          await updateInvitation(row.id, { sent_at: new Date().toISOString() });
        }
        toast.success("Invitation créée", { description: `Code ${row.code}` });
      }
      onClose();
    } catch (e) {
      win?.close();
      toast.error("Enregistrement impossible", { description: (e as Error).message });
    } finally {
      setSaving(false);
    }
  }

  const nameLabel = f.category === "couple" ? "Nom du couple" : "Nom de l'invité(e)";
  const namePh = f.category === "couple" ? "Ex. Jean & Marie Mbuyi" : "Ex. Sarah Ilunga";
  const creator = editing?.created_by ? profileById.get(editing.created_by) : null;

  const tableOptions = [
    { value: "", label: "— Sans table —" },
    ...tables.map((t) => {
      const load = tableLoad(t.id, invitations);
      const owner = t.owner_id ? profileById.get(t.owner_id) : null;
      return {
        value: t.id,
        label: t.name,
        sub: `${load}/${t.capacity} places${t.description ? ` · ${t.description}` : ""}${owner ? ` · ${owner.full_name || owner.email}` : ""}`,
        keywords: `${t.description ?? ""} ${owner?.full_name ?? ""}`,
      };
    }),
  ];

  return (
    <Dialog open={open} onClose={onClose} size="lg" aria-label={editing ? "Modifier l'invitation" : "Nouvelle invitation"}>
      <DialogHeader
        title={editing ? "Modifier l'invitation" : "Nouvelle invitation"}
        description={
          editing ? (
            <>
              Code <b className="font-mono tracking-widest text-ink">{editing.code}</b> — il ne change jamais.
              {creator && <> Créée par {creator.full_name || creator.email}.</>}
            </>
          ) : (
            "Un code unique à 6 chiffres est généré automatiquement."
          )
        }
        onClose={onClose}
      />
      <DialogBody className="max-h-[calc(100dvh-15rem)] overflow-y-auto sm:max-h-[62vh]">
        <div className="flex flex-col gap-1.5">
          {editing ? (
            // Type verrouillé après création
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold text-ink">Type d&apos;invitation</span>
              <span className="inline-flex items-center gap-2 self-start rounded-md border border-line bg-subtle px-3 py-1.5 text-sm text-ink">
                <Icon name={editing.kind === "digital" ? "link" : "file"} size={14} />
                {editing.kind === "digital" ? "Lien numérique" : "Invitation papier"}
              </span>
              <span className="text-xs text-muted">
                Le type ne peut plus être changé après la création.
                {editing.kind === "paper" && " Vous pouvez quand même envoyer cette carte par WhatsApp depuis la liste."}
              </span>
            </div>
          ) : (
            <>
              <Segmented
                label="Type d'invitation"
                value={f.kind}
                onChange={(v) => set("kind", v)}
                items={[
                  { value: "digital", label: "Lien numérique", icon: "link" },
                  { value: "paper", label: "Invitation papier", icon: "file" },
                ]}
              />
              <span className="text-xs text-muted">
                {f.kind === "digital"
                  ? "Envoyée par WhatsApp. Vous voyez quand le lien est ouvert."
                  : "Carte imprimée remise en main propre. Vous pourrez aussi l'envoyer par WhatsApp après création."}
              </span>
            </>
          )}
        </div>

        {/* Catégorie : cartes compactes (icône + titre sur une ligne), couple par défaut */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold text-ink">Catégorie</span>
          <div role="radiogroup" aria-label="Catégorie" className="grid grid-cols-2 gap-2">
            {CATEGORIES.map((c) => {
              const active = f.category === c.value;
              return (
                <button
                  key={c.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => set("category", c.value)}
                  className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                    active
                      ? "border-accent-600 bg-accent-50 text-accent-700"
                      : "border-line bg-transparent text-ink hover:bg-subtle"
                  }`}
                >
                  <Icon name={c.icon} size={14} />
                  {c.title}
                </button>
              );
            })}
          </div>
        </div>

        {!editing && (
          <button
            type="button"
            onClick={() => setBulk((b) => !b)}
            className="inline-flex cursor-pointer items-center gap-1.5 self-start border-0 bg-transparent p-0 text-[13px] font-semibold text-accent-700 hover:underline"
          >
            <Icon name={bulk ? "user" : "list"} size={14} />
            {bulk ? "Revenir à une seule invitation" : "Ajouter plusieurs invitations d'un coup"}
          </button>
        )}

        {bulk ? (
          <Field label="Un nom par ligne" hint="Même type, catégorie et table pour tous.">
            <Textarea
              rows={6}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={"Jean & Marie Mbuyi\nSarah Ilunga\nPaul Kabongo"}
              className="font-mono text-xs"
              data-autofocus
            />
          </Field>
        ) : (
          <Field label={<>{nameLabel} <span className="text-bad-ink">*</span></>} error={err}>
            <Input value={f.name} onChange={(e) => set("name", e.target.value)} placeholder={namePh} data-autofocus />
          </Field>
        )}

        <Field label="Table">
          <Combobox value={f.table_id} onChange={(v) => set("table_id", v)} options={tableOptions} placeholder="— Sans table —" searchPlaceholder="Rechercher une table…" emptyText="Aucune table trouvée." />
        </Field>

        {editing && (
          <Field label="Lien de l'invitation" hint={`Le nom dans le lien peut changer : le code ${editing.code} reste toujours valable.`}>
            <CopyField value={inviteUrl({ ...editing, name: f.name || editing.name, partner_name: null })} />
          </Field>
        )}
      </DialogBody>
      <DialogFooter>
        <Button variant="secondary" size="md" onClick={onClose} disabled={!!saving}>
          Annuler
        </Button>
        {!editing && !bulk && f.kind === "digital" && (
          <Button variant="tint" size="md" icon="send" loading={saving === "send"} disabled={!!saving} onClick={() => save(true)}>
            <span className="sm:hidden">Créer et envoyer</span>
            <span className="hidden sm:inline">Créer et envoyer sur WhatsApp</span>
          </Button>
        )}
        <Button size="md" icon={editing ? "check" : "plus"} loading={saving === "save"} disabled={!!saving} onClick={() => save(false)}>
          {editing ? "Enregistrer" : bulk ? "Tout créer" : "Créer l'invitation"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}