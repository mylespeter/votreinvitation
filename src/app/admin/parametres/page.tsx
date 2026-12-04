// // src/app/admin/parametres/page.tsx
// "use client";

// import { useEffect, useMemo, useRef, useState } from "react";
// import {
//   Button,
//   DatePicker,
//   Field,
//   IconButton,
//   Input,
//   SaveBar,
//   Select,
//   SettingsLayout,
//   SettingsRow,
//   SettingsSection,
//   Switch,
//   Textarea,
//   buttonClass,
//   parseISODate,
//   toISODate,
//   useNotify,
// } from "@/components/my-ui";
// import { Gate, Page } from "@/components/admin/Gate";
// import { TablesManager } from "@/components/tables/TablesManager";
// import { MediaUpload } from "@/components/settings/MediaUpload";
// import { useStore } from "@/lib/store";
// import { DEFAULT_SETTINGS } from "@/lib/defaults";
// import { ICON_LABELS, PROGRAMME_ICONS } from "@/lib/icons";
// import type { IconKey, Invitation, Settings, Textes } from "@/lib/types";
// import { fillTemplate, siteUrl } from "@/lib/utils";

// const TEXT_FIELDS: { k: keyof Textes; l: string; long?: boolean }[] = [
//   { k: "introLabel", l: "Ouverture — « Invitation spéciale pour »" },
//   { k: "familiesLbl", l: "Avant les familles" },
//   { k: "messageKicker", l: "Message — sur-titre" },
//   { k: "messageTitre", l: "Message — titre" },
//   { k: "calKicker", l: "Calendrier — sur-titre" },
//   { k: "calTitre", l: "Calendrier — titre" },
//   { k: "progKicker", l: "Programme — sur-titre" },
//   { k: "progTitre", l: "Programme — titre" },
//   { k: "salleKicker", l: "Lieu — sur-titre" },
//   { k: "mapsBtn", l: "Bouton Google Maps" },
//   { k: "passKicker", l: "Pass — sur-titre" },
//   { k: "passTitre", l: "Pass — titre" },
//   { k: "tableLabel", l: "Libellé « Table »" },
//   { k: "telecharger", l: "Bouton « Télécharger mon pass »" },
//   { k: "qrMsgAvant", l: "Message du QR avant le jour J", long: true },
//   { k: "qrMsgJourJ", l: "Message du QR le jour J", long: true },
// ];

// const VARS = ["nom", "couple", "date", "heure", "lien", "code", "table", "places", "lieu"];

// export default function SettingsRoute() {
//   return (
//     <Gate need="manage">
//       <SettingsPage />
//     </Gate>
//   );
// }

// function SettingsPage() {
//   const { settings, saveSettings, invitations, tableById, loading } = useStore();
//   const toast = useNotify();
//   const [d, setD] = useState<Settings>(settings);
//   const [saving, setSaving] = useState(false);
//   const loaded = useRef(false);

//   useEffect(() => {
//     if (!loaded.current && !loading) {
//       setD(settings);
//       loaded.current = true;
//     }
//   }, [settings, loading]);

//   const dirty = useMemo(() => JSON.stringify(d) !== JSON.stringify(settings), [d, settings]);
//   const up = <K extends keyof Settings>(k: K, v: Settings[K]) => setD((p) => ({ ...p, [k]: v }));
//   const upIn = <K extends "salle" | "textes" | "medias" | "whatsapp">(k: K, patch: Partial<Settings[K]>) =>
//     setD((p) => ({ ...p, [k]: { ...p[k], ...patch } }));

//   async function save() {
//     setSaving(true);
//     try {
//       await saveSettings(d);
//       toast.success("Paramètres enregistrés", { description: "L'invitation est à jour pour tous les invités." });
//     } catch (e) {
//       toast.error("Enregistrement impossible", { description: (e as Error).message });
//     } finally {
//       setSaving(false);
//     }
//   }

//   const media = (k: "photo" | "saveTheDate" | "musique") => ({
//     value: d.medias[k] === DEFAULT_SETTINGS.medias[k] ? "" : d.medias[k],
//     defaultValue: DEFAULT_SETTINGS.medias[k],
//     onChange: (url: string) => upIn("medias", { [k]: url || DEFAULT_SETTINGS.medias[k] } as Partial<Settings["medias"]>),
//   });

