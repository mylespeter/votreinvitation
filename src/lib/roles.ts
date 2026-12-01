import type { Role } from "./types";

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Administrateur",
  client: "Client",
  service: "Service",
};

export const ROLE_DESCRIPTION: Record<Role, string> = {
  admin: "Gère les comptes et tout le reste.",
  client: "Gère les invitations du mariage.",
  service: "Aucun accès pour le moment.",
};

export const ROLE_TONE: Record<Role, "violet" | "info" | "neutral"> = {
  admin: "violet",
  client: "info",
  service: "neutral",
};

/** Peut gérer les invitations, tables et paramètres */
export const canManage = (role?: Role | null) => role === "admin" || role === "client";
export const isAdmin = (role?: Role | null) => role === "admin";
