-- Nouveau module de la console : Bible.
create or replace function public.definir_permissions(compte uuid, droits text[])
returns void language plpgsql security definer set search_path = ''
as $$
declare autorises text[] := array['textes','conflits','calendrier','bible','saints','papes','magistere','prieres','citations','intentions','annonces','comptes','soutiens','journal','cles','reglages'];
begin
  if not prive.est_supreme() then raise exception 'seul l''administrateur suprême définit les droits' using errcode = '42501'; end if;
  if exists (select 1 from unnest(droits) d where d <> all (autorises)) then raise exception 'module inconnu'; end if;
  update public.administrateurs set permissions = droits where user_id = compte and not supreme;
  if not found then raise exception 'administrateur inconnu (ou suprême : il a déjà tout)'; end if;
  insert into public.journal_admin (admin, action, cible, details) values ((select auth.uid()), 'compte:droits', compte::text, jsonb_build_object('droits', droits));
end;
$$;
