begin;

create or replace function public.peut_supprimer_mon_compte()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and not exists (select 1 from public.administrateurs where user_id = auth.uid());
$$;

create or replace function public.supprimer_mon_compte()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  compte uuid := auth.uid();
begin
  if compte is null or not public.peut_supprimer_mon_compte() then
    raise exception 'Cette suppression doit être traitée par l’administration.' using errcode = '42501';
  end if;
  if not exists (
    select 1
      from jsonb_array_elements(coalesce(auth.jwt()->'amr', '[]'::jsonb)) as connexion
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

commit;