//   return (
//     <Page>
//       <SettingsLayout
//         title="Paramètres"
//         description="Tout le contenu de l'invitation est modifiable ici. Les tables sont enregistrées tout de suite ; le reste avec « Enregistrer »."
//         nav={[
//           { id: "couple", label: "Couple & date", icon: "calendar" },
//           { id: "message", label: "Message", icon: "message" },
//           { id: "textes", label: "Titres & libellés", icon: "edit" },
//           { id: "programme", label: "Programme", icon: "clock", badge: d.programme.length },
//           { id: "lieu", label: "Lieu", icon: "pin" },
//           { id: "whatsapp", label: "WhatsApp", icon: "send" },
//           { id: "apercu", label: "Aperçu du lien", icon: "link" },
//           { id: "medias", label: "Médias", icon: "upload" },
//           { id: "options", label: "Options", icon: "sliders" },
//           { id: "tables", label: "Tables", icon: "table" },
//         ]}
//       >
//         <SettingsSection id="couple" title="Le couple" description="Noms, date et heure du mariage.">
//           <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
//             <Field label="Prénom de la mariée">
//               <Input value={d.mariee} onChange={(e) => up("mariee", e.target.value)} />
//             </Field>
//             <Field label="Prénom du marié">
//               <Input value={d.marie} onChange={(e) => up("marie", e.target.value)} />
//             </Field>
//             <Field label="Date du mariage">
//               <DatePicker value={parseISODate(d.date)} onChange={(dt) => up("date", toISODate(dt))} />
//             </Field>
//             <Field label="Heure de début">
//               <Input type="time" value={d.heure} onChange={(e) => up("heure", e.target.value)} />
//             </Field>
//             <Field label="Familles" hint="Affiché : « Familles TUMBA & BASEDEKE »">
//               <Input value={d.familles} onChange={(e) => up("familles", e.target.value)} />
//             </Field>
//             <Field label="Hashtag">
//               <Input value={d.hashtag} onChange={(e) => up("hashtag", e.target.value)} />
//             </Field>
//           </div>
//         </SettingsSection>

//         <SettingsSection id="message" title="Mot pour les invités" description="Le texte affiché sous la photo.">
//           <Field label="Message">
//             <Textarea rows={5} value={d.message} onChange={(e) => up("message", e.target.value)} showCount maxLength={900} />
//           </Field>
//           <Field label="Verset / citation">
//             <Input value={d.verset} onChange={(e) => up("verset", e.target.value)} />
//           </Field>
//         </SettingsSection>

//         <SettingsSection
//           id="textes"
//           title="Titres & libellés"
//           description="Tous les petits textes de l'invitation."
//           footer={
//             <Button size="sm" variant="ghost" icon="refresh" onClick={() => up("textes", DEFAULT_SETTINGS.textes)}>
//               Rétablir les textes d&apos;origine
//             </Button>
//           }
//         >
//           <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
//             {TEXT_FIELDS.map((f) => (
//               <Field key={f.k} label={f.l} className={f.long ? "sm:col-span-2" : ""}>
//                 {f.long ? (
//                   <Textarea rows={2} value={d.textes[f.k]} onChange={(e) => upIn("textes", { [f.k]: e.target.value } as Partial<Textes>)} />
//                 ) : (
//                   <Input value={d.textes[f.k]} onChange={(e) => upIn("textes", { [f.k]: e.target.value } as Partial<Textes>)} />
//                 )}
//               </Field>
//             ))}
//           </div>
//         </SettingsSection>

//         <ProgrammeSection d={d} up={up} />

//         <SettingsSection id="lieu" title="Lieu de la réception" description="Utilisé pour le bouton Google Maps.">
//           <Field label="Nom de la salle">
//             <Input value={d.salle.nom} onChange={(e) => upIn("salle", { nom: e.target.value })} />
//           </Field>
//           <Field label="Adresse">
//             <Input value={d.salle.adresse} onChange={(e) => upIn("salle", { adresse: e.target.value })} />
//           </Field>
//           <Field label="Lien Google Maps précis" hint="Facultatif. Sinon, la recherche utilise le nom et l'adresse.">
//             <Input value={d.salle.lienMaps} onChange={(e) => upIn("salle", { lienMaps: e.target.value })} placeholder="https://maps.app.goo.gl/…" />
//           </Field>
//         </SettingsSection>

//         <WhatsAppSection d={d} upIn={upIn} sample={invitations[0]} tableName={invitations[0]?.table_id ? tableById.get(invitations[0].table_id)?.name : undefined} />

//         <SettingsSection id="medias" title="Médias" description="Photo du couple, lettrage « Save the date » et musique de fond.">
//           <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
//             <Field label="Photo du couple" hint="Portrait conseillé." className="max-w-[260px]">
//               <MediaUpload folder="photo" aspect="aspect-[3/4]" {...media("photo")} />
//             </Field>
//             <Field label="Lettrage « Save the date »" hint="Image transparente (SVG ou PNG)." className="max-w-[260px]">
//               <MediaUpload folder="lettrage" aspect="aspect-[3/4]" {...media("saveTheDate")} />
//             </Field>
//           </div>
//           <Field label="Musique de fond" hint="MP3 conseillé, moins de 3 Mo.">
//             <MediaUpload kind="audio" folder="musique" {...media("musique")} />
//           </Field>
//         </SettingsSection>

