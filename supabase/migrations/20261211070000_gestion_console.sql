-- Annonces, gestion des comptes, saisie manuelle par l'administrateur.
-- Copyright (c) 2026 Ahoufack Dylanne Baudouin. Tous droits réservés.

create table public.annonces (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (char_length(titre) between 2 and 140),
  texte text not null check (char_length(texte) <= 4000),
  lien text check (lien is null or lien ~ '^https://'),
  zone text check (zone is null or zone in ('romain','france','afrique','belgique','canada','luxembourg','monaco','suisse')),
  debut timestamptz not null default now(),
  fin timestamptz,
  active boolean not null default true,
  cree_par uuid references auth.users (id) on delete set null,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index annonces_periode_idx on public.annonces (active, debut, fin);
create index annonces_cree_par_idx on public.annonces (cree_par);
alter table public.annonces enable row level security;
create trigger annonces_modifie before update on public.annonces for each row execute function public.horodater();

create policy "annonces en cours visibles de tous" on public.annonces
  for select to anon, authenticated
  using ((active and debut <= now() and (fin is null or fin > now())) or (select prive.est_admin()));
create policy "l'administrateur crée les annonces" on public.annonces for insert to authenticated with check ((select prive.est_admin()));
create policy "l'administrateur modifie les annonces" on public.annonces for update to authenticated using ((select prive.est_admin())) with check ((select prive.est_admin()));
create policy "l'administrateur supprime les annonces" on public.annonces for delete to authenticated using ((select prive.est_admin()));

create policy "l'administrateur saisit une intention" on public.intentions for insert to authenticated with check ((select prive.est_admin()));
create policy "l'administrateur enregistre un soutien" on public.soutiens for insert to authenticated with check ((select prive.est_admin()));
create policy "l'administrateur modifie un soutien" on public.soutiens for update to authenticated using ((select prive.est_admin())) with check ((select prive.est_admin()));
create policy "l'administrateur supprime un soutien" on public.soutiens for delete to authenticated using ((select prive.est_admin()));
create policy "l'administrateur enregistre un paiement" on public.paiements for insert to authenticated with check ((select prive.est_admin()));
create policy "l'administrateur supprime un paiement" on public.paiements for delete to authenticated using ((select prive.est_admin()));
create policy "l'administrateur modifie un profil" on public.profils for update to authenticated using ((select prive.est_admin())) with check ((select prive.est_admin()));

create or replace function public.liste_comptes(recherche text default null, limite int default 100, decalage int default 0)
returns table (id uuid, email text, nom text, zone text, cree_le timestamptz, derniere_connexion timestamptz, confirme boolean, administrateur boolean, soutien_actif boolean, total bigint)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not prive.est_admin() then raise exception 'réservé à l''administrateur' using errcode = '42501'; end if;
  return query
    select u.id, u.email::text, p.nom, p.zone, u.created_at, u.last_sign_in_at, (u.email_confirmed_at is not null),
           exists (select 1 from public.administrateurs a where a.user_id = u.id),
           exists (select 1 from public.soutiens s where s.user_id = u.id and s.statut = 'actif'),
           count(*) over ()
    from auth.users u left join public.profils p on p.id = u.id
    where recherche is null or recherche = '' or u.email ilike '%' || recherche || '%' or p.nom ilike '%' || recherche || '%'
    order by u.created_at desc
    limit least(greatest(limite, 1), 500) offset greatest(decalage, 0);
end;
$$;
revoke all on function public.liste_comptes(text, int, int) from public, anon;
grant execute on function public.liste_comptes(text, int, int) to authenticated;

create or replace function public.definir_admin(compte uuid, oui boolean)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not prive.est_admin() then raise exception 'réservé à l''administrateur' using errcode = '42501'; end if;
  if compte = (select auth.uid()) and not oui then raise exception 'vous ne pouvez pas retirer votre propre rôle'; end if;
  if oui then insert into public.administrateurs (user_id) values (compte) on conflict do nothing;
  else delete from public.administrateurs where user_id = compte; end if;
  insert into public.journal_admin (admin, action, cible) values ((select auth.uid()), case when oui then 'compte:admin' else 'compte:retirer-admin' end, compte::text);
end;
$$;
revoke all on function public.definir_admin(uuid, boolean) from public, anon;
grant execute on function public.definir_admin(uuid, boolean) to authenticated;

create or replace function public.supprimer_compte(compte uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not prive.est_admin() then raise exception 'réservé à l''administrateur' using errcode = '42501'; end if;
  if compte = (select auth.uid()) then raise exception 'vous ne pouvez pas supprimer votre propre compte ici'; end if;
  delete from auth.users where id = compte;
  insert into public.journal_admin (admin, action, cible) values ((select auth.uid()), 'compte:supprimer', compte::text);
end;
$$;
revoke all on function public.supprimer_compte(uuid) from public, anon;
grant execute on function public.supprimer_compte(uuid) to authenticated;
