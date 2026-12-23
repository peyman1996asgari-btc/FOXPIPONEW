-- M6 analytics: tables are closed to clients; tracking is throttled and privacy-safe; numbers only for admin/owner.
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);
create function pg_temp.try(q text) returns text language plpgsql as $$
begin execute q; return 'ok'; exception when others then return sqlstate; end $$;
create function pg_temp.seen(q text) returns bigint language plpgsql as $$
declare n bigint; begin execute 'select count(*) from (' || q || ') s' into n; return n; exception when others then return -1; end $$;
create temp table res (k text primary key, v text);
grant all on res to public;
insert into auth.users (id, email, created_at, last_sign_in_at, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test', now() - interval '2 days', now() - interval '1 hour', now() - interval '2 days'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test', now() - interval '40 days', now() - interval '35 days', now() - interval '40 days'),
  ('00000000-0000-0000-0000-00000000000c', 'admin@example.test', now() - interval '90 days', null, null),
  ('00000000-0000-0000-0000-00000000000d', 'owner@example.test', now() - interval '90 days', null, null);
insert into public.user_roles (user_id, role) values
  ('00000000-0000-0000-0000-00000000000c', 'admin'),
  ('00000000-0000-0000-0000-00000000000d', 'owner');

-- Anonymous visitors can record views, but cannot read anything.
set local role anon;
insert into res values
  ('v1', pg_temp.try('select public.analytics_track_view(''/'', ''aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'')')),
  ('v1_refresh', pg_temp.try('select public.analytics_track_view(''/'', ''aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'')')),
  ('v1_other_page', pg_temp.try('select public.analytics_track_view(''/auth/login'', ''aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'')')),
  ('v2', pg_temp.try('select public.analytics_track_view(''/'', ''bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'')')),
  ('bad_path', pg_temp.try('select public.analytics_track_view(''/x?email=a@b.c'', ''cccccccc-cccc-4ccc-8ccc-cccccccccccc'')')),
  ('long_path', pg_temp.try('select public.analytics_track_view(''/' || repeat('a', 130) || ''', ''cccccccc-cccc-4ccc-8ccc-cccccccccccc'')')),
  ('null_visitor', pg_temp.try('select public.analytics_track_view(''/'', null)')),
  ('anon_read', pg_temp.seen('select * from public.analytics_page_views')::text),
  ('anon_insert', pg_temp.try('insert into public.analytics_page_views (visitor_id, path) values (gen_random_uuid(), ''/'')')),
  ('anon_summary', pg_temp.try('select public.analytics_summary(30, ''day'')')),
  ('anon_session', pg_temp.try('select public.analytics_note_session()'));
reset role;
select is((select v from res where k = 'v1') || '/' || (select v from res where k = 'v2') || '/' || (select v from res where k = 'bad_path') || '/' || (select v from res where k = 'null_visitor'), 'ok/ok/ok/ok', 'tracking never raises an error, even for bad input');
select is((select count(*) from public.analytics_page_views), 3::bigint, 'a refresh within 30 seconds counts once; bad paths, long paths and a missing visitor are ignored');
select is((select count(distinct visitor_id) from public.analytics_page_views), 2::bigint, 'two visitors were recorded');
select is((select v from res where k = 'anon_read') || '/' || (select v from res where k = 'anon_insert'), '-1/42501', 'anon can neither read nor insert page views directly');
select is((select v from res where k = 'anon_summary') || '/' || (select v from res where k = 'anon_session'), '42501/42501', 'anon cannot read the summary or note a session');
select ok(not exists (select 1 from information_schema.columns where table_schema = 'public'
  and table_name in ('analytics_page_views', 'analytics_sign_ins', 'analytics_active_days')
  and (column_name ilike '%ip%' or column_name ilike '%mail%' or column_name ilike '%agent%' or column_name ilike '%referr%')),
  'no analytics table has an IP, e-mail, user agent or referrer column');

-- The hourly limit: 300 views per visitor id.
insert into public.analytics_page_views (visitor_id, path, at)
select 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', '/spam', now() - interval '10 minutes' from generate_series(1, 300);
select public.analytics_track_view('/more', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd');
select is((select count(*) from public.analytics_page_views where visitor_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'), 300::bigint, 'a visitor id is limited to 300 views per hour');
delete from public.analytics_page_views where visitor_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

-- Signed-in people: note_session is idempotent; they still cannot read the numbers.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
select public.analytics_note_session();
select public.analytics_note_session();
insert into res values
  ('user_summary', pg_temp.try('select public.analytics_summary(30, ''day'')')),
  ('user_read', pg_temp.seen('select * from public.analytics_sign_ins')::text),
  ('user_write', pg_temp.try('insert into public.analytics_active_days (user_id, day) values (auth.uid(), current_date - 5)'));
reset role;
select is((select count(*) from public.analytics_sign_ins where user_id = '00000000-0000-0000-0000-00000000000a'), 1::bigint, 'noting the same session twice adds one sign-in');
select is((select count(*) from public.analytics_active_days where user_id = '00000000-0000-0000-0000-00000000000a'), 1::bigint, 'and one active day');
select is((select v from res where k = 'user_summary'), '42501', 'a normal user cannot read the summary');
select is((select v from res where k = 'user_read') || '/' || (select v from res where k = 'user_write'), '-1/42501', 'a normal user cannot read or write sign-ins and active days directly');

-- History rows for the numbers.
insert into public.analytics_sign_ins (user_id, signed_in_at) values
  ('00000000-0000-0000-0000-00000000000b', now() - interval '35 days'),
  ('00000000-0000-0000-0000-00000000000b', now() - interval '3 days');
insert into public.analytics_active_days (user_id, day) values
  ('00000000-0000-0000-0000-00000000000b', current_date - 3),
  ('00000000-0000-0000-0000-00000000000b', current_date - 35);
insert into public.analytics_page_views (visitor_id, path, at) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '/app', now() - interval '3 days'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '/app', now() - interval '3 days' + interval '5 minutes'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '/app', now() - interval '2 days'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '/', now() - interval '60 days');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c"}';
create temp table s30 as select public.analytics_summary(30, 'day') as j;
create temp table s7w as select public.analytics_summary(7, 'week') as j;
insert into res values
  ('bad_range', pg_temp.try('select public.analytics_summary(0, ''day'')')),
  ('bad_range2', pg_temp.try('select public.analytics_summary(400, ''day'')')),
  ('bad_bucket', pg_temp.try('select public.analytics_summary(30, ''year'')'));
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000d"}';
insert into res values ('owner_summary', pg_temp.try('select public.analytics_summary(30, ''day'')'));
reset role;
select is((select j -> 'totals' ->> 'page_views' from s30), '6', 'page views in 30 days (the 60-day-old one is outside)');
select is((select j -> 'totals' ->> 'unique_visitors' from s30), '2', 'unique visitors are counted separately from views');
select is((select j -> 'totals' ->> 'registered_users' from s30) || '/' || (select j -> 'totals' ->> 'new_signups' from s30) || '/' || (select j -> 'totals' ->> 'confirmed_signups' from s30), '4/1/1', 'registered, new and confirmed sign-ups come from auth.users');
select is((select j -> 'totals' ->> 'active_users' from s30) || '/' || (select j -> 'totals' ->> 'sign_ins' from s30), '2/2', 'active users and real sign-ins come from our own records, inside the range only');
select is((select j -> 'top_pages' -> 0 ->> 'path' from s30) || ' ' || (select j -> 'top_pages' -> 0 ->> 'views' from s30) || ' ' || (select j -> 'top_pages' -> 0 ->> 'visitors' from s30), '/app 3 2', 'top pages list views and distinct visitors');
select is((select jsonb_array_length(j -> 'series') from s30), 30, 'the daily series has one point per day, including empty days');
select ok((select jsonb_array_length(j -> 'series') from s7w) between 1 and 2, 'the weekly series groups days into weeks');
select is((select v from res where k = 'bad_range') || '/' || (select v from res where k = 'bad_range2') || '/' || (select v from res where k = 'bad_bucket'), '22023/22023/22023', 'invalid ranges and buckets are rejected');
select is((select v from res where k = 'owner_summary'), 'ok', 'the owner can read the summary too');
select * from finish();
rollback;