//         <SettingsSection id="options" title="Options de l'invitation">
//           <SettingsRow label="Flouter le QR code jusqu'au jour J" description="Le pass devient téléchargeable le jour du mariage.">
//             <Switch checked={d.qrVerrouilleAvantJourJ} onChange={(e) => up("qrVerrouilleAvantJourJ", e.target.checked)} aria-label="Flouter le QR code" />
//           </SettingsRow>
//           <SettingsRow label="Cadre doré autour de la carte" description="Désactivé par défaut (modèle v22 sans cadre).">
//             <Switch checked={!!d.cadre} onChange={(e) => up("cadre", e.target.checked)} aria-label="Cadre doré" />
//           </SettingsRow>
//           <SettingsRow label="Afficher la table sur l'invitation" description="L'invité voit sa table sur le lien et sur son pass.">
//             <Switch checked={d.afficherTable} onChange={(e) => up("afficherTable", e.target.checked)} aria-label="Afficher la table" />
//           </SettingsRow>
//         </SettingsSection>

//         <SettingsSection id="tables" title="Tables" description="Ajout, suppression, capacité et ordre. Enregistré immédiatement.">
//           <TablesManager />
//         </SettingsSection>
//       </SettingsLayout>

//       <SaveBar dirty={dirty} saving={saving} onSave={save} onReset={() => setD(settings)} />
//     </Page>
//   );
// }

// function ProgrammeSection({ d, up }: { d: Settings; up: <K extends keyof Settings>(k: K, v: Settings[K]) => void }) {
//   const items = d.programme;
//   const set = (i: number, patch: Partial<Settings["programme"][number]>) => up("programme", items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
//   const move = (i: number, dir: -1 | 1) => {
//     const n = items.slice();
//     [n[i], n[i + dir]] = [n[i + dir], n[i]];
//     up("programme", n);
//   };
//   return (
//     <SettingsSection
//       id="programme"
//       title="Programme du jour J"
//       description="Ajoutez, modifiez et réordonnez les étapes. Une adresse active le lien Google Maps."
//       footer={
//         <Button size="sm" variant="secondary" icon="plus" onClick={() => up("programme", [...items, { heure: "", titre: "Nouvelle étape", lieu: "", adresse: "", icone: "alliances" }])}>
//           Ajouter une étape
//         </Button>
//       }
//     >
//       {items.length === 0 && <p className="m-0 text-center text-[13px] text-muted">Aucune étape.</p>}
//       {items.map((it, i) => (
//         <div key={i} className="flex gap-3 border-b border-line-soft pb-4 last:border-b-0 last:pb-0">
//           <span className="inline-flex size-10 flex-none items-center justify-center rounded-full border border-accent-300 bg-accent-50 text-accent-700">
//             <svg
//               viewBox="0 0 24 24"
//               className="size-5"
//               fill="none"
//               stroke="currentColor"
//               strokeWidth={1.5}
//               strokeLinecap="round"
//               strokeLinejoin="round"
//               dangerouslySetInnerHTML={{ __html: PROGRAMME_ICONS[it.icone] ?? PROGRAMME_ICONS.alliances }}
//             />
//           </span>
//           <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)_180px]">
//             <Input value={it.heure} onChange={(e) => set(i, { heure: e.target.value })} placeholder="08h30" aria-label="Heure" />
//             <Input value={it.titre} onChange={(e) => set(i, { titre: e.target.value })} placeholder="Titre" aria-label="Titre" className="font-medium" />
//             <Select
//               aria-label="Icône"
//               value={it.icone}
//               onChange={(v) => set(i, { icone: v as IconKey })}
//               options={(Object.keys(ICON_LABELS) as IconKey[]).map((k) => ({ value: k, label: ICON_LABELS[k] }))}
//             />
//             <label className="flex items-center gap-2 text-xs text-muted sm:col-span-3">
//               Jour de cette étape (facultatif)
//               <Input type="date" value={it.date ?? ""} onChange={(e) => set(i, { date: e.target.value || undefined })} aria-label="Jour de l'étape" className="w-44" />
//             </label>
//             <Input value={it.lieu} onChange={(e) => set(i, { lieu: e.target.value })} placeholder="Lieu / description" aria-label="Lieu" className="sm:col-span-3" />
//             <Input value={it.adresse} onChange={(e) => set(i, { adresse: e.target.value })} placeholder="Adresse (facultatif — active Google Maps)" aria-label="Adresse" className="sm:col-span-3" />
//           </div>
//           <div className="flex flex-col">
//             <IconButton icon="arrow-up" label="Monter" disabled={i === 0} onClick={() => move(i, -1)} className="-rotate-45" />
//             <IconButton icon="arrow-down" label="Descendre" disabled={i === items.length - 1} onClick={() => move(i, 1)} className="rotate-45" />
//             <IconButton icon="trash" label="Supprimer l'étape" className="hover:bg-bad-bg hover:text-bad-ink" onClick={() => up("programme", items.filter((_, j) => j !== i))} />
//           </div>
//         </div>
//       ))}
//     </SettingsSection>
//   );
// }

