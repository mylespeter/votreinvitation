"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { authFetch, dbOp } from "./api";
import { DEFAULT_SETTINGS, mergeSettings } from "./defaults";
import type { Invitation, Profile, ReceptionTable, Settings } from "./types";
import { canManage as canManageRole } from "./roles";

export type InvitationInput = Partial<Omit<Invitation, "id" | "code" | "created_at" | "updated_at" | "created_by">> & {
  name: string;
};

type Store = {
  loading: boolean;
  error: string | null;
  /** Compte connecté */
  me: Profile | null;
  /** Peut gérer invitations / tables / paramètres (admin ou client actif) */
  canManage: boolean;
  isAdmin: boolean;
  /** Comptes de l'équipe (pour afficher « Créée par ») */
  profiles: Profile[];
  profileById: Map<string, Profile>;
  setMe: (p: Profile) => void;
  invitations: Invitation[];
  tables: ReceptionTable[];
  settings: Settings;
  tableById: Map<string, ReceptionTable>;
  reload: () => Promise<void>;
  createInvitation: (input: InvitationInput) => Promise<Invitation>;
  updateInvitation: (id: string, patch: Partial<Invitation>) => Promise<void>;
  updateInvitations: (ids: string[], patch: Partial<Invitation>) => Promise<void>;
  deleteInvitations: (ids: string[]) => Promise<void>;
  createTable: (name: string, capacity: number, description?: string, owner_id?: string | null) => Promise<void>;
  updateTable: (id: string, patch: Partial<ReceptionTable>) => Promise<void>;
  deleteTable: (id: string) => Promise<void>;
  saveSettings: (s: Settings) => Promise<void>;
};

const Ctx = createContext<Store | null>(null);

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore doit être utilisé dans <DataProvider>");
  return v;
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [tables, setTables] = useState<ReceptionTable[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [me, setMe] = useState<Profile | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const allowed = !!me && me.active && canManageRole(me.role);

  const loadedOnce = useRef(false);
  const reload = useCallback(async () => {
    try {
      const res = await authFetch("/api/data", { cache: "no-store" });
      if (res.status === 401) return; // authFetch renvoie vers la connexion
      const json = await res.json();
      if (!res.ok) {
        if (loadedOnce.current) return; // panne passagère : on garde les données affichées
        setError(
          /relation|does not exist|schema cache/i.test(json.error ?? "")
            ? "Les tables Supabase n'existent pas encore. Vérifiez SUPABASE_DB_URL dans .env puis redémarrez le serveur (l'installation est automatique)."
            : json.error ?? "Erreur serveur",
        );
        setLoading(false);
        return;
      }
      loadedOnce.current = true;
      setError(null);
      setMe(json.me as Profile);
      setInvitations((json.invitations as Invitation[]) || []);
      setTables((json.tables as ReceptionTable[]) || []);
      setSettings(mergeSettings(json.settings));
      setProfiles((json.profiles as Profile[]) || []);
    } catch {
      if (!loadedOnce.current) setError("Connexion au serveur impossible. Vérifiez votre réseau.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    if (!allowed) return;
    // Mise à jour automatique (indicateur « ouvert » à jour) : toutes les 20 s et au retour sur l'onglet
    const tick = () => document.visibilityState === "visible" && reload();
    const timer = setInterval(tick, 20_000);
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [reload, allowed]);

  const sortedTables = useMemo(
    () => [...tables].sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at)),
    [tables]
  );
  const tableById = useMemo(() => new Map(tables.map((t) => [t.id, t])), [tables]);
  const profileById = useMemo(() => new Map(profiles.map((p) => [p.id, p])), [profiles]);

  const createInvitation = useCallback(async (input: InvitationInput) => {
    const row = await dbOp<Invitation>({ op: "invitation.create", row: input });
    setInvitations((prev) => (prev.some((x) => x.id === row.id) ? prev : [row, ...prev]));
    return row;
  }, []);

  const updateInvitations = useCallback(async (ids: string[], patch: Partial<Invitation>) => {
    if (!ids.length) return;
    const rows = await dbOp<Invitation[]>({ op: "invitation.update", ids, patch });
    const map = new Map(rows.map((r) => [r.id, r]));
    setInvitations((prev) => prev.map((x) => map.get(x.id) ?? x));
  }, []);

  const updateInvitation = useCallback((id: string, patch: Partial<Invitation>) => updateInvitations([id], patch), [updateInvitations]);

  const deleteInvitations = useCallback(async (ids: string[]) => {
    await dbOp({ op: "invitation.delete", ids });
    setInvitations((prev) => prev.filter((x) => !ids.includes(x.id)));
  }, []);

  const createTable = useCallback(
    async (name: string, capacity: number, description?: string, owner_id?: string | null) => {
      const position = tables.length ? Math.max(...tables.map((t) => t.position)) + 1 : 1;
      const row = await dbOp<ReceptionTable>({ op: "table.create", row: { name, capacity, position, description: description?.trim() || null, owner_id: owner_id || null } });
      setTables((prev) => [...prev, row]);
    },
    [tables],
  );

  const updateTable = useCallback(async (id: string, patch: Partial<ReceptionTable>) => {
    const row = await dbOp<ReceptionTable>({ op: "table.update", id, patch });
    setTables((prev) => prev.map((t) => (t.id === id ? row : t)));
  }, []);

  const deleteTable = useCallback(async (id: string) => {
    await dbOp({ op: "table.delete", id });
    setTables((prev) => prev.filter((t) => t.id !== id));
    setInvitations((prev) => prev.map((i) => (i.table_id === id ? { ...i, table_id: null } : i)));
  }, []);

  const saveSettings = useCallback(async (s: Settings) => {
    await dbOp({ op: "settings.save", data: s });
    setSettings(s);
  }, []);

  const value: Store = {
    loading,
    error,
    me,
    canManage: allowed,
    isAdmin: allowed && me?.role === "admin",
    profiles,
    profileById,
    setMe,
    invitations,
    tables: sortedTables,
    settings,
    tableById,
    reload,
    createInvitation,
    updateInvitation,
    updateInvitations,
    deleteInvitations,
    createTable,
    updateTable,
    deleteTable,
    saveSettings,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
