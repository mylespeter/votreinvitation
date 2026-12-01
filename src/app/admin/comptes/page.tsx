// src/app/admin/comptes/page.tsx
"use client";

import { authFetch } from "@/lib/api";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Badge,
  Button,
  Card,
  ChoiceCards,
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
  Input,
  InputGroup,
  MenuItem,
  MenuSeparator,
  PasswordInput,
  PersonCell,
  Select,
  StatLine,
  SwitchRow,
  TableActions,
  TableLoading,
  norm,
  useConfirm,
  useNotify,
  type Column,
} from "@/components/my-ui";
import { Gate, Page, PageHeader } from "@/components/admin/Gate";
import { useStore } from "@/lib/store";
import { ROLE_DESCRIPTION, ROLE_LABEL, ROLE_TONE } from "@/lib/roles";
import type { Account, Role } from "@/lib/types";
import { fmtDateTime, timeAgo } from "@/lib/utils";

export default function AccountsRoute() {
  return (
    <Gate need="admin">
      <AccountsPage />
    </Gate>
  );
}

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await authFetch(url, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Erreur ${res.status}`);
  return json as T;
}

function AccountsPage() {
  const { me, reload: reloadStore } = useStore();
  const toast = useNotify();
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const { confirm, dialog } = useConfirm();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [roleF, setRoleF] = useState("all");
  const [statusF, setStatusF] = useState("all");
  const [editing, setEditing] = useState<Account | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { accounts } = await api<{ accounts: Account[] }>("/api/accounts");
      setAccounts(accounts);
    } catch (e) {
      toastRef.current.error("Chargement impossible", { description: (e as Error).message });
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const rows = useMemo(() => {
    const needle = norm(q.trim());
    return accounts.filter((a) => {
      if (roleF !== "all" && a.role !== roleF) return false;
      if (statusF === "active" && !a.active) return false;
      if (statusF === "inactive" && a.active) return false;
      if (needle && !norm(`${a.full_name} ${a.email} ${a.phone ?? ""}`).includes(needle)) return false;
      return true;
    });
  }, [accounts, q, roleF, statusF]);

  const count = (r: Role) => accounts.filter((a) => a.role === r).length;

  async function patch(a: Account, body: Partial<Account> & { password?: string }, ok: string) {
    try {
      const { account } = await api<{ account: Account }>(`/api/accounts/${a.id}`, { method: "PATCH", body: JSON.stringify(body) });
      setAccounts((list) => list.map((x) => (x.id === a.id ? { ...x, ...account } : x)));
      toast.success(ok);
      if (a.id === me?.id) reloadStore();
    } catch (e) {
      toast.error("Modification impossible", { description: (e as Error).message });
    }
  }

  async function remove(a: Account) {
    const ok = await confirm({
      title: `Supprimer le compte de ${a.full_name || a.email} ?`,
      description: `${a.invitations_count} invitation(s) créée(s) par ce compte resteront, sans créateur. Action définitive.`,
      confirmLabel: "Supprimer",
      tone: "danger",
    });
    if (!ok) return;
    try {
      await api(`/api/accounts/${a.id}`, { method: "DELETE" });
      setAccounts((list) => list.filter((x) => x.id !== a.id));
      toast.success("Compte supprimé");
    } catch (e) {
      toast.error("Suppression impossible", { description: (e as Error).message });
    }
  }

  async function toggleActive(a: Account) {
    if (a.active) {
      const ok = await confirm({
        title: `Désactiver ${a.full_name || a.email} ?`,
        description: "La personne ne pourra plus se connecter. Vous pourrez la réactiver.",
        confirmLabel: "Désactiver",
        tone: "danger",
      });
      if (!ok) return;
    }
    patch(a, { active: !a.active }, a.active ? "Compte désactivé" : "Compte réactivé");
  }

  const columns: Column<Account>[] = [
    {
      key: "name",
      header: "Personne",
      mobile: "title",
      sort: (a) => norm(a.full_name || a.email),
      cell: (a) => (
        <PersonCell
          name={a.full_name || a.email}
          sub={
            <>
              {a.email}
              {a.id === me?.id && " · vous"}
            </>
          }
          muted={!a.active}
        />
      ),
    },
    {
      key: "role",
      header: "Rôle",
      width: "140px",
      mobile: "aside",
      sort: (a) => a.role,
      cell: (a) => (
        <Badge tone={ROLE_TONE[a.role]} size="sm">
          {ROLE_LABEL[a.role]}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Statut",
      width: "112px",
      sort: (a) => (a.active ? 1 : 0),
      cell: (a) =>
        a.active ? (
          <Badge tone="ok" size="sm" dot>
            Actif
          </Badge>
        ) : (
          <Badge tone="bad" size="sm" dot>
            Désactivé
          </Badge>
        ),
    },
    {
      key: "invitations",
      header: "Invitations",
      width: "110px",
      align: "right",
      firstDir: -1,
      sort: (a) => a.invitations_count,
      cell: (a) =>
        a.invitations_count ? (
          <Link href={`/admin/invitations?kind=all&creator=${a.id}`} className="font-medium tabular-nums text-accent-700 no-underline hover:underline" data-tip="Voir ses invitations">
            {a.invitations_count}
          </Link>
        ) : (
          <span className="tabular-nums text-muted">0</span>
        ),
    },
    { key: "phone", header: "Téléphone", width: "140px", hide: "lg", cell: (a) => <span className="ui-trunc text-[13px]">{a.phone || "—"}</span> },
    {
      key: "last",
      header: "Dernière connexion",
      width: "160px",
      hide: "md",
      firstDir: -1,
      sort: (a) => a.last_sign_in_at ?? "",
      cell: (a) => (
        <span className="text-[13px] text-ink-2" data-tip={a.last_sign_in_at ? fmtDateTime(a.last_sign_in_at) : undefined}>
          {a.last_sign_in_at ? timeAgo(a.last_sign_in_at) : "Jamais"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      width: "84px",
      align: "right",
      mobile: "actions",
      cell: (a) => (
        <TableActions>
          <IconButton icon="edit" label={`Modifier ${a.full_name || a.email}`} onClick={() => { setEditing(a); setFormOpen(true); }} />
          <DropdownMenu label={`Actions pour ${a.full_name || a.email}`} trigger={(p) => <IconButton {...p} icon="more" label={`Plus d'actions : ${a.full_name || a.email}`} />}>
            {(close) => (
              <>
                <MenuItem icon="edit" onSelect={() => { close(); setEditing(a); setFormOpen(true); }}>
                  Modifier
                </MenuItem>
                {(["admin", "client", "service"] as Role[])
                  .filter((r) => r !== a.role)
                  .map((r) => (
                    <MenuItem key={r} icon="shield" onSelect={() => { close(); patch(a, { role: r }, `Rôle : ${ROLE_LABEL[r]}`); }}>
                      Passer en « {ROLE_LABEL[r]} »
                    </MenuItem>
                  ))}
                <MenuSeparator />
                <MenuItem icon={a.active ? "lock" : "check"} disabled={a.id === me?.id} onSelect={() => { close(); toggleActive(a); }}>
                  {a.active ? "Désactiver le compte" : "Réactiver le compte"}
                </MenuItem>
                <MenuItem icon="trash" danger disabled={a.id === me?.id} onSelect={() => { close(); remove(a); }}>
                  Supprimer
                </MenuItem>
              </>
            )}
          </DropdownMenu>
        </TableActions>
      ),
    },
  ];

  return (
    <Page>
      <PageHeader
        title="Comptes"
        subtitle={`${accounts.length} compte${accounts.length > 1 ? "s" : ""} • seuls les administrateurs voient cette page`}
        actions={
          <>
            <Button variant="secondary" size="md" icon="refresh" onClick={load} loading={loading}>
              Actualiser
            </Button>
            <Button size="md" icon="plus" onClick={() => { setEditing(null); setFormOpen(true); }}>
              Nouveau compte
            </Button>
          </>
        }
      />

      <StatLine
        items={[
          { icon: "users", value: accounts.length, label: "Comptes" },
          { icon: "shield", value: count("admin"), label: "Admins" },
          { icon: "user", value: count("client"), label: "Clients" },
          { icon: "wrench", value: count("service"), label: "Service" },
          { value: accounts.filter((a) => !a.active).length, label: "Désactivés", tone: "bad" },
        ]}
      />

      <div className="grid gap-3 md:grid-cols-3">
        {(["admin", "client", "service"] as Role[]).map((r) => (
          <Card key={r} className="gap-1.5">
            <span className="flex items-center gap-2">
              <Badge tone={ROLE_TONE[r]}>{ROLE_LABEL[r]}</Badge>
              <span className="ml-auto text-xs text-muted">{count(r)} compte(s)</span>
            </span>
            <span className="text-[13px] text-ink-2">{ROLE_DESCRIPTION[r]}</span>
            <span className="text-xs text-muted">
              {r === "admin" && "Comptes, invitations, tables, accueil, paramètres."}
              {r === "client" && "Invitations, tables, accueil jour J, paramètres de l'invitation."}
              {r === "service" && "Se connecte mais ne voit aucune donnée pour l'instant."}
            </span>
          </Card>
        ))}
      </div>

      <TableLoading isLoading={loading} hasRows={accounts.length > 0}>
        <DataTable
          caption="Liste des comptes"
          rows={rows}
          columns={columns}
          getId={(a) => a.id}
          itemLabel={["compte", "comptes"]}
          selectable={false}
          defaultSort={{ key: "name", dir: 1 }}
          perPageOptions={[10, 25, 50]}
          defaultPerPage={25}
          toolbar={
            <InputGroup
              icon="search"
              placeholder="Nom, e-mail, téléphone…"
              aria-label="Rechercher un compte"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              wrapClassName="w-full sm:max-w-[320px]"
            />
          }
          filters={
            <>
              <Select
                variant="filter"
                prefix="Rôle : "
                aria-label="Rôle"
                value={roleF}
                onChange={setRoleF}
                options={[
                  { value: "all", label: "Tous" },
                  { value: "admin", label: "Administrateur" },
                  { value: "client", label: "Client" },
                  { value: "service", label: "Service" },
                ]}
              />
              <Select
                variant="filter"
                prefix="Statut : "
                aria-label="Statut"
                value={statusF}
                onChange={setStatusF}
                options={[
                  { value: "all", label: "Tous" },
                  { value: "active", label: "Actifs", dot: "var(--ok)" },
                  { value: "inactive", label: "Désactivés", dot: "var(--bad)" },
                ]}
              />
            </>
          }
          empty={
            <EmptyState icon="users" title="Aucun compte ne correspond">
              Modifiez la recherche ou les filtres.
            </EmptyState>
          }
        />
      </TableLoading>

      <AccountDialog
        open={formOpen}
        editing={editing}
        isSelf={!!editing && editing.id === me?.id}
        onClose={() => setFormOpen(false)}
        onSaved={(a, created) => {
          setAccounts((list) => (created ? [...list, a] : list.map((x) => (x.id === a.id ? { ...x, ...a } : x))));
          if (a.id === me?.id) reloadStore();
        }}
      />
      {dialog}
    </Page>
  );
}