// function WhatsAppSection({
//   d,
//   upIn,
//   sample,
//   tableName,
// }: {
//   d: Settings;
//   upIn: (k: "whatsapp", patch: Partial<Settings["whatsapp"]>) => void;
//   sample?: Invitation;
//   tableName?: string;
// }) {
//   const ta = useRef<HTMLTextAreaElement>(null);
//   const demo = sample ?? ({ name: "Couple Jean", partner_name: null, code: "482913", places: 2 } as Invitation);
//   const table = { name: tableName ?? "Table 3" };
//   const msg = fillTemplate(d.whatsapp.message, d, demo, table);
//   const title = fillTemplate(d.whatsapp.apercuTitre, d, demo, table);
//   const desc = fillTemplate(d.whatsapp.apercuDescription, d, demo, table);
//   const img = d.whatsapp.apercuImage || "/invitation/og-default.jpg";
//   const host = (() => {
//     try {
//       return new URL(siteUrl()).host;
//     } catch {
//       return "";
//     }
//   })();

//   const insert = (v: string) => {
//     const el = ta.current;
//     const tag = `{${v}}`;
//     if (!el) return upIn("whatsapp", { message: d.whatsapp.message + tag });
//     const s = el.selectionStart;
//     const e = el.selectionEnd;
//     upIn("whatsapp", { message: d.whatsapp.message.slice(0, s) + tag + d.whatsapp.message.slice(e) });
//     requestAnimationFrame(() => {
//       el.focus();
//       el.setSelectionRange(s + tag.length, s + tag.length);
//     });
//   };

//   const preview = (
//     <div className="flex flex-col gap-1.5">
//       <span className="text-[13px] font-semibold">Aperçu {sample ? `(${demo.name})` : "(exemple)"}</span>
//       <div className="rounded-lg bg-soft p-3">
//         <div className="ml-auto max-w-[300px] rounded-lg rounded-tr-sm bg-ok-bg p-1 shadow-pop">
//           <div className="overflow-hidden rounded-md bg-card">
//             {/* eslint-disable-next-line @next/next/no-img-element */}
//             <img src={img} alt="" className="aspect-[1200/630] w-full object-cover" />
//             <div className="px-2.5 py-2">
//               <p className="m-0 line-clamp-2 text-[13px] font-semibold text-ink">{title}</p>
//               <p className="m-0 line-clamp-2 text-xs text-muted">{desc}</p>
//               <p className="m-0 mt-0.5 text-[11px] text-faint">{host}</p>
//             </div>
//           </div>
//           <p className="m-0 whitespace-pre-wrap break-words px-1.5 pb-1 pt-1.5 text-[13px] leading-[18px] text-ink">
//             {msg.split(/(https?:\/\/\S+)/g).map((part, i) =>
//               /^https?:\/\//.test(part) ? (
//                 <span key={i} className="text-info underline">
//                   {part}
//                 </span>
//               ) : (
//                 part
//               ),
//             )}
//           </p>
//           <p className="m-0 px-1.5 pb-0.5 text-right text-[10px] text-muted">12:00 ✓✓</p>
//         </div>
//       </div>
//     </div>
//   );

//   return (
//     <>
//       <SettingsSection id="whatsapp" title="Message WhatsApp" description="Envoyé avec le lien personnel de chaque invité. Cliquez une variable pour l'insérer.">
//         <div className="flex flex-wrap gap-1.5">
//           {VARS.map((v) => (
//             <button key={v} type="button" onClick={() => insert(v)} className={buttonClass({ variant: "tint", size: "sm", className: "font-mono font-medium" })}>
//               {`{${v}}`}
//             </button>
//           ))}
//         </div>
//         <Field label="Message">
//           <Textarea ref={ta} rows={9} value={d.whatsapp.message} onChange={(e) => upIn("whatsapp", { message: e.target.value })} />
//         </Field>
//         <Field label="Indicatif pays par défaut" hint="Ajouté aux numéros qui commencent par 0 (243 pour la RDC).">
//           <Input className="max-w-32" inputMode="numeric" value={d.whatsapp.indicatifPays} onChange={(e) => upIn("whatsapp", { indicatifPays: e.target.value.replace(/\D/g, "") })} />
//         </Field>
//         {preview}
//       </SettingsSection>

