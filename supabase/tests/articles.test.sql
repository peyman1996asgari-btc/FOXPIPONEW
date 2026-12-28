-- Articles: visitors and people read published ones while the module is open; only content managers write.
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);
create function pg_temp.try(q text) returns text language plpgsql as $$
begin execute q; return 'ok'; exception when others then return sqlstate; end $$;
create function pg_temp.seen(q text) returns bigint language plpgsql as $$
declare n bigint; begin execute 'select count(*) from (' || q || ') s' into n; return n; exception when others then return -1; end $$;
create temp table res (k text primary key, v text);
grant all on res to public;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'admin@example.test'),
  ('00000000-0000-0000-0000-00000000000e', 'owner@example.test');
insert into public.user_roles (user_id, role) values
  ('00000000-0000-0000-0000-00000000000c', 'admin'),
  ('00000000-0000-0000-0000-00000000000e', 'owner');
delete from public.articles;
insert into public.articles (slug, title_fa, title_en, published) values ('draft', 'd', 'd', false), ('live', 'l', 'l', true);
update public.module_state set status = 'enabled' where module_id = 'articles';

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values
  ('a_see', pg_temp.seen('select * from public.articles')::text),
  ('a_write', pg_temp.try('insert into public.articles (slug, title_fa, title_en) values (''x'', ''x'', ''x'')'));
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c"}';
insert into res values
  ('admin_write', pg_temp.try('insert into public.articles (slug, title_fa, title_en) values (''y'', ''y'', ''y'')'));
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000e"}';
insert into res values
  ('owner_see', pg_temp.seen('select * from public.articles')::text),
  ('grant', pg_temp.try('select public.admin_team_set_permission(''00000000-0000-0000-0000-00000000000c'', ''articles'', true)'));
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c"}';
insert into res values
  ('granted_write', pg_temp.try('insert into public.articles (slug, title_fa, title_en) values (''z'', ''z'', ''z'')'));
set local role anon;
set local request.jwt.claims = '';
insert into res values ('anon', pg_temp.seen('select * from public.articles')::text),
  ('anon_write', pg_temp.try('insert into public.articles (slug, title_fa, title_en) values (''w'', ''w'', ''w'')'));
reset role;
update public.module_state set status = 'disabled' where module_id = 'articles';
set local role anon;
insert into res values ('closed', pg_temp.seen('select * from public.articles')::text);
reset role;

select is((select v from res where k = 'a_see'), '1', 'a person sees published articles only');
select is((select v from res where k = 'a_write'), '42501', 'a person cannot write');
select is((select v from res where k = 'admin_write'), '42501', 'an admin without the permission cannot write');
select is((select v from res where k = 'owner_see'), '2', 'the owner also sees drafts');
select is((select v from res where k = 'granted_write'), 'ok', 'an admin with the permission can write');
select is((select v from res where k = 'anon'), '1', 'a visitor reads published articles');
select is((select v from res where k = 'anon_write'), '42501', 'a visitor cannot write');
select is((select v from res where k = 'closed'), '0', 'a closed module shows nothing');
select * from finish();
rollback;
