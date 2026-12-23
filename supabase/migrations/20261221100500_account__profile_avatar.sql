-- M6 account: real name (optional), avatar choice and the private "avatars" storage bucket.
-- Rules: each person manages only their own profile row and only files inside their own folder (<user id>/...).
-- Uploads are limited to 2 MB and png/jpeg/webp (SVG is never allowed). The app also re-encodes the image in the browser.

alter table public.profiles
  add column first_name text check (char_length(first_name) <= 60 and first_name !~ '[[:cntrl:]]'),
  add column last_name text check (char_length(last_name) <= 60 and last_name !~ '[[:cntrl:]]'),
  add column avatar_type text check (avatar_type in ('preset', 'upload')),
  add column avatar_preset text check (avatar_preset ~ '^[a-z0-9-]{1,32}$'),
  add column avatar_path text check (char_length(avatar_path) <= 200);

alter table public.profiles add constraint profiles_display_name_clean check (
  display_name is null or (char_length(btrim(display_name)) >= 1 and display_name !~ '[[:cntrl:]]')
);

-- The three avatar columns always agree, and an uploaded path always lives in the owner's own folder.
alter table public.profiles add constraint profiles_avatar_consistent check (
  (avatar_type is null and avatar_preset is null and avatar_path is null)
  or (avatar_type = 'preset' and avatar_preset is not null and avatar_path is null)
  or (avatar_type = 'upload' and avatar_preset is null and avatar_path like id::text || '/avatar-%')
);

grant update (first_name, last_name, avatar_type, avatar_preset, avatar_path) on public.profiles to authenticated;

-- Private bucket: no public URLs; the app asks for short-lived signed URLs of the owner's own file.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy avatars_select_own on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy avatars_insert_own on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name ~ '^[0-9a-f-]{36}/avatar-[0-9a-f]{8,32}\.(png|jpg|webp)$'
  );

create policy avatars_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