//       <SettingsSection
//         id="apercu"
//         title="Aperçu du lien"
//         description="Image, titre et description que WhatsApp affiche sous le lien. WhatsApp garde l'aperçu en cache : un changement peut tarder sur un lien déjà partagé."
//       >
//         <Field label="Image" hint="1200 × 630 px conseillé — redimensionnée automatiquement.">
//           <MediaUpload folder="apercu" maxWidth={1200} aspect="aspect-[1200/630]" value={d.whatsapp.apercuImage} defaultValue="/invitation/og-default.jpg" onChange={(url) => upIn("whatsapp", { apercuImage: url })} />
//         </Field>
//         <Field label="Titre">
//           <Input value={d.whatsapp.apercuTitre} onChange={(e) => upIn("whatsapp", { apercuTitre: e.target.value })} />
//         </Field>
//         <Field label="Description">
//           <Input value={d.whatsapp.apercuDescription} onChange={(e) => upIn("whatsapp", { apercuDescription: e.target.value })} />
//         </Field>
//       </SettingsSection>
//     </>
//   );
// }
// src/app/admin/parametres/page.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Button,
  DatePicker,
  Field,
  IconButton,
  Input,
  SaveBar,
  Select,
  SettingsLayout,
  SettingsRow,
  SettingsSection,
  Switch,
  Textarea,
  buttonClass,
  parseISODate,
  toISODate,
  useNotify,
} from "@/components/my-ui";
import { Gate, Page } from "@/components/admin/Gate";
import { TablesManager } from "@/components/tables/TablesManager";
import { MediaUpload } from "@/components/settings/MediaUpload";
import { useStore } from "@/lib/store";
import { DEFAULT_SETTINGS } from "@/lib/defaults";
import { ICON_LABELS, PROGRAMME_ICONS } from "@/lib/icons";
import type { IconKey, Invitation, Settings, Textes } from "@/lib/types";
import { fillTemplate, siteUrl } from "@/lib/utils";

const TEXT_FIELDS: { k: keyof Textes; l: string; long?: boolean }[] = [
  { k: "introLabel", l: "Ouverture — « Invitation spéciale pour »" },
  { k: "familiesLbl", l: "Avant les familles" },
  { k: "messageKicker", l: "Message — sur-titre" },
  { k: "messageTitre", l: "Message — titre" },
  { k: "calKicker", l: "Calendrier — sur-titre" },
  { k: "calTitre", l: "Calendrier — titre" },
  { k: "progKicker", l: "Programme — sur-titre" },
  { k: "progTitre", l: "Programme — titre" },
  { k: "salleKicker", l: "Lieu — sur-titre" },
  { k: "mapsBtn", l: "Bouton Google Maps" },
  { k: "passKicker", l: "Pass — sur-titre" },
  { k: "passTitre", l: "Pass — titre" },
  { k: "tableLabel", l: "Libellé « Table »" },
  { k: "telecharger", l: "Bouton « Télécharger mon pass »" },
  { k: "qrMsgAvant", l: "Message du QR avant le jour J", long: true },
  { k: "qrMsgJourJ", l: "Message du QR le jour J", long: true },
];

const VARS = ["nom", "couple", "date", "heure", "lien", "code", "table", "places", "lieu"];

export default function SettingsRoute() {
  // Page réservée à l'administrateur uniquement
  return (
    <Gate need="admin">
      <SettingsPage />
    </Gate>
  );
}