function AccountDialog({
  open,
  editing,
  isSelf,
  onClose,
  onSaved,
}: {
  open: boolean;
  editing: Account | null;
  isSelf: boolean;
  onClose: () => void;
  onSaved: (a: Account, created: boolean) => void;
}) {
  const toast = useNotify();
  const [f, setF] = useState({ full_name: "", email: "", phone: "", role: "client" as Role, active: true, password: "" });
  const [err, setErr] = useState<Partial<Record<"full_name" | "email" | "password", string>>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErr({});
    setF(
      editing
        ? { full_name: editing.full_name, email: editing.email, phone: editing.phone ?? "", role: editing.role, active: editing.active, password: "" }
        : { full_name: "", email: "", phone: "", role: "client", active: true, password: "" },
    );
  }, [open, editing]);

  async function save() {
    const e: typeof err = {};
    if (!f.full_name.trim()) e.full_name = "Le nom est obligatoire.";
    if (!editing && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = "Adresse e-mail invalide.";
    if ((!editing || f.password) && f.password.length < 8) e.password = "Au moins 8 caractères.";
    setErr(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      if (editing) {
        const body: Record<string, unknown> = { full_name: f.full_name, phone: f.phone, role: f.role, active: f.active };
        if (f.password) body.password = f.password;
        const { account } = await api<{ account: Account }>(`/api/accounts/${editing.id}`, { method: "PATCH", body: JSON.stringify(body) });
        onSaved({ ...editing, ...account }, false);
        toast.success("Compte mis à jour", { description: f.password ? "Nouveau mot de passe enregistré." : undefined });
      } else {
        const { account } = await api<{ account: Account }>("/api/accounts", {
          method: "POST",
          body: JSON.stringify({ full_name: f.full_name, email: f.email, phone: f.phone, role: f.role, password: f.password }),
        });
        onSaved(account, true);
        toast.success("Compte créé", { description: `${account.email} peut se connecter avec le mot de passe choisi.` });
      }
      onClose();
    } catch (x) {
      toast.error("Enregistrement impossible", { description: (x as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} size="lg" aria-label={editing ? "Modifier le compte" : "Nouveau compte"}>
      <DialogHeader
        title={editing ? "Modifier le compte" : "Nouveau compte"}
        description={editing ? editing.email : "La personne pourra se connecter tout de suite avec cet e-mail et ce mot de passe."}
        onClose={onClose}
      />
      <DialogBody className="max-h-[62vh] overflow-y-auto">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={<>Nom complet <span className="text-bad-ink">*</span></>} error={err.full_name}>
            <Input value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} data-autofocus />
          </Field>
          <Field label={<>E-mail {!editing && <span className="text-bad-ink">*</span>}</>} error={err.email} hint={editing ? "L'e-mail ne peut pas être changé." : undefined}>
            <Input type="email" value={f.email} disabled={!!editing} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="nom@exemple.com" />
          </Field>
          <Field label="Téléphone">
            <Input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="0991234567" />
          </Field>
          <Field label={editing ? "Nouveau mot de passe" : <>Mot de passe <span className="text-bad-ink">*</span></>} error={err.password} hint={editing ? "Laisser vide pour ne pas changer." : "8 caractères minimum."}>
            <PasswordInput value={f.password} onChange={(v) => setF({ ...f, password: v })} meter autoComplete="new-password" />
          </Field>
        </div>
        <Field label="Rôle" as="fieldset">
          <ChoiceCards
            label="Rôle"
            minWidth={170}
            value={f.role}
            onChange={(v) => setF({ ...f, role: v as Role })}
            items={(["admin", "client", "service"] as Role[]).map((r) => ({
              value: r,
              title: ROLE_LABEL[r],
              description: ROLE_DESCRIPTION[r],
              icon: r === "admin" ? "shield" : r === "client" ? "user" : "wrench",
              disabled: isSelf && r !== "admin",
            }))}
          />
        </Field>
        {editing && (
          <SwitchRow
            label="Compte actif"
            description={isSelf ? "Vous ne pouvez pas désactiver votre propre compte." : "Un compte désactivé ne peut plus se connecter."}
            checked={f.active}
            disabled={isSelf}
            onChange={(e) => setF({ ...f, active: e.target.checked })}
          />
        )}
        {editing && (
          <span className="flex items-center gap-2 text-xs text-muted">
            <Icon name="clock" size={13} /> Créé le {fmtDateTime(editing.created_at)} · {editing.invitations_count} invitation(s) créée(s)
          </span>
        )}
      </DialogBody>
      <DialogFooter>
        <Button variant="secondary" size="md" onClick={onClose} disabled={busy}>
          Annuler
        </Button>
        <Button size="md" icon={editing ? "check" : "plus"} loading={busy} onClick={save}>
          {editing ? "Enregistrer" : "Créer le compte"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
