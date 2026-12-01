-- =====================================================================
--  Schéma complet — Plateforme d'invitations de mariage
--  Exécuté AUTOMATIQUEMENT au démarrage (src/lib/setup.ts) si
--  SUPABASE_DB_URL est renseigné. Idempotent : relançable sans risque.
--  (Secours : vous pouvez aussi le coller dans Supabase → SQL Editor.)
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Comptes & rôles ----------
--  admin   : gestion des comptes + tout le reste
--  client  : gestion des invitations du mariage
--  service : aucun accès pour le moment
create table if not exists public.profiles (
  id            uuid primary key default gen_random_uuid(),
  email         text not null default '',
  full_name     text not null default '',
  phone         text,
  role          text not null default 'client' check (role in ('admin','client','service')),
  active        boolean not null default true,
  password_hash text,
  token_version int  not null default 0,
  last_login_at timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
-- Mise à jour d'une installation précédente (auth Supabase -> connexion maison)
alter table public.profiles drop constraint if exists profiles_id_fkey;
alter table public.profiles alter column id set default gen_random_uuid();
alter table public.profiles add column if not exists password_hash text;
alter table public.profiles add column if not exists token_version int not null default 0;
alter table public.profiles add column if not exists last_login_at timestamptz;
update public.profiles set email = lower(email) where email <> lower(email);
create unique index if not exists profiles_email_key on public.profiles (lower(email));

-- Anciens mécanismes liés à l'auth Supabase : supprimés
do $$
begin
  begin
    execute 'drop trigger if exists on_auth_user_created on auth.users';
  exception when others then null;
  end;
end $$;
drop function if exists public.handle_new_user();

-- ---------- Paramètres (une seule ligne, JSON libre) ----------
create table if not exists public.settings (
  id         int primary key default 1 check (id = 1),
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.settings (id) values (1) on conflict (id) do nothing;

-- ---------- Tables de réception ----------
create table if not exists public.reception_tables (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  capacity   int  not null default 10 check (capacity >= 0),
  position   int  not null default 0,
  description text,
  created_at timestamptz not null default now()
);
alter table public.reception_tables add column if not exists description text;
-- Propriétaire : null = table partagée (tout le monde peut y placer) ; sinon visible seulement par cette personne (et l'admin)
alter table public.reception_tables add column if not exists owner_id uuid references public.profiles(id) on delete set null;

-- ---------- Code unique à 6 chiffres ----------
create or replace function public.gen_invite_code() returns text
language plpgsql volatile as $$
declare c text;
begin
  loop
    c := (floor(random() * 900000) + 100000)::int::text;
    exit when not exists (select 1 from public.invitations i where i.code = c);
  end loop;
  return c;
end $$;

-- ---------- Invitations (numériques + papier) ----------
create table if not exists public.invitations (
  id              uuid primary key default gen_random_uuid(),
  code            text not null unique default public.gen_invite_code()
                  check (code ~ '^[0-9]{6}$'),
  kind            text not null default 'digital' check (kind in ('digital','paper')),
  category        text not null default 'solo'    check (category in ('solo','couple','famille')),
  name            text not null,
  partner_name    text,
  places          int  not null default 1 check (places > 0),
  phone           text,
  table_id        uuid references public.reception_tables(id) on delete set null,
  notes           text,
  sent_at         timestamptz,
  delivered_at    timestamptz,
  open_count      int  not null default 0,
  first_opened_at timestamptz,
  last_opened_at  timestamptz,
  checked_in_at   timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
-- Qui a créé l'invitation (filtre « Mes invitations »)
alter table public.invitations
  add column if not exists created_by uuid references public.profiles(id) on delete set null;
alter table public.invitations alter column created_by drop default;

create index if not exists invitations_table_idx   on public.invitations(table_id);
create index if not exists invitations_kind_idx    on public.invitations(kind);
create index if not exists invitations_creator_idx on public.invitations(created_by);

-- Le code et le créateur ne changent JAMAIS.
create or replace function public.invitations_guard() returns trigger
language plpgsql as $$
begin
  new.code := old.code;
  new.created_by := old.created_by;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists invitations_guard on public.invitations;
create trigger invitations_guard before update on public.invitations
  for each row execute function public.invitations_guard();

-- ---------- Suivi d'ouverture du lien ----------
create or replace function public.track_open(p_code text) returns void
language sql security definer set search_path = public as $$
  update public.invitations
     set open_count      = open_count + 1,
         first_opened_at = coalesce(first_opened_at, now()),
         last_opened_at  = now()
   where code = p_code;
$$;
revoke execute on function public.track_open(text) from anon, authenticated;

-- ---------- Sécurité (RLS) ----------
alter table public.profiles         enable row level security;
alter table public.settings         enable row level security;
alter table public.reception_tables enable row level security;
alter table public.invitations      enable row level security;

drop policy if exists "team_all" on public.settings;
drop policy if exists "team_all" on public.reception_tables;
drop policy if exists "team_all" on public.invitations;
drop policy if exists "profiles_read" on public.profiles;
drop function if exists public.my_role();

-- RLS activée SANS aucune règle : personne (clé publique "anon") ne peut lire
-- ou écrire directement. Seul le serveur de l'application (clé service) accède
-- aux données, après avoir vérifié la session et le rôle.

-- ---------- Stockage des images (aperçu WhatsApp, photo, musique) ----------
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

-- Demande à l'API Supabase de recharger son cache de colonnes (nouvelles colonnes de profiles)
notify pgrst, 'reload schema';