function SettingsPage() {
  const { settings, saveSettings, invitations, tableById, loading } = useStore();
  const toast = useNotify();
  const [d, setD] = useState<Settings>(settings);
  const [saving, setSaving] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    if (!loaded.current && !loading) {
      setD(settings);
      loaded.current = true;
    }
  }, [settings, loading]);

  const dirty = useMemo(() => JSON.stringify(d) !== JSON.stringify(settings), [d, settings]);
  const up = <K extends keyof Settings>(k: K, v: Settings[K]) => setD((p) => ({ ...p, [k]: v }));
  const upIn = <K extends "salle" | "textes" | "medias" | "whatsapp">(k: K, patch: Partial<Settings[K]>) =>
    setD((p) => ({ ...p, [k]: { ...p[k], ...patch } }));

  async function save() {
    setSaving(true);
    try {
      await saveSettings(d);
      toast.success("Paramètres enregistrés", { description: "L'invitation est à jour pour tous les invités." });
    } catch (e) {
      toast.error("Enregistrement impossible", { description: (e as Error).message });
    } finally {
      setSaving(false);
    }
  }

  const media = (k: "photo" | "saveTheDate" | "musique") => ({
    value: d.medias[k] === DEFAULT_SETTINGS.medias[k] ? "" : d.medias[k],
    defaultValue: DEFAULT_SETTINGS.medias[k],
    onChange: (url: string) => upIn("medias", { [k]: url || DEFAULT_SETTINGS.medias[k] } as Partial<Settings["medias"]>),
  });

  return (
    <Page>
      <SettingsLayout
        title="Paramètres"
        description="Tout le contenu de l'invitation est modifiable ici. Les tables sont enregistrées tout de suite ; le reste avec « Enregistrer »."
        nav={[
          { id: "couple", label: "Couple & date", icon: "calendar" },
          { id: "message", label: "Message", icon: "message" },
          { id: "textes", label: "Titres & libellés", icon: "edit" },
          { id: "programme", label: "Programme", icon: "clock", badge: d.programme.length },
          { id: "lieu", label: "Lieu", icon: "pin" },
          { id: "whatsapp", label: "WhatsApp", icon: "send" },
          { id: "apercu", label: "Aperçu du lien", icon: "link" },
          { id: "medias", label: "Médias", icon: "upload" },
          { id: "options", label: "Options", icon: "sliders" },
          { id: "tables", label: "Tables", icon: "table" },
        ]}
      >
        <SettingsSection id="couple" title="Le couple" description="Noms, date et heure du mariage.">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Prénom de la mariée">
              <Input value={d.mariee} onChange={(e) => up("mariee", e.target.value)} />
            </Field>
            <Field label="Prénom du marié">
              <Input value={d.marie} onChange={(e) => up("marie", e.target.value)} />
            </Field>
            <Field label="Date du mariage">
              <DatePicker value={parseISODate(d.date)} onChange={(dt) => up("date", toISODate(dt))} />
            </Field>
            <Field label="Heure de début">
              <Input type="time" value={d.heure} onChange={(e) => up("heure", e.target.value)} />
            </Field>
            <Field label="Familles" hint="Affiché : « Familles TUMBA & BASEDEKE »">
              <Input value={d.familles} onChange={(e) => up("familles", e.target.value)} />
            </Field>
            <Field label="Hashtag">
              <Input value={d.hashtag} onChange={(e) => up("hashtag", e.target.value)} />
            </Field>
          </div>
        </SettingsSection>

        <SettingsSection id="message" title="Mot pour les invités" description="Le texte affiché sous la photo.">
          <Field label="Message">
            <Textarea rows={5} value={d.message} onChange={(e) => up("message", e.target.value)} showCount maxLength={900} />
          </Field>
          <Field label="Verset / citation">
            <Input value={d.verset} onChange={(e) => up("verset", e.target.value)} />
          </Field>
        </SettingsSection>

        <SettingsSection
          id="textes"
          title="Titres & libellés"
          description="Tous les petits textes de l'invitation."
          footer={
            <Button size="sm" variant="ghost" icon="refresh" onClick={() => up("textes", DEFAULT_SETTINGS.textes)}>
              Rétablir les textes d&apos;origine
            </Button>
          }
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {TEXT_FIELDS.map((f) => (
              <Field key={f.k} label={f.l} className={f.long ? "sm:col-span-2" : ""}>
                {f.long ? (
                  <Textarea rows={2} value={d.textes[f.k]} onChange={(e) => upIn("textes", { [f.k]: e.target.value } as Partial<Textes>)} />
                ) : (
                  <Input value={d.textes[f.k]} onChange={(e) => upIn("textes", { [f.k]: e.target.value } as Partial<Textes>)} />
                )}
              </Field>
            ))}
          </div>
        </SettingsSection>

        <ProgrammeSection d={d} up={up} />

        <SettingsSection id="lieu" title="Lieu de la réception" description="Utilisé pour le bouton Google Maps.">
          <Field label="Nom de la salle">
            <Input value={d.salle.nom} onChange={(e) => upIn("salle", { nom: e.target.value })} />
          </Field>
          <Field label="Adresse">
            <Input value={d.salle.adresse} onChange={(e) => upIn("salle", { adresse: e.target.value })} />
          </Field>
          <Field label="Lien Google Maps précis" hint="Facultatif. Sinon, la recherche utilise le nom et l'adresse.">
            <Input value={d.salle.lienMaps} onChange={(e) => upIn("salle", { lienMaps: e.target.value })} placeholder="https://maps.app.goo.gl/…" />
          </Field>
        </SettingsSection>

        <WhatsAppSection d={d} upIn={upIn} sample={invitations[0]} tableName={invitations[0]?.table_id ? tableById.get(invitations[0].table_id)?.name : undefined} />

        <SettingsSection id="medias" title="Médias" description="Photo du couple, lettrage « Save the date » et musique de fond.">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Photo du couple" hint="Portrait conseillé." className="max-w-[260px]">
              <MediaUpload folder="photo" aspect="aspect-[3/4]" {...media("photo")} />
            </Field>
            <Field label="Lettrage « Save the date »" hint="Image transparente (SVG ou PNG)." className="max-w-[260px]">
              <MediaUpload folder="lettrage" aspect="aspect-[3/4]" {...media("saveTheDate")} />
            </Field>
          </div>
          <Field label="Musique de fond" hint="MP3 conseillé, moins de 3 Mo.">
            <MediaUpload kind="audio" folder="musique" {...media("musique")} />
          </Field>
        </SettingsSection>

        <SettingsSection id="options" title="Options de l'invitation">
          <SettingsRow label="Flouter le QR code jusqu'au jour J" description="Le pass devient téléchargeable le jour du mariage.">
            <Switch checked={d.qrVerrouilleAvantJourJ} onChange={(e) => up("qrVerrouilleAvantJourJ", e.target.checked)} aria-label="Flouter le QR code" />
          </SettingsRow>
          <SettingsRow label="Cadre doré autour de la carte" description="Désactivé par défaut (modèle v22 sans cadre).">
            <Switch checked={!!d.cadre} onChange={(e) => up("cadre", e.target.checked)} aria-label="Cadre doré" />
          </SettingsRow>
          <SettingsRow label="Afficher la table sur l'invitation" description="L'invité voit sa table sur le lien et sur son pass.">
            <Switch checked={d.afficherTable} onChange={(e) => up("afficherTable", e.target.checked)} aria-label="Afficher la table" />
          </SettingsRow>
        </SettingsSection>

        <SettingsSection id="tables" title="Tables" description="Ajout, suppression, capacité et ordre. Enregistré immédiatement.">
          <TablesManager />
        </SettingsSection>
      </SettingsLayout>

      <SaveBar dirty={dirty} saving={saving} onSave={save} onReset={() => setD(settings)} />
    </Page>
  );
}

