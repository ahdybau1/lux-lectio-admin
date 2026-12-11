-- Administrateur suprême (unique, intouchable) et droits par module pour les autres administrateurs.

alter table public.administrateurs
  add column supreme boolean not null default false,
  add column permissions text[] not null default '{}',
  add column cree_par uuid references auth.users (id) on delete set null;
create unique index administrateurs_un_seul_supreme on public.administrateurs (supreme) where supreme;
create index administrateurs_cree_par_idx on public.administrateurs (cree_par);

-- Le propriétaire de Lux Lectio est l'administrateur suprême.
update public.administrateurs a set supreme = true
from auth.users u where u.id = a.user_id and u.email = 'ahdybau@gmail.com';

create or replace function prive.est_supreme()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.administrateurs a where a.user_id = (select auth.uid()) and a.supreme); $$;
revoke all on function prive.est_supreme() from public;
grant execute on function prive.est_supreme() to anon, authenticated;

-- Droit sur un module : le suprême a tout ; les autres, ce qui leur a été accordé.
create or replace function prive.a_droit(module text)
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.administrateurs a where a.user_id = (select auth.uid()) and (a.supreme or module = any (a.permissions))); $$;
revoke all on function prive.a_droit(text) from public;
grant execute on function prive.a_droit(text) to anon, authenticated;

-- Le suprême ne peut être ni supprimé, ni rétrogradé, ni remplacé.
create or replace function prive.proteger_supreme()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'DELETE' and old.supreme then raise exception 'l''administrateur suprême ne peut pas être retiré'; end if;
  if tg_op = 'UPDATE' and old.supreme and not new.supreme then raise exception 'l''administrateur suprême ne peut pas être rétrogradé'; end if;
  if tg_op = 'UPDATE' and not old.supreme and new.supreme then raise exception 'il n''y a qu''un administrateur suprême'; end if;
  if tg_op = 'INSERT' and new.supreme and exists (select 1 from public.administrateurs where supreme) then raise exception 'il n''y a qu''un administrateur suprême'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
create trigger proteger_supreme before insert or update or delete on public.administrateurs
  for each row execute function prive.proteger_supreme();

create or replace function prive.proteger_compte_supreme()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.administrateurs a where a.user_id = old.id and a.supreme) then
    raise exception 'le compte de l''administrateur suprême ne peut pas être supprimé';
  end if;
  return old;
end;
$$;
create trigger proteger_compte_supreme before delete on auth.users
  for each row execute function prive.proteger_compte_supreme();

-- Règles par module.
alter policy "intentions publiées visibles de tous" on public.intentions using (statut = 'publiee' or auteur = (select auth.uid()) or (select prive.a_droit('intentions')));
alter policy "seul un administrateur modère" on public.intentions using ((select prive.a_droit('intentions'))) with check ((select prive.a_droit('intentions')));
alter policy "retirer son intention ou modérer" on public.intentions using (auteur = (select auth.uid()) or (select prive.a_droit('intentions')));
alter policy "l'administrateur saisit une intention" on public.intentions with check ((select prive.a_droit('intentions')));
alter policy "voir ses prières" on public.prieres_intention using (user_id = (select auth.uid()) or (select prive.a_droit('intentions')));
alter policy "annonces en cours visibles de tous" on public.annonces using ((active and debut <= now() and (fin is null or fin > now())) or (select prive.a_droit('annonces')));
alter policy "l'administrateur crée les annonces" on public.annonces with check ((select prive.a_droit('annonces')));
alter policy "l'administrateur modifie les annonces" on public.annonces using ((select prive.a_droit('annonces'))) with check ((select prive.a_droit('annonces')));
alter policy "l'administrateur supprime les annonces" on public.annonces using ((select prive.a_droit('annonces')));
alter policy "chacun voit ses soutiens" on public.soutiens using (user_id = (select auth.uid()) or (select prive.a_droit('soutiens')));
alter policy "l'administrateur enregistre un soutien" on public.soutiens with check ((select prive.a_droit('soutiens')));
alter policy "l'administrateur modifie un soutien" on public.soutiens using ((select prive.a_droit('soutiens'))) with check ((select prive.a_droit('soutiens')));
alter policy "l'administrateur supprime un soutien" on public.soutiens using ((select prive.a_droit('soutiens')));
alter policy "chacun voit ses paiements" on public.paiements using (user_id = (select auth.uid()) or (select prive.a_droit('soutiens')));
alter policy "l'administrateur enregistre un paiement" on public.paiements with check ((select prive.a_droit('soutiens')));
alter policy "l'administrateur supprime un paiement" on public.paiements using ((select prive.a_droit('soutiens')));
alter policy "chacun lit son profil" on public.profils using (id = (select auth.uid()) or (select prive.a_droit('comptes')));
alter policy "l'administrateur modifie un profil" on public.profils using ((select prive.a_droit('comptes'))) with check ((select prive.a_droit('comptes')));
alter policy "statistiques pour l'administrateur" on public.activite using ((select prive.est_admin()));
alter policy "l'administrateur lit le journal" on public.journal_admin using ((select prive.a_droit('journal')));

