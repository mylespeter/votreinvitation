import type { IconKey } from "./types";

/** Icônes du programme (reprises de l'invitation d'origine). */
export const PROGRAMME_ICONS: Record<IconKey, string> = {
  commune: '<path d="M3 21h18M4 10h16M12 3 3.5 8h17L12 3z"/><path d="M6 10v8M10 10v8M14 10v8M18 10v8M4.5 18h15"/>',
  eglise: '<path d="M12 2v5M10 4h4"/><path d="M6 21V11l6-4 6 4v10"/><path d="M3 21h18M10 21v-4a2 2 0 0 1 4 0v4"/><circle cx="12" cy="12" r="1.5"/>',
  alliances: '<circle cx="9" cy="14" r="5.5"/><circle cx="15" cy="14" r="5.5"/><path d="m13 4 2-2 2 2-2 2.5z"/>',
  photo: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="4"/>',
  cocktail: '<path d="M8 3h8l-1 7a3 3 0 0 1-6 0L8 3zM12 13v7M9 21h6"/><path d="M16 3h1l-1 7a3 3 0 0 1-2 .5"/>',
  diner: '<path d="M7 3v8a2 2 0 0 0 2 2v8M5 3v5a2 2 0 0 0 4 0V3M17 21V3c-2 1-3 4-3 7v3h3"/>',
  musique: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  gateau: '<path d="M4 21h16M5 21v-6h14v6M7 15v-4h10v4M12 11V8"/><path d="M12 4c1 1 1 2.5 0 3-1-.5-1-2 0-3z"/>',
  voiture: '<path d="M5 16h14M3 16v-3l2-5h14l2 5v3"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
};

export const ICON_LABELS: Record<IconKey, string> = {
  commune: "Mairie / commune",
  eglise: "Église",
  alliances: "Alliances",
  photo: "Photo",
  cocktail: "Cocktail",
  diner: "Dîner",
  musique: "Musique",
  gateau: "Gâteau",
  voiture: "Voiture",
};
