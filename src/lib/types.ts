export type IconKey =
  | "commune"
  | "eglise"
  | "alliances"
  | "photo"
  | "cocktail"
  | "diner"
  | "musique"
  | "gateau"
  | "voiture";

export type ProgrammeItem = {
  /** Jour de l'étape (AAAA-MM-JJ), facultatif : affiché si l'étape n'a pas lieu le jour principal */
  date?: string;
  heure: string;
  titre: string;
  lieu: string;
  adresse: string;
  icone: IconKey;
};

export type Textes = {
  introLabel: string;
  familiesLbl: string;
  messageKicker: string;
  messageTitre: string;
  calKicker: string;
  calTitre: string;
  progKicker: string;
  progTitre: string;
  salleKicker: string;
  mapsBtn: string;
  passKicker: string;
  passTitre: string;
  qrMsgAvant: string;
  qrMsgJourJ: string;
  telecharger: string;
  tableLabel: string;
};

export type Settings = {
  mariee: string;
  marie: string;
  date: string; // AAAA-MM-JJ
  heure: string; // HH:MM
  familles: string;
  hashtag: string;
  message: string;
  verset: string;
  programme: ProgrammeItem[];
  salle: { nom: string; adresse: string; lienMaps: string };
  textes: Textes;
  qrVerrouilleAvantJourJ: boolean;
  afficherTable: boolean;
  /** Cadre doré autour de la carte (désactivé par défaut : modèle v22 « sans cadre »). */
  cadre: boolean;
  medias: { photo: string; saveTheDate: string; musique: string };
  whatsapp: {
    message: string;
    indicatifPays: string;
    apercuTitre: string;
    apercuDescription: string;
    apercuImage: string;
  };
};

export type InvitationKind = "digital" | "paper";
export type InvitationCategory = "solo" | "couple" | "famille";

export type ReceptionTable = {
  id: string;
  name: string;
  capacity: number;
  position: number;
  description: string | null;
  /** null = table partagée ; sinon réservée à cette personne (et à l'admin) */
  owner_id: string | null;
  created_at: string;
};

export type Invitation = {
  id: string;
  code: string;
  kind: InvitationKind;
  category: InvitationCategory;
  name: string;
  partner_name: string | null;
  places: number;
  phone: string | null;
  table_id: string | null;
  notes: string | null;
  sent_at: string | null;
  delivered_at: string | null;
  open_count: number;
  first_opened_at: string | null;
  last_opened_at: string | null;
  checked_in_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type Role = "admin" | "client" | "service";

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: Role;
  active: boolean;
  created_at: string;
  updated_at: string;
};

/** Compte vu par l'administrateur (avec infos de connexion). */
export type Account = Profile & {
  last_sign_in_at: string | null;
  invitations_count: number;
};
