-- Images envoyées depuis la console (saints, papes, annonces).
-- Lecture publique par adresse ; envoi et suppression réservés aux administrateurs qui ont le module.
-- Le premier dossier du chemin est le module : saints/…, papes/…, annonces/…

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "images : envoi par un administrateur du module" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'images' and prive.a_droit((storage.foldername(name))[1]));

create policy "images : lecture des métadonnées par un administrateur du module" on storage.objects
  for select to authenticated
  using (bucket_id = 'images' and prive.a_droit((storage.foldername(name))[1]));

create policy "images : suppression par un administrateur du module" on storage.objects
  for delete to authenticated
  using (bucket_id = 'images' and prive.a_droit((storage.foldername(name))[1]));
