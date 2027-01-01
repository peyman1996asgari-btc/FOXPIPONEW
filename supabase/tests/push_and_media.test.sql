begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000a001', 'push-user@test.local'),
  ('00000000-0000-0000-0000-00000000a002', 'push-other@test.local'),
  ('00000000-0000-0000-0000-00000000a003', 'push-admin@test.local');
insert into public.user_roles (user_id, role) values ('00000000-0000-0000-0000-00000000a003', 'admin')
on conflict do nothing;

set local role anon;
select throws_ok($$ select * from public.push_settings $$, '42501', null, 'a visitor cannot read the notification settings');
select throws_ok($$ select public.push_subscribe('https://fcm.googleapis.com/fcm/send/x', repeat('a', 40), repeat('b', 20), 'fa') $$,
  '42501', null, 'a visitor cannot register a device');

set local role authenticated;
set local "request.jwt.claims" to '{"sub":"00000000-0000-0000-0000-00000000a001","role":"authenticated"}';
set local "request.jwt.claim.sub" to '00000000-0000-0000-0000-00000000a001';
select lives_ok($$ select public.push_subscribe('https://fcm.googleapis.com/fcm/send/one', repeat('a', 40), repeat('b', 20), 'fa') $$,
  'a person registers their device');
select throws_ok($$ select public.push_subscribe('https://evil.example.com/hook', repeat('a', 40), repeat('b', 20), 'fa') $$,
  '23514', null, 'only browser push services are accepted as addresses');
select results_eq($$ select count(*)::int from public.push_subscriptions $$, array[1], 'the person sees their device');
select throws_ok($$ select * from public.push_secrets $$, '42501', null, 'nobody signed in can read the sender keys');
select throws_ok($$ update public.push_subscriptions set endpoint = 'https://fcm.googleapis.com/z' $$,
  '42501', null, 'the address of a device cannot be rewritten');
update public.push_settings set enabled = false;
select results_eq($$ select enabled from public.push_settings $$, array[true], 'an ordinary person cannot change the settings');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('site', 'icons/0123456789abcdef0123456789abcdef.png') $$,
  '42501', null, 'an ordinary person cannot upload site media');

set local "request.jwt.claims" to '{"sub":"00000000-0000-0000-0000-00000000a002","role":"authenticated"}';
set local "request.jwt.claim.sub" to '00000000-0000-0000-0000-00000000a002';
select results_eq($$ select count(*)::int from public.push_subscriptions $$, array[0], 'another person does not see it');

set local "request.jwt.claims" to '{"sub":"00000000-0000-0000-0000-00000000a003","role":"authenticated"}';
set local "request.jwt.claim.sub" to '00000000-0000-0000-0000-00000000a003';
update public.push_settings set enabled = false;
select results_eq($$ select enabled from public.push_settings $$, array[false], 'an admin changes the settings');
select lives_ok($$ insert into storage.objects (bucket_id, name) values ('site', 'icons/0123456789abcdef0123456789abcdef.png') $$,
  'an admin uploads site media');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('site', 'icons/page.html') $$,
  '42501', null, 'other file names are refused');

select * from finish();
rollback;
