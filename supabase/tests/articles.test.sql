-- Articles: only admins write; people read published ones while the module is open.
begin;
create extension if not exists pgtap with schema extensions;
select plan(6);
create function pg_temp.try(q text) returns text language plpgsql as $$
begin execute q; return 'ok'; exception when others then return sqlstate; end $$;
create function pg_temp.seen(q text) returns bigint language plpgsql as $$
declare n bigint; begin execute 'select count(*) from (' || q || ') s' into n; return n; exception when others then return -1; end $$;
create temp table res (k text primary key, v text);
grant all on res to public;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'admin@example.test');
insert into public.user_roles (user_id, role) values ('00000000-0000-0000-0000-00000000000c', 'admin');
insert into public.articles (slug, title_fa, title_en) values ('draft', 'd', 'd');
update public.module_state set status = 'enabled' where module_id = 'articles';

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values
  ('a_see', pg_temp.seen('select * from public.articles')::text),
  ('a_write', pg_temp.try('insert into public.articles (slug, title_fa, title_en) values (''x'', ''x'', ''x'')'));
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c"}';
insert into res values
  ('admin_see', pg_temp.seen('select * from public.articles')::text),
  ('admin_write', pg_temp.try('insert into public.articles (slug, title_fa, title_en) values (''y'', ''y'', ''y'')'));
set local role anon;
insert into res values ('anon', pg_temp.try('select * from public.articles'));
reset role;
update public.module_state set status = 'disabled' where module_id = 'articles';
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values ('closed', pg_temp.seen('select * from public.articles')::text);
reset role;

select is((select v from res where k = 'a_see'), '1', 'a person sees published articles only');
select is((select v from res where k = 'a_write'), '42501', 'a person cannot write');
select is((select v from res where k = 'admin_see'), '2', 'an admin also sees drafts');
select is((select v from res where k = 'admin_write'), 'ok', 'an admin can write');
select is((select v from res where k = 'anon'), '42501', 'anonymous visitors have no access');
select is((select v from res where k = 'closed'), '0', 'a closed module shows nothing');
select * from finish();
rollback;
