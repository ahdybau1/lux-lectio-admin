-- Lux Lectio — schéma initial : profils, administrateurs, intentions, soutiens, activité, journal.
-- Copyright (c) 2026 Ahoufack Dylanne Baudouin. Tous droits réservés.
-- Toutes les tables ont la sécurité par ligne (RLS) activée.

-- Administrateurs ---------------------------------------------------------------
create table public.administrateurs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  cree_le timestamptz not null default now()
);
alter table public.administrateurs enable row level security;

create or replace function public.est_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.administrateurs a where a.user_id = (select auth.uid()));
$$;
revoke all on function public.est_admin() from public;
-- anon aussi : la règle de lecture des intentions publiées l'appelle (renvoie faux sans connexion).
grant execute on function public.est_admin() to anon, authenticated;

create policy "un administrateur voit la liste" on public.administrateurs
  for select to authenticated using ((select public.est_admin()));

-- Profils ------------------------------------------------------------------------
create table public.profils (
  id uuid primary key references auth.users (id) on delete cascade,
  nom text check (char_length(nom) <= 120),
  date_naissance date,
  date_bapteme date,
  date_mariage date,
  saint_patron text check (char_length(saint_patron) <= 120),
  zone text not null default 'romain' check (zone in ('romain','france','afrique','belgique','canada','luxembourg','monaco','suisse')),
  langue text not null default 'fr' check (langue in ('fr','it','en','pt','es','de')),
  preferences jsonb not null default '{}'::jsonb,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
alter table public.profils enable row level security;

create policy "chacun lit son profil" on public.profils
  for select to authenticated using (id = (select auth.uid()) or (select public.est_admin()));
create policy "chacun modifie son profil" on public.profils
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create or replace function public.creer_profil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profils (id, nom) values (new.id, left(coalesce(new.raw_user_meta_data ->> 'nom', ''), 120));
  return new;
end;
$$;
revoke all on function public.creer_profil() from public, anon, authenticated;
create trigger profil_a_l_inscription after insert on auth.users
  for each row execute function public.creer_profil();

create or replace function public.horodater()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.modifie_le = now();
  return new;
end;
$$;
create trigger profils_modifie before update on public.profils
  for each row execute function public.horodater();

-- Intentions de prière ------------------------------------------------------------
create type public.statut_intention as enum ('en_attente', 'publiee', 'refusee', 'masquee');

create table public.intentions (
  id uuid primary key default gen_random_uuid(),
  auteur uuid references auth.users (id) on delete set null,
  texte text not null check (char_length(texte) between 3 and 1000),
  prenom_affiche text check (char_length(prenom_affiche) <= 60),
  anonyme boolean not null default false,
  statut public.statut_intention not null default 'en_attente',
  motif_refus text check (char_length(motif_refus) <= 500),
  moderee_par uuid references auth.users (id) on delete set null,
  cree_le timestamptz not null default now(),
  publiee_le timestamptz
);
create index intentions_statut_idx on public.intentions (statut, cree_le desc);
create index intentions_auteur_idx on public.intentions (auteur);
create index intentions_moderee_par_idx on public.intentions (moderee_par);
alter table public.intentions enable row level security;

create policy "intentions publiées visibles de tous" on public.intentions
  for select to anon, authenticated
  using (statut = 'publiee' or auteur = (select auth.uid()) or (select public.est_admin()));
create policy "déposer une intention (relue avant publication)" on public.intentions
  for insert to authenticated
  with check (auteur = (select auth.uid()) and statut = 'en_attente' and moderee_par is null and publiee_le is null and motif_refus is null);
create policy "seul un administrateur modère" on public.intentions
  for update to authenticated using ((select public.est_admin())) with check ((select public.est_admin()));
create policy "retirer son intention ou modérer" on public.intentions
  for delete to authenticated using (auteur = (select auth.uid()) or (select public.est_admin()));

create table public.prieres_intention (
  intention_id uuid not null references public.intentions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  cree_le timestamptz not null default now(),
  primary key (intention_id, user_id)
);
create index prieres_intention_user_idx on public.prieres_intention (user_id);
alter table public.prieres_intention enable row level security;

-- On ne voit que ses propres prières ; le nombre de priants passe par nombre_prieres().
create policy "voir ses prières" on public.prieres_intention
  for select to authenticated using (user_id = (select auth.uid()) or (select public.est_admin()));
create policy "je prie pour cette intention" on public.prieres_intention
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "je retire ma prière" on public.prieres_intention
  for delete to authenticated using (user_id = (select auth.uid()));

create or replace function public.nombre_prieres(ids uuid[])
returns table (intention_id uuid, nombre bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select p.intention_id, count(*)
  from public.prieres_intention p
  join public.intentions i on i.id = p.intention_id and i.statut = 'publiee'
  where p.intention_id = any (ids)
  group by p.intention_id;
$$;
revoke all on function public.nombre_prieres(uuid[]) from public;
grant execute on function public.nombre_prieres(uuid[]) to anon, authenticated;

-- Soutiens et paiements (écrits seulement par le serveur de paiement, clé de service) --
create type public.statut_soutien as enum ('en_attente', 'actif', 'expire', 'annule');

create table public.soutiens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  formule text not null check (formule in ('mensuel', 'annuel', 'libre')),
  montant integer not null check (montant > 0),
  devise text not null check (devise in ('XAF', 'EUR', 'USD')),
  statut public.statut_soutien not null default 'en_attente',
  fournisseur text,
  debut timestamptz,
  fin timestamptz,
  cree_le timestamptz not null default now()
);
create index soutiens_user_idx on public.soutiens (user_id);
alter table public.soutiens enable row level security;

create policy "chacun voit ses soutiens" on public.soutiens
  for select to authenticated using (user_id = (select auth.uid()) or (select public.est_admin()));

create table public.paiements (
  id uuid primary key default gen_random_uuid(),
  soutien_id uuid references public.soutiens (id) on delete set null,
  user_id uuid references auth.users (id) on delete set null,
  montant integer not null check (montant > 0),
  devise text not null check (devise in ('XAF', 'EUR', 'USD')),
  statut text not null check (statut in ('recu', 'echoue', 'rembourse')),
  fournisseur text not null,
  reference text not null unique,
  recu_le timestamptz not null default now()
);
create index paiements_soutien_idx on public.paiements (soutien_id);
create index paiements_user_idx on public.paiements (user_id);
alter table public.paiements enable row level security;

create policy "chacun voit ses paiements" on public.paiements
  for select to authenticated using (user_id = (select auth.uid()) or (select public.est_admin()));

-- Activité (un passage par jour et par utilisateur, pour les statistiques) -----------
create table public.activite (
  user_id uuid not null references auth.users (id) on delete cascade,
  jour date not null default current_date,
  primary key (user_id, jour)
);
create index activite_jour_idx on public.activite (jour);
alter table public.activite enable row level security;

create policy "noter son passage du jour" on public.activite
  for insert to authenticated with check (user_id = (select auth.uid()) and jour = current_date);
create policy "statistiques pour l'administrateur" on public.activite
  for select to authenticated using ((select public.est_admin()));

-- Journal des actions d'administration ----------------------------------------------
create table public.journal_admin (
  id bigint generated always as identity primary key,
  admin uuid references auth.users (id) on delete set null,
  action text not null,
  cible text,
  details jsonb not null default '{}'::jsonb,
  cree_le timestamptz not null default now()
);
create index journal_admin_admin_idx on public.journal_admin (admin);
alter table public.journal_admin enable row level security;

create policy "l'administrateur lit le journal" on public.journal_admin
  for select to authenticated using ((select public.est_admin()));
create policy "l'administrateur écrit dans le journal" on public.journal_admin
  for insert to authenticated with check ((select public.est_admin()) and admin = (select auth.uid()));

-- Chiffres du tableau de bord (réservés à l'administrateur) ---------------------------
create or replace function public.stats_admin()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.est_admin() then
    raise exception 'réservé à l''administrateur' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'utilisateurs', (select count(*) from auth.users),
    'actifs7', (select count(distinct a.user_id) from public.activite a where a.jour > current_date - 7),
    'actifs30', (select count(distinct a.user_id) from public.activite a where a.jour > current_date - 30),
    'parJour', coalesce((select jsonb_agg(jsonb_build_object('jour', j.jour, 'n', j.n) order by j.jour)
                 from (select a.jour, count(*) as n from public.activite a where a.jour > current_date - 30 group by a.jour) j), '[]'::jsonb),
    'soutiensActifs', (select count(*) from public.soutiens s where s.statut = 'actif'),
    'intentionsEnAttente', (select count(*) from public.intentions i where i.statut = 'en_attente')
  );
end;
$$;
revoke all on function public.stats_admin() from public, anon;
grant execute on function public.stats_admin() to authenticated;