-- Mes droits (pour la console).
create or replace function public.mes_droits()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce((select jsonb_build_object('admin', true, 'supreme', a.supreme, 'permissions', to_jsonb(a.permissions))
                   from public.administrateurs a where a.user_id = (select auth.uid())),
                  jsonb_build_object('admin', false, 'supreme', false, 'permissions', '[]'::jsonb));
$$;
revoke all on function public.mes_droits() from public, anon;
grant execute on function public.mes_droits() to authenticated;

-- Comptes : liste (module comptes), rôles (suprême seulement), suppression.
create or replace function public.liste_comptes(recherche text default null, limite int default 100, decalage int default 0)
returns table (id uuid, email text, nom text, zone text, cree_le timestamptz, derniere_connexion timestamptz, confirme boolean, administrateur boolean, soutien_actif boolean, total bigint)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not (prive.a_droit('comptes') or prive.a_droit('soutiens')) then raise exception 'réservé à l''administrateur' using errcode = '42501'; end if;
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

create or replace function public.definir_admin(compte uuid, oui boolean)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not prive.est_supreme() then raise exception 'seul l''administrateur suprême gère les administrateurs' using errcode = '42501'; end if;
  if oui then insert into public.administrateurs (user_id, cree_par) values (compte, (select auth.uid())) on conflict do nothing;
  else delete from public.administrateurs where user_id = compte; end if;
  insert into public.journal_admin (admin, action, cible) values ((select auth.uid()), case when oui then 'compte:admin' else 'compte:retirer-admin' end, compte::text);
end;
$$;

create or replace function public.definir_permissions(compte uuid, droits text[])
returns void language plpgsql security definer set search_path = ''
as $$
declare autorises text[] := array['textes','conflits','calendrier','saints','papes','magistere','prieres','citations','intentions','annonces','comptes','soutiens','journal','cles','reglages'];
begin
  if not prive.est_supreme() then raise exception 'seul l''administrateur suprême définit les droits' using errcode = '42501'; end if;
  if exists (select 1 from unnest(droits) d where d <> all (autorises)) then raise exception 'module inconnu'; end if;
  update public.administrateurs set permissions = droits where user_id = compte and not supreme;
  if not found then raise exception 'administrateur inconnu (ou suprême : il a déjà tout)'; end if;
  insert into public.journal_admin (admin, action, cible, details) values ((select auth.uid()), 'compte:droits', compte::text, jsonb_build_object('droits', droits));
end;
$$;
revoke all on function public.definir_permissions(uuid, text[]) from public, anon;
grant execute on function public.definir_permissions(uuid, text[]) to authenticated;

create or replace function public.supprimer_compte(compte uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if compte = (select auth.uid()) then raise exception 'vous ne pouvez pas supprimer votre propre compte ici'; end if;
  if exists (select 1 from public.administrateurs a where a.user_id = compte) then
    if not prive.est_supreme() then raise exception 'seul l''administrateur suprême supprime un administrateur' using errcode = '42501'; end if;
  elsif not prive.a_droit('comptes') then raise exception 'réservé à l''administrateur' using errcode = '42501'; end if;
  delete from auth.users where id = compte;
  insert into public.journal_admin (admin, action, cible) values ((select auth.uid()), 'compte:supprimer', compte::text);
end;
$$;

-- Créer un compte (utilisateur ; administrateur seulement par le suprême).
create or replace function public.creer_compte(email text, mot_de_passe text, nom text default null, administrateur boolean default false, droits text[] default '{}')
returns uuid language plpgsql security definer set search_path = ''
as $$
declare uid uuid := gen_random_uuid(); mail text := lower(trim(email));
begin
  if not prive.a_droit('comptes') then raise exception 'réservé à l''administrateur' using errcode = '42501'; end if;
  if administrateur and not prive.est_supreme() then raise exception 'seul l''administrateur suprême crée des administrateurs' using errcode = '42501'; end if;
  if mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'adresse e-mail invalide'; end if;
  if char_length(mot_de_passe) < 10 then raise exception 'mot de passe trop court (10 caractères au moins)'; end if;
  if exists (select 1 from auth.users u where u.email = mail) then raise exception 'un compte existe déjà avec cet e-mail'; end if;
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                          confirmation_token, recovery_token, email_change, email_change_token_new, email_change_token_current, reauthentication_token)
  values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', mail, extensions.crypt(mot_de_passe, extensions.gen_salt('bf')), now(),
          '{"provider":"email","providers":["email"]}', jsonb_build_object('nom', coalesce(nom, '')), now(), now(), '', '', '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, created_at, updated_at)
  values (gen_random_uuid(), uid, uid::text, jsonb_build_object('sub', uid::text, 'email', mail, 'email_verified', true, 'phone_verified', false), 'email', now(), now());
  if administrateur then
    insert into public.administrateurs (user_id, permissions, cree_par) values (uid, coalesce(droits, '{}'), (select auth.uid()));
  end if;
  insert into public.journal_admin (admin, action, cible) values ((select auth.uid()), case when administrateur then 'compte:creer-admin' else 'compte:creer' end, mail);
  return uid;
