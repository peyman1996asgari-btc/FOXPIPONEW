-- M6 account: profile columns, set_preference and the private avatars bucket.
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);
create function pg_temp.try(q text) returns text language plpgsql as $$
begin execute q; return 'ok'; exception when others then return sqlstate; end $$;
create function pg_temp.rows(q text) returns bigint language plpgsql as $$
declare n bigint; begin execute q; get diagnostics n = row_count; return n; exception when others then return -1; end $$;
create function pg_temp.seen(q text) returns bigint language plpgsql as $$
declare n bigint; begin execute 'select count(*) from (' || q || ') s' into n; return n; exception when others then return -1; end $$;
create temp table res (k text primary key, v text);
grant all on res to public;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test');
-- The signup trigger of the bootstrap migration does not exist in this stub database, so create the two profiles here.
insert into public.profiles (id) values ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b')
on conflict do nothing;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values
  ('name', pg_temp.try('update public.profiles set display_name = ''Alice'', first_name = ''A'', last_name = ''B'' where id = auth.uid()')),
  ('blank_name', pg_temp.try('update public.profiles set display_name = ''   '' where id = auth.uid()')),
  ('ctrl_name', pg_temp.try('update public.profiles set display_name = E''bad\u0007name'' where id = auth.uid()')),
  ('preset', pg_temp.try('update public.profiles set avatar_type = ''preset'', avatar_preset = ''coral-ring'' where id = auth.uid()')),
  ('preset_bad_slug', pg_temp.try('update public.profiles set avatar_type = ''preset'', avatar_preset = ''Bad Slug!'' where id = auth.uid()')),
  ('mixed', pg_temp.try('update public.profiles set avatar_type = ''preset'', avatar_preset = ''coral-ring'', avatar_path = ''00000000-0000-0000-0000-00000000000a/avatar-aaaaaaaa.png'' where id = auth.uid()')),
  ('upload_other_folder', pg_temp.try('update public.profiles set avatar_type = ''upload'', avatar_preset = null, avatar_path = ''00000000-0000-0000-0000-00000000000b/avatar-aaaaaaaa.png'' where id = auth.uid()')),
  ('upload_own', pg_temp.try('update public.profiles set avatar_type = ''upload'', avatar_preset = null, avatar_path = ''00000000-0000-0000-0000-00000000000a/avatar-aaaaaaaa.png'' where id = auth.uid()')),
  ('other_profile', pg_temp.rows('update public.profiles set display_name = ''Hacked'' where id = ''00000000-0000-0000-0000-00000000000b''')::text),
  ('change_id', pg_temp.try('update public.profiles set id = ''00000000-0000-0000-0000-0000000000ff'' where id = auth.uid()')),
  ('pref_alerts', pg_temp.try('select public.set_preference(''alerts'', ''{"sound":"critical","badge":true}'')')),
  ('pref_theme', pg_temp.try('select public.set_preference(''theme'', ''"dark"'')')),
  ('pref_unknown', pg_temp.try('select public.set_preference(''role'', ''"owner"'')')),
  ('pref_bad_sound', pg_temp.try('select public.set_preference(''alerts'', ''{"sound":"loud","badge":true}'')')),
  ('pref_bad_badge', pg_temp.try('select public.set_preference(''alerts'', ''{"sound":"off","badge":"yes"}'')')),
  ('pref_big', pg_temp.try('select public.set_preference(''theme'', to_jsonb(repeat(''x'', 1200)))'));
