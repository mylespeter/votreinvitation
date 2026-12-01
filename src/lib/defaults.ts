import type { Settings } from "./types";

/** Valeurs par défaut — reprises de l'invitation d'origine. Tout est modifiable dans Paramètres. */
export const DEFAULT_SETTINGS: Settings = {
  mariee: "Salif",
  marie: "Plamedie",
  date: "2026-12-24",
  heure: "14:00",
  familles: "TUMBA & BASEDEKE",
  hashtag: "#SalifEtPlamedie2026",
  message:
    "Deux cœurs, une seule promesse. Par la grâce de Dieu et avec la bénédiction de nos familles, nous avons choisi d'unir nos vies. Votre présence à nos côtés rendra ce jour encore plus précieux : nous serions honorés de célébrer cet amour avec vous.",
  verset: "« Ainsi ils ne sont plus deux, mais une seule chair. » — Matthieu 19:6",
  programme: [
    { date: "2026-12-23", heure: "08h30", titre: "Mariage civil", lieu: "Commune de Lubumbashi", adresse: "Avenue Sendwe", icone: "commune" },
    { date: "2026-12-24", heure: "14h00", titre: "Bénédiction à l'église", lieu: "Église Arche de Vie", adresse: "Vallée, référence école Kugwa School, derrière l'église Eaux Vives", icone: "eglise" },
    { date: "2026-12-24", heure: "19h30", titre: "Soirée dansante", lieu: "Salle Famille K", adresse: "231 avenue Likasi, coin avenue du Cobalt", icone: "musique" },
  ],
  salle: { nom: "Salle Famille K", adresse: "231 avenue Likasi, coin avenue du Cobalt, Lubumbashi", lienMaps: "" },
  textes: {
    introLabel: "Invitation spéciale pour",
    familiesLbl: "Avec la bénédiction des",
    messageKicker: "Un mot pour vous",
    messageTitre: "Avec tout notre amour",
    calKicker: "Notez la date",
    calTitre: "Le grand jour",
    progKicker: "Le jour J",
    progTitre: "Programme",
    salleKicker: "Lieu de la réception",
    mapsBtn: "Voir l'itinéraire sur Google Maps",
    passKicker: "Votre pass d'entrée",
    passTitre: "Code QR",
    qrMsgAvant: "Votre code QR s'affichera ici le jour J. Vous le présenterez à l'accueil de la réception.",
    qrMsgJourJ: "Merci de présenter ce code à l'accueil de la réception.",
    telecharger: "Télécharger mon pass",
    tableLabel: "Table",
  },
  qrVerrouilleAvantJourJ: true,
  afficherTable: true,
  cadre: false,
  medias: {
    photo: "/invitation/photo.jpg",
    saveTheDate: "/invitation/save-the-date.svg",
    musique: "/invitation/musique.mp3",
  },
  whatsapp: {
    message:
      "Bonjour {nom} 💛\n\nC'est avec une immense joie que {couple} vous invitent à célébrer leur mariage le {date}.\n\n✨ Votre invitation personnelle ({places} place(s)) :\n{lien}\n\n🔑 Code d'invitation : {code}\n\nAu plaisir de vous voir 🙏",
    indicatifPays: "243",
    apercuTitre: "Invitation au mariage de {couple}",
    apercuDescription: "{nom}, vous êtes invité(e) — {date}",
    apercuImage: "",
  },
};

/** Fusion profonde des paramètres enregistrés avec les valeurs par défaut. */
export function mergeSettings(raw: unknown): Settings {
  const d = DEFAULT_SETTINGS;
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Settings>;
  return {
    ...d,
    ...r,
    programme: Array.isArray(r.programme) ? r.programme : d.programme,
    salle: { ...d.salle, ...(r.salle || {}) },
    textes: { ...d.textes, ...(r.textes || {}) },
    medias: { ...d.medias, ...(r.medias || {}) },
    whatsapp: { ...d.whatsapp, ...(r.whatsapp || {}) },
  };
}