function ProgrammeSection({ d, up }: { d: Settings; up: <K extends keyof Settings>(k: K, v: Settings[K]) => void }) {
  const items = d.programme;
  const set = (i: number, patch: Partial<Settings["programme"][number]>) => up("programme", items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  const move = (i: number, dir: -1 | 1) => {
    const n = items.slice();
    [n[i], n[i + dir]] = [n[i + dir], n[i]];
    up("programme", n);
  };
  return (
    <SettingsSection
      id="programme"
      title="Programme du jour J"
      description="Ajoutez, modifiez et réordonnez les étapes. Une adresse active le lien Google Maps."
      footer={
        <Button size="sm" variant="secondary" icon="plus" onClick={() => up("programme", [...items, { heure: "", titre: "Nouvelle étape", lieu: "", adresse: "", icone: "alliances" }])}>
          Ajouter une étape
        </Button>
      }
    >
      {items.length === 0 && <p className="m-0 text-center text-[13px] text-muted">Aucune étape.</p>}
      {items.map((it, i) => (
        <div key={i} className="flex gap-3 border-b border-line-soft pb-4 last:border-b-0 last:pb-0">
          <span className="inline-flex size-10 flex-none items-center justify-center rounded-full border border-accent-300 bg-accent-50 text-accent-700">
            <svg
              viewBox="0 0 24 24"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              dangerouslySetInnerHTML={{ __html: PROGRAMME_ICONS[it.icone] ?? PROGRAMME_ICONS.alliances }}
            />
          </span>
          <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)_180px]">
            <Input value={it.heure} onChange={(e) => set(i, { heure: e.target.value })} placeholder="08h30" aria-label="Heure" />
            <Input value={it.titre} onChange={(e) => set(i, { titre: e.target.value })} placeholder="Titre" aria-label="Titre" className="font-medium" />
            <Select
              aria-label="Icône"
              value={it.icone}
              onChange={(v) => set(i, { icone: v as IconKey })}
              options={(Object.keys(ICON_LABELS) as IconKey[]).map((k) => ({ value: k, label: ICON_LABELS[k] }))}
            />
            <label className="flex items-center gap-2 text-xs text-muted sm:col-span-3">
              Jour de cette étape (facultatif)
              <Input type="date" value={it.date ?? ""} onChange={(e) => set(i, { date: e.target.value || undefined })} aria-label="Jour de l'étape" className="w-44" />
            </label>
            <Input value={it.lieu} onChange={(e) => set(i, { lieu: e.target.value })} placeholder="Lieu / description" aria-label="Lieu" className="sm:col-span-3" />
            <Input value={it.adresse} onChange={(e) => set(i, { adresse: e.target.value })} placeholder="Adresse (facultatif — active Google Maps)" aria-label="Adresse" className="sm:col-span-3" />
          </div>
          <div className="flex flex-col">
            <IconButton icon="arrow-up" label="Monter" disabled={i === 0} onClick={() => move(i, -1)} className="-rotate-45" />
            <IconButton icon="arrow-down" label="Descendre" disabled={i === items.length - 1} onClick={() => move(i, 1)} className="rotate-45" />
            <IconButton icon="trash" label="Supprimer l'étape" className="hover:bg-bad-bg hover:text-bad-ink" onClick={() => up("programme", items.filter((_, j) => j !== i))} />
          </div>
        </div>
      ))}
    </SettingsSection>
  );
}