reset role;
select is((select v from res where k = 'name'), 'ok', 'a person can set their display name, first name and last name');
select is((select v from res where k = 'blank_name'), '23514', 'a blank display name is rejected');
select is((select v from res where k = 'ctrl_name'), '23514', 'a control character in a name is rejected');
select is((select v from res where k = 'preset'), 'ok', 'a preset avatar can be chosen');
select is((select v from res where k = 'preset_bad_slug'), '23514', 'a preset id must be a plain slug');
select is((select v from res where k = 'mixed'), '23514', 'a preset and an upload path cannot be set together');
select is((select v from res where k = 'upload_other_folder'), '23514', 'an uploaded path must be in the person''s own folder');
select is((select v from res where k = 'upload_own'), 'ok', 'an own-folder upload path is accepted');
select is((select v from res where k = 'other_profile'), '0', 'nobody changes another person''s profile');
select is((select v from res where k = 'change_id'), '42501', 'the profile id can never change');
select is((select display_name from public.profiles where id = '00000000-0000-0000-0000-00000000000b'), null, 'B''s profile is untouched');
select is((select v from res where k = 'pref_alerts') || '/' || (select v from res where k = 'pref_theme'), 'ok/ok', 'valid preferences are saved');
select is((select preferences -> 'alerts' ->> 'sound' from public.profiles where id = '00000000-0000-0000-0000-00000000000a'), 'critical', 'the alerts preference is stored and the theme key did not erase it');
select is((select v from res where k = 'pref_unknown'), '22023', 'an unknown preference key is rejected (no way to store a role)');
select is((select v from res where k = 'pref_bad_sound') || '/' || (select v from res where k = 'pref_bad_badge') || '/' || (select v from res where k = 'pref_big'), '22023/22023/22023', 'invalid alert values and oversized values are rejected');

-- Avatars bucket: private, own folder only, strict file names.
select is((select public::text || '/' || file_size_limit::text from storage.buckets where id = 'avatars'), 'false/2097152', 'the avatars bucket is private with a 2 MB limit');
select is((select allowed_mime_types from storage.buckets where id = 'avatars'), array['image/png', 'image/jpeg', 'image/webp'], 'only png, jpeg and webp are allowed (never SVG)');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values
  ('up_own', pg_temp.try('insert into storage.objects (bucket_id, name) values (''avatars'', ''00000000-0000-0000-0000-00000000000a/avatar-0123abcd.webp'')')),
  ('up_other', pg_temp.try('insert into storage.objects (bucket_id, name) values (''avatars'', ''00000000-0000-0000-0000-00000000000b/avatar-0123abcd.webp'')')),
  ('up_svg', pg_temp.try('insert into storage.objects (bucket_id, name) values (''avatars'', ''00000000-0000-0000-0000-00000000000a/avatar-0123abcd.svg'')')),
  ('up_name', pg_temp.try('insert into storage.objects (bucket_id, name) values (''avatars'', ''00000000-0000-0000-0000-00000000000a/evil.php'')')),
  ('up_other_bucket', pg_temp.try('insert into storage.objects (bucket_id, name) values (''public'', ''00000000-0000-0000-0000-00000000000a/avatar-0123abcd.webp'')')),
  ('see_own', pg_temp.seen('select * from storage.objects where bucket_id = ''avatars''')::text);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b"}';
insert into res values
  ('b_sees', pg_temp.seen('select * from storage.objects where bucket_id = ''avatars''')::text),
  ('b_deletes', pg_temp.rows('delete from storage.objects where bucket_id = ''avatars''')::text);
set local role anon;
insert into res values ('anon_sees', pg_temp.seen('select * from storage.objects where bucket_id = ''avatars''')::text);
reset role;
select is((select v from res where k = 'up_own'), 'ok', 'a person can upload a correctly named file into their own folder');
select is((select v from res where k = 'up_other') || '/' || (select v from res where k = 'up_svg') || '/' || (select v from res where k = 'up_name') || '/' || (select v from res where k = 'up_other_bucket'), '42501/42501/42501/42501', 'another folder, an SVG, a free-form name and another bucket are all refused');
select is((select v from res where k = 'see_own') || '/' || (select v from res where k = 'b_sees') || '/' || (select count(*)::text from storage.objects where bucket_id = 'avatars') || '/' || (select v from res where k = 'anon_sees'), '1/0/1/0', 'only the owner sees their file; B and anon see nothing, and B''s delete attempt (refused by Storage or matching 0 rows) leaves the file in place');
select * from finish();
rollback;
