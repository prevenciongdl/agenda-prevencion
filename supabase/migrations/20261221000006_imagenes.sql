-- Imágenes del catálogo en Supabase Storage: lectura pública; solo el super administrador las cambia.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('talleres', 'talleres', true, 1572864, array['image/png', 'image/jpeg', 'image/webp']);

create policy talleres_ver on storage.objects for select to authenticated
  using (bucket_id = 'talleres' and (select privado.es_super()));
create policy talleres_subir on storage.objects for insert to authenticated
  with check (bucket_id = 'talleres' and (select privado.es_super()));
create policy talleres_cambiar on storage.objects for update to authenticated
  using (bucket_id = 'talleres' and (select privado.es_super()))
  with check (bucket_id = 'talleres' and (select privado.es_super()));
create policy talleres_borrar on storage.objects for delete to authenticated
  using (bucket_id = 'talleres' and (select privado.es_super()));
