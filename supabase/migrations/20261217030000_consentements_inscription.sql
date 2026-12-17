alter table public.profils
  add column if not exists conditions_version text,
  add column if not exists conditions_acceptees_le timestamptz,
  add column if not exists consentement_foi_le timestamptz,
  add column if not exists accord_parental boolean not null default false;

create or replace function public.creer_profil()
returns trigger language plpgsql security definer set search_path to '' as $function$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  foi boolean := coalesce((m ->> 'consentement_foi')::boolean, false);
begin
  insert into public.profils (id, nom, prenom, telephone, date_naissance, date_bapteme, date_mariage, saint_patron, fete_patronale, zone,
                              conditions_version, conditions_acceptees_le, consentement_foi_le, accord_parental)
  values (
    new.id,
    left(coalesce(m ->> 'nom', ''), 120),
    nullif(left(coalesce(m ->> 'prenom', ''), 80), ''),
    case when (m ->> 'telephone') ~ '^\+?[0-9 ]{6,20}$' then m ->> 'telephone' end,
    case when (m ->> 'date_naissance') ~ '^\d{4}-\d{2}-\d{2}$' then (m ->> 'date_naissance')::date end,
    case when foi and (m ->> 'date_bapteme') ~ '^\d{4}-\d{2}-\d{2}$' then (m ->> 'date_bapteme')::date end,
    case when foi and (m ->> 'date_mariage') ~ '^\d{4}-\d{2}-\d{2}$' then (m ->> 'date_mariage')::date end,
    nullif(left(coalesce(m ->> 'saint_patron', ''), 120), ''),
    case when (m ->> 'fete_patronale') ~ '^\d{2}-\d{2}$' then m ->> 'fete_patronale' end,
    case when (m ->> 'zone') in ('romain','france','afrique','belgique','canada','luxembourg','monaco','suisse') then m ->> 'zone' else 'romain' end,
    nullif(left(coalesce(m ->> 'conditions_version', ''), 20), ''),
    case when (m ->> 'conditions_version') is not null then now() end,
    case when foi then now() end,
    coalesce((m ->> 'accord_parental')::boolean, false)
  );
  return new;
end;
$function$;

create or replace function public.peut_supprimer_mon_compte()
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null
    and not exists (select 1 from public.administrateurs where user_id = auth.uid());
$$;

create or replace function public.supprimer_mon_compte()
returns void language plpgsql security definer set search_path = '' as $$
declare
  compte uuid := auth.uid();
begin
  if compte is null or not public.peut_supprimer_mon_compte() then
    raise exception 'Cette suppression doit être traitée par l’administration.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from jsonb_array_elements(coalesce(auth.jwt()->'amr', '[]'::jsonb)) as connexion
     where connexion->>'method' = 'password'
       and (connexion->>'timestamp')::bigint >= extract(epoch from now())::bigint - 300
  ) then
    raise exception 'Confirmez votre identité avec votre mot de passe.' using errcode = '42501';
  end if;
  delete from public.intentions where auteur = compte;
  delete from auth.users where id = compte;
end;
$$;

revoke all on function public.peut_supprimer_mon_compte() from public, anon;
revoke all on function public.supprimer_mon_compte() from public, anon;
grant execute on function public.peut_supprimer_mon_compte() to authenticated;
grant execute on function public.supprimer_mon_compte() to authenticated;

