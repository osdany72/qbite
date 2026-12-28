-- Qbite — Storage para imágenes de productos y logos.
-- Bucket público de lectura; escritura solo para usuarios autenticados dentro de su carpeta (userId/...).
-- Las subidas del panel se hacen desde el servidor con service_role, pero estas políticas
-- permiten también subidas directas desde el cliente si se necesitan.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-images', 'menu-images', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy "menu images public read"
on storage.objects for select
using (bucket_id = 'menu-images');

create policy "menu images auth insert"
on storage.objects for insert to authenticated
with check (bucket_id = 'menu-images' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "menu images auth update"
on storage.objects for update to authenticated
using (bucket_id = 'menu-images' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "menu images auth delete"
on storage.objects for delete to authenticated
using (bucket_id = 'menu-images' and (storage.foldername(name))[1] = auth.uid()::text);