end;
$$;
revoke all on function public.creer_compte(text, text, text, boolean, text[]) from public, anon;
grant execute on function public.creer_compte(text, text, text, boolean, text[]) to authenticated;

-- Changer son mot de passe ou son e-mail (le mot de passe actuel est exigé).
create or replace function public.changer_mon_mot_de_passe(actuel text, nouveau text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null then raise exception 'non connecté' using errcode = '42501'; end if;
  if char_length(nouveau) < 10 then raise exception 'mot de passe trop court (10 caractères au moins)'; end if;
  if not exists (select 1 from auth.users u where u.id = (select auth.uid()) and u.encrypted_password = extensions.crypt(actuel, u.encrypted_password)) then
    raise exception 'mot de passe actuel incorrect';
  end if;
  update auth.users set encrypted_password = extensions.crypt(nouveau, extensions.gen_salt('bf')), updated_at = now() where id = (select auth.uid());
  insert into public.journal_admin (admin, action, cible) values ((select auth.uid()), 'compte:mot-de-passe', 'soi-même');
end;
$$;
revoke all on function public.changer_mon_mot_de_passe(text, text) from public, anon;
grant execute on function public.changer_mon_mot_de_passe(text, text) to authenticated;

create or replace function public.changer_mon_email(actuel text, nouvel_email text)
returns void language plpgsql security definer set search_path = ''
as $$
declare mail text := lower(trim(nouvel_email));
begin
  if (select auth.uid()) is null then raise exception 'non connecté' using errcode = '42501'; end if;
  if mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'adresse e-mail invalide'; end if;
  if not exists (select 1 from auth.users u where u.id = (select auth.uid()) and u.encrypted_password = extensions.crypt(actuel, u.encrypted_password)) then
    raise exception 'mot de passe actuel incorrect';
  end if;
  if exists (select 1 from auth.users u where u.email = mail and u.id <> (select auth.uid())) then raise exception 'cet e-mail est déjà utilisé'; end if;
  update auth.users set email = mail, email_confirmed_at = coalesce(email_confirmed_at, now()), updated_at = now() where id = (select auth.uid());
  update auth.identities set identity_data = identity_data || jsonb_build_object('email', mail), updated_at = now() where user_id = (select auth.uid()) and provider = 'email';
  insert into public.journal_admin (admin, action, cible) values ((select auth.uid()), 'compte:email', mail);
end;
$$;
revoke all on function public.changer_mon_email(text, text) from public, anon;
grant execute on function public.changer_mon_email(text, text) to authenticated;

-- Réinitialiser le mot de passe d'un autre compte (suprême ; ou module comptes pour un simple utilisateur).
create or replace function public.reinitialiser_mot_de_passe(compte uuid, nouveau text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if char_length(nouveau) < 10 then raise exception 'mot de passe trop court (10 caractères au moins)'; end if;
  if exists (select 1 from public.administrateurs a where a.user_id = compte and a.supreme) and compte <> (select auth.uid()) then
    raise exception 'le mot de passe de l''administrateur suprême ne se change que par lui-même';
  end if;
  if exists (select 1 from public.administrateurs a where a.user_id = compte) then
    if not prive.est_supreme() then raise exception 'seul l''administrateur suprême gère les administrateurs' using errcode = '42501'; end if;
  elsif not prive.a_droit('comptes') then raise exception 'réservé à l''administrateur' using errcode = '42501'; end if;
  update auth.users set encrypted_password = extensions.crypt(nouveau, extensions.gen_salt('bf')), updated_at = now() where id = compte;
  insert into public.journal_admin (admin, action, cible) values ((select auth.uid()), 'compte:reinitialiser', compte::text);
end;
$$;
revoke all on function public.reinitialiser_mot_de_passe(uuid, text) from public, anon;
grant execute on function public.reinitialiser_mot_de_passe(uuid, text) to authenticated;

-- Liste des administrateurs (suprême seulement).
create or replace function public.liste_administrateurs()
returns table (id uuid, email text, nom text, supreme boolean, permissions text[], cree_le timestamptz, derniere_connexion timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not prive.est_supreme() then raise exception 'réservé à l''administrateur suprême' using errcode = '42501'; end if;
  return query select u.id, u.email::text, p.nom, a.supreme, a.permissions, a.cree_le, u.last_sign_in_at
    from public.administrateurs a join auth.users u on u.id = a.user_id left join public.profils p on p.id = u.id
    order by a.supreme desc, a.cree_le;
end;
$$;
revoke all on function public.liste_administrateurs() from public, anon;
grant execute on function public.liste_administrateurs() to authenticated;
