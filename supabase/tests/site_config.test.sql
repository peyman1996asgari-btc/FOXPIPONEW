-- 0.18.0.4 appearance: home page choices are the admins', social links are the Owner's.
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);
create function pg_temp.try(q text) returns text language plpgsql as $$
begin execute q; return 'ok'; exception when others then return sqlstate; end $$;
create function pg_temp.rows(q text) returns bigint language plpgsql as $$
declare n bigint; begin execute q; get diagnostics n = row_count; return n; exception when others then return -1; end $$;
create function pg_temp.seen(q text) returns bigint language plpgsql as $$
declare n bigint; begin execute 'select count(*) from (' || q || ') s' into n; return n; exception when others then return -1; end $$;
create temp table res (k text primary key, v text);
grant all on res to public;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000c', 'admin@example.test'),
  ('00000000-0000-0000-0000-00000000000d', 'owner@example.test');
insert into public.user_roles (user_id, role) values
  ('00000000-0000-0000-0000-00000000000c', 'admin'),
  ('00000000-0000-0000-0000-00000000000d', 'owner');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c"}';
insert into res values
  ('admin_config', pg_temp.rows('update public.site_settings set config = ''{"boards":{"prices":true}}''')::text),
  ('admin_social', pg_temp.rows('update public.site_social set visible = true')::text);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000d"}';
insert into res values
  ('owner_bad', pg_temp.try('update public.site_social set url = ''javascript:alert(1)'' where platform = ''x''')),
  ('owner_set', pg_temp.rows('update public.site_social set url = ''https://t.me/foxpipo'', visible = true where platform = ''telegram''')::text),
  ('owner_hidden', pg_temp.rows('update public.site_social set url = ''https://x.com/foxpipo'' where platform = ''x''')::text),
  ('owner_seen', pg_temp.seen('select * from public.site_social')::text);
set local role anon;
insert into res values
  ('anon_seen', pg_temp.seen('select * from public.site_social')::text),
  ('anon_write', pg_temp.try('update public.site_social set visible = true'));
reset role;

select is((select v from res where k = 'admin_config'), '1', 'an admin saves the home page choices');
select is((select v from res where k = 'admin_social'), '0', 'an admin cannot change the social links');
select is((select v from res where k = 'owner_bad'), '23514', 'only https addresses are stored');
select is((select v from res where k = 'owner_set'), '1', 'the Owner shows a network');
select is((select v from res where k = 'owner_hidden'), '1', 'the Owner saves a hidden address');
select is((select v from res where k = 'owner_seen'), '5', 'the Owner sees all five');
select is((select v from res where k = 'anon_seen'), '1', 'visitors see only what is shown');
select is((select v from res where k = 'anon_write'), '42501', 'visitors write nothing');

select * from finish();
rollback;
