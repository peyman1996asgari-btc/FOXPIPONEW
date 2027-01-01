-- 0.18.0.5: icons and short videos the admins upload for the whole site.
-- Run once, after every earlier migration.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site', 'site', true, 4194304, array['image/png', 'image/webp', 'video/mp4', 'video/webm'])
on conflict (id) do nothing;

-- Reading happens through the public address of the bucket. Only admins (and the Owner) write.
create policy site_select_admin on storage.objects for select to authenticated
  using (bucket_id = 'site' and public.has_role('admin'));
create policy site_insert_admin on storage.objects for insert to authenticated
  with check (
    bucket_id = 'site'
    and name ~ '^(icons|videos)/[0-9a-f]{32}\.(png|webp|mp4|webm)$'
    and public.has_role('admin')
  );
create policy site_delete_admin on storage.objects for delete to authenticated
  using (bucket_id = 'site' and public.has_role('admin'));