function WhatsAppSection({
  d,
  upIn,
  sample,
  tableName,
}: {
  d: Settings;
  upIn: (k: "whatsapp", patch: Partial<Settings["whatsapp"]>) => void;
  sample?: Invitation;
  tableName?: string;
}) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const demo = sample ?? ({ name: "Couple Jean", partner_name: null, code: "482913", places: 2 } as Invitation);
  const table = { name: tableName ?? "Table 3" };
  const msg = fillTemplate(d.whatsapp.message, d, demo, table);
  const title = fillTemplate(d.whatsapp.apercuTitre, d, demo, table);
  const desc = fillTemplate(d.whatsapp.apercuDescription, d, demo, table);
  const img = d.whatsapp.apercuImage || "/invitation/og-default.jpg";
  const host = (() => {
    try {
      return new URL(siteUrl()).host;
    } catch {
      return "";
    }
  })();

  const insert = (v: string) => {
    const el = ta.current;
    const tag = `{${v}}`;
    if (!el) return upIn("whatsapp", { message: d.whatsapp.message + tag });
    const s = el.selectionStart;
    const e = el.selectionEnd;
    upIn("whatsapp", { message: d.whatsapp.message.slice(0, s) + tag + d.whatsapp.message.slice(e) });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + tag.length, s + tag.length);
    });
  };

  const preview = (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-semibold">Aperçu {sample ? `(${demo.name})` : "(exemple)"}</span>
      <div className="rounded-lg bg-soft p-3">
        <div className="ml-auto max-w-[300px] rounded-lg rounded-tr-sm bg-ok-bg p-1 shadow-pop">
          <div className="overflow-hidden rounded-md bg-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img} alt="" className="aspect-[1200/630] w-full object-cover" />
            <div className="px-2.5 py-2">
              <p className="m-0 line-clamp-2 text-[13px] font-semibold text-ink">{title}</p>
              <p className="m-0 line-clamp-2 text-xs text-muted">{desc}</p>
              <p className="m-0 mt-0.5 text-[11px] text-faint">{host}</p>
            </div>
          </div>
          <p className="m-0 whitespace-pre-wrap break-words px-1.5 pb-1 pt-1.5 text-[13px] leading-[18px] text-ink">
            {msg.split(/(https?:\/\/\S+)/g).map((part, i) =>
              /^https?:\/\//.test(part) ? (
                <span key={i} className="text-info underline">
                  {part}
                </span>
              ) : (
                part
              ),
            )}
          </p>
          <p className="m-0 px-1.5 pb-0.5 text-right text-[10px] text-muted">12:00 ✓✓</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <SettingsSection id="whatsapp" title="Message WhatsApp" description="Envoyé avec le lien personnel de chaque invité. Cliquez une variable pour l'insérer.">
        <div className="flex flex-wrap gap-1.5">
          {VARS.map((v) => (
            <button key={v} type="button" onClick={() => insert(v)} className={buttonClass({ variant: "tint", size: "sm", className: "font-mono font-medium" })}>
              {`{${v}}`}
            </button>
          ))}
        </div>
        <Field label="Message">
          <Textarea ref={ta} rows={9} value={d.whatsapp.message} onChange={(e) => upIn("whatsapp", { message: e.target.value })} />
        </Field>
        <Field label="Indicatif pays par défaut" hint="Ajouté aux numéros qui commencent par 0 (243 pour la RDC).">
          <Input className="max-w-32" inputMode="numeric" value={d.whatsapp.indicatifPays} onChange={(e) => upIn("whatsapp", { indicatifPays: e.target.value.replace(/\D/g, "") })} />
        </Field>
        {preview}
      </SettingsSection>

      <SettingsSection
        id="apercu"
        title="Aperçu du lien"
        description="Image, titre et description que WhatsApp affiche sous le lien. WhatsApp garde l'aperçu en cache : un changement peut tarder sur un lien déjà partagé."
      >
        <Field label="Image" hint="1200 × 630 px conseillé — redimensionnée automatiquement.">
          <MediaUpload folder="apercu" maxWidth={1200} aspect="aspect-[1200/630]" value={d.whatsapp.apercuImage} defaultValue="/invitation/og-default.jpg" onChange={(url) => upIn("whatsapp", { apercuImage: url })} />
        </Field>
        <Field label="Titre">
          <Input value={d.whatsapp.apercuTitre} onChange={(e) => upIn("whatsapp", { apercuTitre: e.target.value })} />
        </Field>
        <Field label="Description">
          <Input value={d.whatsapp.apercuDescription} onChange={(e) => upIn("whatsapp", { apercuDescription: e.target.value })} />
        </Field>
      </SettingsSection>
    </>
  );
}