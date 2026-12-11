-- Le contrôle d'administrateur sort de l'API publique : schéma « prive », non exposé.
-- Copyright (c) 2026 Ahoufack Dylanne Baudouin. Tous droits réservés.
create schema if not exists prive;
revoke all on schema prive from public;
grant usage on schema prive to anon, authenticated;

create or replace function prive.est_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.administrateurs a where a.user_id = (select auth.uid())); $$;
revoke all on function prive.est_admin() from public;
grant execute on function prive.est_admin() to anon, authenticated;

alter policy "un administrateur voit la liste" on public.administrateurs using ((select prive.est_admin()));
alter policy "chacun lit son profil" on public.profils using (id = (select auth.uid()) or (select prive.est_admin()));
alter policy "intentions publiées visibles de tous" on public.intentions using (statut = 'publiee' or auteur = (select auth.uid()) or (select prive.est_admin()));
alter policy "seul un administrateur modère" on public.intentions using ((select prive.est_admin())) with check ((select prive.est_admin()));
alter policy "retirer son intention ou modérer" on public.intentions using (auteur = (select auth.uid()) or (select prive.est_admin()));
alter policy "voir ses prières" on public.prieres_intention using (user_id = (select auth.uid()) or (select prive.est_admin()));
alter policy "chacun voit ses soutiens" on public.soutiens using (user_id = (select auth.uid()) or (select prive.est_admin()));
alter policy "chacun voit ses paiements" on public.paiements using (user_id = (select auth.uid()) or (select prive.est_admin()));
alter policy "statistiques pour l'administrateur" on public.activite using ((select prive.est_admin()));
alter policy "l'administrateur lit le journal" on public.journal_admin using ((select prive.est_admin()));
alter policy "l'administrateur écrit dans le journal" on public.journal_admin with check ((select prive.est_admin()) and admin = (select auth.uid()));

create or replace function public.stats_admin()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  if not prive.est_admin() then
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

create or replace function public.suis_je_admin()
returns boolean language sql stable security invoker set search_path = ''
as $$ select prive.est_admin(); $$;
revoke all on function public.suis_je_admin() from public, anon;
grant execute on function public.suis_je_admin() to authenticated;

drop function public.est_admin();
